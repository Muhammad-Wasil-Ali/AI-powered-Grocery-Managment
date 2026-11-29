import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "./firebaseConfig";
import { validateEmail, normalizeEmail, mapAuthError } from "./Validators";
import { AuthLayout, AuthInput, PrimaryButton, Banner, COLORS } from "./AuthUI";

export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0); // seconds before the next email can be requested

  // Simple countdown that prevents spamming the reset button
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  /**
   * FIREBASE: send the password reset link.
   * Firebase does not reveal whether an account exists (account enumeration
   * protection), so we always show the same neutral success message.
   */
  const handleReset = async () => {
    const emailError = validateEmail(email);
    setError(emailError);
    setFormError("");
    setSuccess("");
    if (emailError) return;

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, normalizeEmail(email));
      setSuccess(
        "If an account exists for this email, a reset link has been sent. Please check your inbox and spam folder.",
      );
      setCooldown(30);
    } catch (e) {
      const { field, message } = mapAuthError(e.code);
      if (field === "email") setError(message);
      else setFormError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      icon="🔑"
      title="Forgot Password"
      subtitle="We will email you a link to reset it"
      onBack={() => navigation.navigate("Login")}
    >
      <Banner type="error" message={formError} />
      <Banner type="success" message={success} />

      <AuthInput
        label="Registered Email"
        placeholder="example123@gmail.com"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (error) setError("");
        }}
        onBlur={() => email && setError(validateEmail(email))}
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        returnKeyType="send"
        onSubmitEditing={handleReset}
        error={error}
      />

      <PrimaryButton
        title={cooldown > 0 ? `Resend in ${cooldown}s` : "Send Reset Link"}
        onPress={handleReset}
        loading={loading}
        disabled={cooldown > 0}
      />

      <View style={styles.bottomRow}>
        <TouchableOpacity onPress={() => navigation.navigate("Login")}>
          <Text style={styles.linkText}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  bottomRow: { flexDirection: "row", justifyContent: "center", marginTop: 22 },
  linkText: { color: COLORS.olive, fontWeight: "800", fontSize: 15 },
});
