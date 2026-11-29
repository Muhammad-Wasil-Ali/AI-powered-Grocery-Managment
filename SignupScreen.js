import React, { useRef, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "./firebaseConfig";
import {
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  normalizeEmail,
  mapAuthError,
} from "./Validators";
import {
  AuthLayout,
  AuthInput,
  PrimaryButton,
  Banner,
  PasswordChecklist,
  COLORS,
} from "./AuthUI";

export default function SignupScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({
    email: "",
    password: "",
    confirm: "",
    form: "",
  });
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const clearError = (field) =>
    setErrors((prev) =>
      prev[field] || prev.form ? { ...prev, [field]: "", form: "" } : prev,
    );

  /**
   * FIREBASE: create the account.
   * All rules are checked locally first (strict email, strong password, matching
   * confirmation). After the account is created the user continues to ProfileSetup
   * where username and health conditions are collected and saved to Firestore.
   */
  const handleSignup = async () => {
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password, email);
    const confirmError = validateConfirmPassword(password, confirm);
    setErrors({
      email: emailError,
      password: passwordError,
      confirm: confirmError,
      form: "",
    });
    if (emailError || passwordError || confirmError) return;

    setLoading(true);
    try {
      await createUserWithEmailAndPassword(
        auth,
        normalizeEmail(email),
        password,
      );
      navigation.reset({ index: 0, routes: [{ name: "ProfileSetup" }] });
    } catch (error) {
      const { field, message } = mapAuthError(error.code);
      setErrors({
        email: "",
        password: "",
        confirm: "",
        form: "",
        [field]: message,
      });
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      icon="🌱"
      title="Create Account"
      subtitle="Sign up to get started"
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
        placeholder="Create a strong password"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          clearError("password");
        }}
        secure
        inputRef={passwordRef}
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        blurOnSubmit={false}
        error={errors.password}
      />

      {/* Live checklist of the password rules */}
      <PasswordChecklist password={password} />

      <AuthInput
        label="Confirm Password"
        placeholder="Re-enter your password"
        value={confirm}
        onChangeText={(t) => {
          setConfirm(t);
          clearError("confirm");
        }}
        secure
        inputRef={confirmRef}
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={handleSignup}
        error={errors.confirm}
      />

      <PrimaryButton title="Sign Up" onPress={handleSignup} loading={loading} />

      <View style={styles.bottomRow}>
        <Text style={styles.mutedText}>Already have an account? </Text>
        <TouchableOpacity onPress={() => navigation.navigate("Login")}>
          <Text style={styles.linkText}>Login</Text>
        </TouchableOpacity>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  bottomRow: { flexDirection: "row", justifyContent: "center", marginTop: 22 },
  mutedText: { color: COLORS.muted, fontSize: 15 },
  linkText: { color: COLORS.olive, fontWeight: "800", fontSize: 15 },
});
