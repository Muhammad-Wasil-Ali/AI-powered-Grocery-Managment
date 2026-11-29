/**
 * userProfile.js
 * Firestore helpers for the user profile.
 * Data is stored at:  users/{uid}  ->  { username, usernameLower, email,
 *                                        conditions[], profileCompleted, createdAt, updatedAt }
 * The document id is the Firebase Auth uid, so Firestore security rules can
 * guarantee that every user reads/writes ONLY their own profile.
 */

import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebaseConfig";

// Condition ids are also what the Recipe Book filter will use later.
export const HEALTH_CONDITIONS = [
  {
    id: "diabetic",
    label: "High Diabetes",
    icon: "🩸",
    desc: "Low sugar and carb recipes",
  },
  {
    id: "highCholesterol",
    label: "High Cholesterol",
    icon: "🧈",
    desc: "Low saturated fat recipes",
  },
  {
    id: "cardiac",
    label: "Cardiac (Heart)",
    icon: "❤️",
    desc: "Low salt and low fat recipes",
  },
  {
    id: "highBP",
    label: "High Blood Pressure",
    icon: "💓",
    desc: "Low sodium recipes",
  },
  { id: "normal", label: "Normal", icon: "🥗", desc: "No special restriction" },
];

export const getConditionLabel = (id) =>
  HEALTH_CONDITIONS.find((c) => c.id === id)?.label || id;

/** Reads the profile of the given uid. Returns null if it does not exist yet. */
export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

/**
 * Creates or updates the profile (merge = other fields are never wiped).
 * "createdAt" is written only when the profile is created for the first time.
 */
export async function saveUserProfile(
  uid,
  { username, email, conditions, isNew = false },
) {
  // Safety net: "normal" is always stored alone.
  const cleanConditions = conditions.includes("normal")
    ? ["normal"]
    : [...new Set(conditions)];
  const cleanName = String(username).trim();

  const payload = {
    username: cleanName,
    usernameLower: cleanName.toLowerCase(),
    email: String(email).trim().toLowerCase(),
    conditions: cleanConditions,
    profileCompleted: true,
    updatedAt: serverTimestamp(),
  };
  if (isNew) payload.createdAt = serverTimestamp();

  await setDoc(doc(db, "users", uid), payload, { merge: true });
}
