import React, { useRef, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "./firebaseConfig";
import { getUserProfile } from "./UserProfile";
import { validateEmail, normalizeEmail, mapAuthError } from "./Validators";
import { AuthLayout, AuthInput, PrimaryButton, Banner, COLORS } from "./AuthUI";

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({ email: "", password: "", form: "" });
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef(null);

  // Remove the red warning of a field as soon as the user edits it
  const clearError = (field) =>
    setErrors((prev) =>
      prev[field] || prev.form ? { ...prev, [field]: "", form: "" } : prev,
    );

  /**
   * FIREBASE: sign in with email + password.
   * 1) validate locally (strict email format)  2) sign in  3) check the Firestore
   * profile: if the user never finished profile setup, send them to ProfileSetup.
   */
  const handleLogin = async () => {
    const emailError = validateEmail(email);
    const passwordError = password ? "" : "Password is required.";
    setErrors({ email: emailError, password: passwordError, form: "" });
    if (emailError || passwordError) return;

    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        normalizeEmail(email),
        password,
      );

      let nextRoute = "Home";
      try {
        const profile = await getUserProfile(cred.user.uid);
        if (!profile?.profileCompleted) nextRoute = "ProfileSetup";
      } catch (e) {
        // Profile could not be read (offline etc.). Login itself succeeded, so continue to Home.
      }
      navigation.reset({ index: 0, routes: [{ name: nextRoute }] });
    } catch (error) {
      const { field, message } = mapAuthError(error.code);
      setErrors({ email: "", password: "", form: "", [field]: message });
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      icon="🔐"
      title="Welcome Back"
      subtitle="Login to continue to your account"
    >
      <Banner type="error" message={errors.form} />

      <AuthInput
        label="Email"
        placeholder="example123@gmail.com"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          clearError("email");
        }}
        onBlur={() =>
          email && setErrors((p) => ({ ...p, email: validateEmail(email) }))
        }
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        blurOnSubmit={false}
        error={errors.email}
      />

      <AuthInput
        label="Password"
        placeholder="Enter your password"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          clearError("password");
        }}
        secure
        inputRef={passwordRef}
        textContentType="password"
        returnKeyType="done"
        onSubmitEditing={handleLogin}
        error={errors.password}
      />

      <TouchableOpacity
        style={styles.forgotWrap}
        onPress={() => navigation.navigate("ForgotPassword")}
      >
        <Text style={styles.forgotText}>Forgot Password?</Text>
      </TouchableOpacity>

      <PrimaryButton title="Login" onPress={handleLogin} loading={loading} />

      <View style={styles.bottomRow}>
        <Text style={styles.mutedText}>Don't have an account? </Text>
        <TouchableOpacity onPress={() => navigation.navigate("Signup")}>
          <Text style={styles.linkText}>Sign up</Text>
        </TouchableOpacity>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  forgotWrap: { alignSelf: "flex-end", marginBottom: 14, marginTop: -4 },
  forgotText: { color: COLORS.olive, fontWeight: "700", fontSize: 14 },
  bottomRow: { flexDirection: "row", justifyContent: "center", marginTop: 22 },
  mutedText: { color: COLORS.muted, fontSize: 15 },
  linkText: { color: COLORS.olive, fontWeight: "800", fontSize: 15 },
});
