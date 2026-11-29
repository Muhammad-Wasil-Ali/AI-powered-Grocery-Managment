import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import { auth } from './firebaseConfig';
import { getUserProfile, saveUserProfile } from './userProfile';
import {
  validateUsername,
  validateConditions,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  normalizeEmail,
  mapAuthError,
} from './validators';
import {
  AuthLayout,
  AuthInput,
  PrimaryButton,
  Banner,
  ConditionSelector,
  PasswordChecklist,
  COLORS,
} from './AuthUI';

/** Firebase requires a fresh login before changing email or password. */
async function reauthenticate(user, currentPassword) {
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
}

const isWrongPassword = (code) =>
  code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/invalid-login-credentials';

export default function ProfileScreen({ navigation }) {
  // The user can only ever see/edit THEIR OWN data: everything below is keyed by auth.currentUser.uid
  const user = auth.currentUser;

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);

  // --- personal info ---
  const [username, setUsername] = useState('');
  const [conditions, setConditions] = useState([]);
  const [infoErrors, setInfoErrors] = useState({ username: '', conditions: '', form: '' });
  const [infoMsg, setInfoMsg] = useState('');
  const [savingInfo, setSavingInfo] = useState(false);

  // --- change email ---
  const [showEmail, setShowEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailPw, setEmailPw] = useState('');
  const [emailErrors, setEmailErrors] = useState({ newEmail: '', password: '', form: '' });
  const [emailMsg, setEmailMsg] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);

  // --- change password ---
  const [showPw, setShowPw] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confPw, setConfPw] = useState('');
  const [pwErrors, setPwErrors] = useState({ current: '', next: '', confirm: '', form: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  // FIREBASE (Firestore): load the profile of the logged in user
  useEffect(() => {
    let active = true;
    (async () => {
      if (!user) {
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        return;
      }
      try {
        const p = await getUserProfile(user.uid);
        if (!active) return;
        setProfile(p);
        setUsername(p?.username || '');
        setConditions(p?.conditions || []);

        // Keep the stored email in sync after the user verified an email change
        if (p && p.email !== normalizeEmail(user.email)) {
          saveUserProfile(user.uid, {
            username: p.username,
            email: user.email,
            conditions: p.conditions || ['normal'],
          }).catch(() => {});
        }
      } catch (e) {
        if (active) setInfoErrors((prev) => ({ ...prev, form: 'Could not load your profile. Check your connection.' }));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const sameConditions =
    [...conditions].sort().join() === [...(profile?.conditions || [])].sort().join();
  const infoDirty = username.trim() !== (profile?.username || '') || !sameConditions;

  // FIREBASE (Firestore): update username + health conditions
  const handleSaveInfo = async () => {
    const usernameError = validateUsername(username);
    const conditionsError = validateConditions(conditions);
    setInfoErrors({ username: usernameError, conditions: conditionsError, form: '' });
    setInfoMsg('');
    if (usernameError || conditionsError) return;

    setSavingInfo(true);
    try {
      await saveUserProfile(user.uid, {
        username,
        email: user.email,
        conditions,
        isNew: !profile,
      });
      setProfile((p) => ({ ...(p || {}), username: username.trim(), conditions, profileCompleted: true }));
      setInfoMsg('Profile updated successfully.');
    } catch (e) {
      setInfoErrors((prev) => ({ ...prev, form: 'Could not save changes. Please try again.' }));
    } finally {
      setSavingInfo(false);
    }
  };

  // FIREBASE (Auth): re-authenticate, then send a verification link to the NEW email.
  // The email only changes after the user clicks that link.
  const handleChangeEmail = async () => {
    let nextError = validateEmail(newEmail);
    if (!nextError && normalizeEmail(newEmail) === normalizeEmail(user.email)) {
      nextError = 'This is already your current email.';
    }
    const pwError = emailPw ? '' : 'Enter your current password.';
    setEmailErrors({ newEmail: nextError, password: pwError, form: '' });
    setEmailMsg('');
    if (nextError || pwError) return;

    setSavingEmail(true);
    try {
      await reauthenticate(user, emailPw);
      await verifyBeforeUpdateEmail(user, normalizeEmail(newEmail));
      setEmailMsg(`Verification link sent to ${normalizeEmail(newEmail)}. Your email will change after you verify it.`);
      setNewEmail('');
      setEmailPw('');
    } catch (e) {
      if (isWrongPassword(e.code)) {
        setEmailErrors({ newEmail: '', password: 'Current password is incorrect.', form: '' });
      } else {
        const { field, message } = mapAuthError(e.code);
        setEmailErrors({ newEmail: field === 'email' ? message : '', password: '', form: field === 'email' ? '' : message });
      }
    } finally {
      setSavingEmail(false);
    }
  };

  // FIREBASE (Auth): re-authenticate, then set the new password (strict rules apply)
  const handleChangePassword = async () => {
    const currentError = curPw ? '' : 'Enter your current password.';
    let nextError = validatePassword(newPw, user.email);
    if (!nextError && newPw === curPw) nextError = 'New password must be different from the current one.';
    const confirmError = validateConfirmPassword(newPw, confPw);
    setPwErrors({ current: currentError, next: nextError, confirm: confirmError, form: '' });
    setPwMsg('');
    if (currentError || nextError || confirmError) return;

    setSavingPw(true);
    try {
      await reauthenticate(user, curPw);
      await updatePassword(user, newPw);
      setPwMsg('Password changed successfully.');
      setCurPw('');
      setNewPw('');
      setConfPw('');
    } catch (e) {
      if (isWrongPassword(e.code)) {
        setPwErrors({ current: 'Current password is incorrect.', next: '', confirm: '', form: '' });
      } else {
        const { field, message } = mapAuthError(e.code);
        setPwErrors({ current: '', next: field === 'password' ? message : '', confirm: '', form: field === 'password' ? '' : message });
      }
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <AuthLayout icon="👤" title="My Profile" subtitle={user?.email || ''} onBack={() => navigation.goBack()}>
      {loading ? (
        <ActivityIndicator size="large" color={COLORS.olive} style={{ marginVertical: 40 }} />
      ) : (
        <>
          {/* ---------------- Personal information ---------------- */}
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <Banner type="error" message={infoErrors.form} />
          <Banner type="success" message={infoMsg} />

          <AuthInput
            label="Username"
            placeholder="e.g. ali_khan"
            value={username}
            onChangeText={(t) => {
              setUsername(t);
              setInfoMsg('');
              if (infoErrors.username) setInfoErrors((p) => ({ ...p, username: '' }));
            }}
            maxLength={20}
            error={infoErrors.username}
          />

          <ConditionSelector
            selected={conditions}
            onChange={(next) => {
              setConditions(next);
              setInfoMsg('');
              if (infoErrors.conditions) setInfoErrors((p) => ({ ...p, conditions: '' }));
            }}
            error={infoErrors.conditions}
          />

          <PrimaryButton title="Save Changes" onPress={handleSaveInfo} loading={savingInfo} disabled={!infoDirty} />

          <View style={styles.divider} />

          {/* ---------------- Change email ---------------- */}
          <TouchableOpacity style={styles.toggleRow} onPress={() => setShowEmail((s) => !s)} activeOpacity={0.7}>
            <Text style={styles.toggleTitle}>✉️  Change Email</Text>
            <Text style={styles.toggleArrow}>{showEmail ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {showEmail && (
            <View style={styles.sectionBody}>
              <Banner type="error" message={emailErrors.form} />
              <Banner type="success" message={emailMsg} />
              <AuthInput
                label="New Email"
                placeholder="example123@gmail.com"
                value={newEmail}
                onChangeText={(t) => {
                  setNewEmail(t);
                  if (emailErrors.newEmail) setEmailErrors((p) => ({ ...p, newEmail: '' }));
                }}
                onBlur={() => newEmail && setEmailErrors((p) => ({ ...p, newEmail: validateEmail(newEmail) }))}
                keyboardType="email-address"
                error={emailErrors.newEmail}
              />
              <AuthInput
                label="Current Password"
                placeholder="Confirm it is you"
                value={emailPw}
                onChangeText={(t) => {
                  setEmailPw(t);
                  if (emailErrors.password) setEmailErrors((p) => ({ ...p, password: '' }));
                }}
                secure
                error={emailErrors.password}
              />
              <PrimaryButton title="Send Verification Link" onPress={handleChangeEmail} loading={savingEmail} />
            </View>
          )}

          <View style={styles.divider} />

          {/* ---------------- Change password ---------------- */}
          <TouchableOpacity style={styles.toggleRow} onPress={() => setShowPw((s) => !s)} activeOpacity={0.7}>
            <Text style={styles.toggleTitle}>🔒  Change Password</Text>
            <Text style={styles.toggleArrow}>{showPw ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {showPw && (
            <View style={styles.sectionBody}>
              <Banner type="error" message={pwErrors.form} />
              <Banner type="success" message={pwMsg} />
              <AuthInput
                label="Current Password"
                placeholder="Enter current password"
                value={curPw}
                onChangeText={(t) => {
                  setCurPw(t);
                  if (pwErrors.current) setPwErrors((p) => ({ ...p, current: '' }));
                }}
                secure
                error={pwErrors.current}
              />
              <AuthInput
                label="New Password"
                placeholder="Create a strong password"
                value={newPw}
                onChangeText={(t) => {
                  setNewPw(t);
                  if (pwErrors.next) setPwErrors((p) => ({ ...p, next: '' }));
                }}
                secure
                error={pwErrors.next}
              />
              <PasswordChecklist password={newPw} />
              <AuthInput
                label="Confirm New Password"
                placeholder="Re-enter new password"
                value={confPw}
                onChangeText={(t) => {
                  setConfPw(t);
                  if (pwErrors.confirm) setPwErrors((p) => ({ ...p, confirm: '' }));
                }}
                secure
                error={pwErrors.confirm}
              />
              <PrimaryButton title="Update Password" onPress={handleChangePassword} loading={savingPw} />
            </View>
          )}
        </>
      )}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.olive, marginBottom: 14 },
  divider: { height: 1, backgroundColor: '#EEE', marginVertical: 22 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  toggleTitle: { fontSize: 16, fontWeight: '700', color: '#333' },
  toggleArrow: { color: COLORS.olive, fontSize: 14, fontWeight: '800' },
  sectionBody: { marginTop: 16 },
});