import React, { useState } from 'react';
import { Text, StyleSheet } from 'react-native';
import { auth } from './firebaseConfig';
import { saveUserProfile } from './userProfile';
import { validateUsername, validateConditions } from './validators';
import { AuthLayout, AuthInput, PrimaryButton, Banner, ConditionSelector, COLORS } from './AuthUI';

export default function ProfileSetupScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [conditions, setConditions] = useState([]);
  const [errors, setErrors] = useState({ username: '', conditions: '', form: '' });
  const [saving, setSaving] = useState(false);

  /**
   * FIREBASE (Firestore): save the profile at users/{uid}.
   * Validation: username format + at least one condition ("Normal" is exclusive,
   * enforced both by the selector UI and by validateConditions).
   */
  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) {
      // Session lost, go back to login
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
      return;
    }

    const usernameError = validateUsername(username);
    const conditionsError = validateConditions(conditions);
    setErrors({ username: usernameError, conditions: conditionsError, form: '' });
    if (usernameError || conditionsError) return;

    setSaving(true);
    try {
      await saveUserProfile(user.uid, {
        username,
        email: user.email,
        conditions,
        isNew: true,
      });
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    } catch (e) {
      setErrors((p) => ({ ...p, form: 'Could not save your profile. Check your connection and try again.' }));
      setSaving(false);
    }
  };

  return (
    <AuthLayout icon="🥗" title="Your Profile" subtitle="Tell us a little about yourself">
      <Banner type="error" message={errors.form} />

      <AuthInput
        label="Username"
        placeholder="e.g. ali_khan"
        value={username}
        onChangeText={(t) => {
          setUsername(t);
          if (errors.username) setErrors((p) => ({ ...p, username: '' }));
        }}
        maxLength={20}
        returnKeyType="done"
        error={errors.username}
      />

      <ConditionSelector
        selected={conditions}
        onChange={(next) => {
          setConditions(next);
          if (errors.conditions) setErrors((p) => ({ ...p, conditions: '' }));
        }}
        error={errors.conditions}
      />

      <PrimaryButton title="Save & Continue" onPress={handleSave} loading={saving} style={{ marginTop: 14 }} />

      <Text style={styles.note}>You can change these anytime from the menu on the home screen.</Text>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  note: { textAlign: 'center', color: COLORS.muted, fontSize: 12.5, marginTop: 14 },
});