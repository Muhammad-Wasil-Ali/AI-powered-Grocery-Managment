import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  Easing,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { auth } from "./firebaseConfig";
import { getUserProfile } from "./UserProfile";
import { FloatingBlobs } from "./AuthUI";
import { theme, HEADER_GRADIENT } from "./Theme";

const { width } = Dimensions.get("window");
const BAR_WIDTH = width * 0.7;

export default function WelcomeScreen({ navigation }) {
  const progress = useRef(new Animated.Value(0)).current; // loading bar (0 -> 1)
  const fade = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0.7)).current; // logo pop-in
  const pulse = useRef(new Animated.Value(0)).current; // soft ring behind the logo

  /**
   * After the loading bar finishes, decide where to go:
   *  - not logged in                    -> Login
   *  - logged in, profile not completed -> ProfileSetup
   *  - logged in, profile completed     -> Home
   * (App.js waits for Firebase auth state, so auth.currentUser is already correct here.)
   */
  const routeUser = async () => {
    const user = auth.currentUser;
    if (!user) {
      navigation.replace("Login");
      return;
    }
    try {
      const profile = await getUserProfile(user.uid);
      navigation.replace(profile?.profileCompleted ? "Home" : "ProfileSetup");
    } catch (e) {
      navigation.replace("Home"); // offline fallback
    }
  };

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: true }),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1400,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoop.start();

    // Loading bar: width is animated, so it cannot use the native driver
    Animated.timing(progress, {
      toValue: 1,
      duration: 3500,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) routeUser();
    });

    return () => pulseLoop.stop();
  }, []);

  const barWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, BAR_WIDTH],
  });
  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.9],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 0],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={HEADER_GRADIENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <FloatingBlobs />

      <Animated.View style={[styles.center, { opacity: fade }]}>
        <View style={styles.logoArea}>
          <Animated.View
            style={[
              styles.ring,
              { opacity: ringOpacity, transform: [{ scale: ringScale }] },
            ]}
          />
          <Animated.View style={[styles.logo, { transform: [{ scale: pop }] }]}>
            <Text style={styles.logoIcon}>🌿</Text>
          </Animated.View>
        </View>

        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.subtitle}>Your Budget Bot Is Ready</Text>

        <View style={styles.loadingContainer}>
          <Animated.View style={[styles.loadingBar, { width: barWidth }]} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bgDeep },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  logoArea: {
    width: 120,
    height: 120,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 30,
  },
  ring: {
    position: "absolute",
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: theme.gold,
  },
  logo: {
    width: 96,
    height: 96,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoIcon: { fontSize: 44 },
  title: { color: "#fff", fontSize: 36, fontWeight: "800", letterSpacing: 1 },
  subtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 17,
    marginTop: 8,
    marginBottom: 36,
  },
  loadingContainer: {
    width: BAR_WIDTH,
    height: 6,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 4,
    overflow: "hidden",
  },
  loadingBar: { height: 6, backgroundColor: theme.gold, borderRadius: 4 },
});
