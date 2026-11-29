/**
 * AuthUI.js
 * Shared UI building blocks used by every auth / profile / home screen:
 *  - AuthLayout        : gradient header + floating background effects + rounded card,
 *                        keyboard safe (manual keyboard height handling, works on iOS,
 *                        Android and Android edge-to-edge)
 *  - FloatingBlobs     : slow animated background shapes (no image assets needed)
 *  - AuthInput         : labelled field, red border + red message on error, shake effect
 *  - PrimaryButton     : button with loading state (blocks double taps)
 *  - Banner            : inline red / green message box
 *  - PasswordChecklist : live password rules
 *  - ConditionSelector : multi select health conditions ("Normal" is exclusive)
 *  - ConfirmDialog     : custom confirmation popup (replaces native Alert)
 *
 * Dependency: expo-linear-gradient  ->  npx expo install expo-linear-gradient
 */

import React, { useContext, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ScrollView,
  Keyboard,
  Platform,
  ActivityIndicator,
  Easing,
  StatusBar,
  Modal,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getPasswordChecks } from "./Validators";
import { HEALTH_CONDITIONS } from "./UserProfile";
import { theme, HEADER_GRADIENT } from "./Theme";

// Kept for backwards compatibility: older screens import COLORS from here.
export const COLORS = {
  ...theme,
  olive: theme.primary,
  oliveDark: theme.primaryDark,
  oliveLight: theme.sageLight,
  text: theme.ink,
};

// Lets inputs scroll themselves above the keyboard.
const ScrollContext = React.createContext(null);

// ---------------------------------------------------------------------------
// BACKGROUND EFFECT: two soft shapes that float slowly (pure Views, no images)
// ---------------------------------------------------------------------------
export function FloatingBlobs() {
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const makeLoop = (value, duration) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      );
    const loopA = makeLoop(a, 4200);
    const loopB = makeLoop(b, 5400);
    loopA.start();
    loopB.start();
    return () => {
      // stop loops when the screen unmounts, so nothing keeps running in the background
      loopA.stop();
      loopB.stop();
    };
  }, [a, b]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          styles.blobGold,
          {
            transform: [
              {
                translateY: a.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 20],
                }),
              },
              {
                translateX: a.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -12],
                }),
              },
            ],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.blobSage,
          {
            transform: [
              {
                translateY: b.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -16],
                }),
              },
              {
                translateX: b.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 14],
                }),
              },
            ],
          },
        ]}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// LAYOUT
// ---------------------------------------------------------------------------
export function AuthLayout({ title, subtitle, icon, onBack, children }) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const scrollY = useRef(0);
  const [kbHeight, setKbHeight] = useState(0);
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(30)).current;

  // Card fades in and slides up when the screen opens
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slide, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, slide]);

  // Track the keyboard height and add the same amount of space under the content,
  // so the user can always scroll the focused field above the keyboard.
  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvent, (e) =>
      setKbHeight(e.endCoordinates?.height || 0),
    );
    const hideSub = Keyboard.addListener(hideEvent, () => setKbHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.forest }}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
        }}
      >
        <LinearGradient
          colors={HEADER_GRADIENT}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.header, { paddingTop: insets.top + 20 }]}
        >
          <FloatingBlobs />
          {onBack ? (
            <TouchableOpacity
              style={styles.backBtn}
              onPress={onBack}
              activeOpacity={0.8}
            >
              <Text style={styles.backText}>‹ Back</Text>
            </TouchableOpacity>
          ) : null}
          {icon ? (
            <View style={styles.badge}>
              <Text style={styles.badgeIcon}>{icon}</Text>
            </View>
          ) : null}
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </LinearGradient>

        <Animated.View
          style={[
            styles.card,
            {
              paddingBottom: 70 + kbHeight,
              opacity: fade,
              transform: [{ translateY: slide }],
            },
          ]}
        >
          <ScrollContext.Provider value={{ scrollRef, scrollY }}>
            {children}
          </ScrollContext.Provider>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------------------
// INPUT
// ---------------------------------------------------------------------------
export function AuthInput({
  label,
  error,
  secure = false,
  inputRef,
  onFocus,
  onBlur,
  style,
  ...props
}) {
  const ctx = useContext(ScrollContext);
  const boxRef = useRef(null);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secure);
  const shake = useRef(new Animated.Value(0)).current;

  // Shake the field whenever a new error appears
  useEffect(() => {
    if (!error) return;
    Animated.sequence([
      Animated.timing(shake, {
        toValue: 8,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: -8,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: 5,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: 0,
        duration: 60,
        useNativeDriver: true,
      }),
    ]).start();
  }, [error, shake]);

  // On focus, scroll so the field sits comfortably above the keyboard
  const handleFocus = (e) => {
    setFocused(true);
    if (onFocus) onFocus(e);
    if (!ctx) return;
    setTimeout(() => {
      boxRef.current?.measureInWindow((x, y) => {
        if (typeof y !== "number") return;
        const targetTop = 170; // desired distance of the field from the top of the screen
        ctx.scrollRef.current?.scrollTo({
          y: Math.max(0, ctx.scrollY.current + y - targetTop),
          animated: true,
        });
      });
    }, 320);
  };

  return (
    <View style={[styles.inputWrap, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Animated.View
        ref={boxRef}
        style={[
          styles.inputBox,
          focused && styles.inputBoxFocused,
          !!error && styles.inputBoxError,
          { transform: [{ translateX: shake }] },
        ]}
      >
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholderTextColor="#A3A89F"
          secureTextEntry={hidden}
          autoCapitalize="none"
          autoCorrect={false}
          selectionColor={theme.primary}
          onFocus={handleFocus}
          onBlur={(e) => {
            setFocused(false);
            if (onBlur) onBlur(e);
          }}
          {...props}
        />
        {secure ? (
          <TouchableOpacity
            onPress={() => setHidden((h) => !h)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.toggleText}>{hidden ? "Show" : "Hide"}</Text>
          </TouchableOpacity>
        ) : null}
      </Animated.View>
      {!!error && <Text style={styles.errorText}>⚠ {error}</Text>}
    </View>
  );
}

// ---------------------------------------------------------------------------
// BUTTON
// ---------------------------------------------------------------------------
export function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = "filled",
  style,
}) {
  const inactive = disabled || loading; // blocks double taps while a request is running
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={inactive}
      style={[
        styles.btn,
        variant === "outline" && styles.btnOutline,
        variant === "danger" && styles.btnDanger,
        inactive && styles.btnDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "outline" ? theme.primary : "#fff"}
        />
      ) : (
        <Text
          style={[
            styles.btnText,
            variant === "outline" && { color: theme.primary },
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

// ---------------------------------------------------------------------------
// BANNER (inline message, replaces Alert dialogs)
// ---------------------------------------------------------------------------
export function Banner({ type = "error", message }) {
  if (!message) return null;
  const isError = type === "error";
  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: isError ? theme.errorBg : theme.successBg,
          borderLeftColor: isError ? theme.error : theme.success,
        },
      ]}
    >
      <Text
        style={[
          styles.bannerText,
          { color: isError ? theme.error : theme.success },
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// PASSWORD CHECKLIST
// ---------------------------------------------------------------------------
export function PasswordChecklist({ password }) {
  const checks = getPasswordChecks(password);
  return (
    <View style={styles.checklist}>
      {checks.map((c) => (
        <Text
          key={c.key}
          style={[
            styles.checkItem,
            { color: c.ok ? theme.success : theme.muted },
          ]}
        >
          {c.ok ? "✓" : "○"} {c.label}
        </Text>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// HEALTH CONDITION SELECTOR
// Rules: multiple allowed, BUT when "Normal" is selected all others are locked.
// ---------------------------------------------------------------------------
export function ConditionSelector({ selected, onChange, error }) {
  const normalSelected = selected.includes("normal");

  const toggle = (id) => {
    if (id === "normal") {
      onChange(normalSelected ? [] : ["normal"]); // Normal replaces everything
      return;
    }
    if (normalSelected) return; // others are locked while Normal is selected
    onChange(
      selected.includes(id)
        ? selected.filter((c) => c !== id)
        : [...selected, id],
    );
  };

  return (
    <View style={{ marginBottom: 6 }}>
      <Text style={styles.label}>Health condition</Text>
      <Text style={styles.helper}>
        Select one or more conditions, or choose Normal. Normal cannot be
        combined with others.
      </Text>

      {HEALTH_CONDITIONS.map((c) => {
        const isSel = selected.includes(c.id);
        const locked = normalSelected && c.id !== "normal";
        return (
          <TouchableOpacity
            key={c.id}
            activeOpacity={0.8}
            disabled={locked}
            onPress={() => toggle(c.id)}
            style={[
              styles.condRow,
              isSel && styles.condRowSel,
              locked && { opacity: 0.4 },
            ]}
          >
            <View
              style={[
                styles.condIconWrap,
                isSel && { backgroundColor: "#fff" },
              ]}
            >
              <Text style={styles.condIcon}>{c.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.condLabel,
                  isSel && { color: theme.primaryDark },
                ]}
              >
                {c.label}
              </Text>
              <Text style={styles.condDesc}>{c.desc}</Text>
            </View>
            <View style={[styles.checkCircle, isSel && styles.checkCircleSel]}>
              {isSel ? <Text style={styles.checkMark}>✓</Text> : null}
            </View>
          </TouchableOpacity>
        );
      })}

      {!!error && <Text style={styles.errorText}>⚠ {error}</Text>}
    </View>
  );
}

// ---------------------------------------------------------------------------
// CONFIRM DIALOG (custom, replaces native Alert)
// ---------------------------------------------------------------------------
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View style={styles.dialogOverlay}>
        <View style={styles.dialogBox}>
          <Text style={styles.dialogTitle}>{title}</Text>
          <Text style={styles.dialogMessage}>{message}</Text>
          <View style={styles.dialogRow}>
            <TouchableOpacity
              style={[styles.dialogBtn, styles.dialogCancel]}
              onPress={onCancel}
              activeOpacity={0.8}
            >
              <Text style={[styles.dialogBtnText, { color: theme.ink }]}>
                {cancelText}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.dialogBtn,
                { backgroundColor: danger ? theme.danger : theme.primary },
              ]}
              onPress={onConfirm}
              activeOpacity={0.85}
            >
              <Text style={[styles.dialogBtnText, { color: "#fff" }]}>
                {confirmText}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  header: { paddingHorizontal: 24, paddingBottom: 60, overflow: "hidden" },
  blobGold: {
    position: "absolute",
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: "rgba(200,164,92,0.14)",
    top: -80,
    right: -70,
  },
  blobSage: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(169,186,139,0.13)",
    bottom: -50,
    left: -40,
  },
  backBtn: {
    alignSelf: "flex-start",
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    marginBottom: 18,
  },
  backText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  badgeIcon: { fontSize: 26 },
  title: { color: "#fff", fontSize: 32, fontWeight: "800", letterSpacing: 0.3 },
  subtitle: { color: "rgba(255,255,255,0.8)", fontSize: 15, marginTop: 6 },

  card: {
    flex: 1,
    backgroundColor: theme.card,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    marginTop: -30,
    paddingHorizontal: 24,
    paddingTop: 30,
  },

  inputWrap: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: "700", color: "#3B463E", marginBottom: 6 },
  helper: {
    fontSize: 12,
    color: theme.muted,
    marginBottom: 10,
    lineHeight: 17,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: theme.border,
    borderRadius: 14,
    backgroundColor: "#fff",
    paddingHorizontal: 14,
  },
  inputBoxFocused: { borderColor: theme.primary, backgroundColor: "#fff" },
  inputBoxError: { borderColor: theme.error, backgroundColor: "#FFF8F6" },
  input: { flex: 1, paddingVertical: 13, fontSize: 16, color: theme.ink },
  toggleText: {
    color: theme.primary,
    fontWeight: "700",
    fontSize: 13,
    marginLeft: 8,
  },
  errorText: {
    color: theme.error,
    fontSize: 12.5,
    marginTop: 6,
    fontWeight: "500",
  },

  btn: {
    backgroundColor: theme.primary,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
    marginTop: 6,
    elevation: 4,
    shadowColor: theme.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  btnOutline: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: theme.primary,
    elevation: 0,
    shadowOpacity: 0,
  },
  btnDanger: { backgroundColor: theme.danger },
  btnDisabled: { opacity: 0.5 },
  btnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
    letterSpacing: 0.3,
  },

  banner: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderLeftWidth: 4,
  },
  bannerText: { fontSize: 13.5, fontWeight: "600", lineHeight: 19 },

  checklist: {
    backgroundColor: theme.sageLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  checkItem: { fontSize: 12.5, marginVertical: 2, fontWeight: "500" },

  condRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: theme.border,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    backgroundColor: "#fff",
  },
  condRowSel: { borderColor: theme.primary, backgroundColor: theme.sageLight },
  condIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  condIcon: { fontSize: 22 },
  condLabel: { fontSize: 15, fontWeight: "700", color: "#2C362F" },
  condDesc: { fontSize: 12, color: theme.muted, marginTop: 2 },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#C9C9BF",
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleSel: {
    backgroundColor: theme.primary,
    borderColor: theme.primary,
  },
  checkMark: { color: "#fff", fontSize: 13, fontWeight: "800" },

  dialogOverlay: {
    flex: 1,
    backgroundColor: "rgba(10,20,14,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
  },
  dialogBox: {
    width: "100%",
    backgroundColor: theme.card,
    borderRadius: 22,
    padding: 22,
    elevation: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  dialogTitle: { fontSize: 20, fontWeight: "800", color: theme.ink },
  dialogMessage: {
    fontSize: 15,
    color: theme.muted,
    marginTop: 8,
    lineHeight: 21,
  },
  dialogRow: { flexDirection: "row", marginTop: 22 },
  dialogBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  dialogCancel: {
    backgroundColor: theme.cream,
    marginRight: 10,
    borderWidth: 1,
    borderColor: theme.border,
  },
  dialogBtnText: { fontSize: 15, fontWeight: "700" },
});
