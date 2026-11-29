/**
 * cartSync.js
 * ===========
 * Shares the CURRENT cart of the logged-in user between
 *   - Module 2 (GroceryScreen)  → publishCart(cart, resultData) whenever the cart changes
 *   - Module 6 (Shopping)       → getCurrentCart() / subscribeCart() to show it
 *
 * Rules
 *   - Only the cart of the user who is logged in right now is shown.
 *   - Module 6 shows exactly what Module 2's cart holds at this moment
 *     (nothing added → empty; a new list generated → cart cleared → empty again).
 *   - The cart lives in memory only (no Firestore, no security rules needed, no stale items
 *     from an older session). Closing the app clears it, the same as Module 2's own cart.
 */

let _auth = null;
try {
  const fb = require("./firebaseConfig");
  _auth = fb.auth || null;
} catch (_) {}

export function currentUserEmail() {
  try {
    return (_auth && _auth.currentUser && _auth.currentUser.email) || "";
  } catch (_) {
    return "";
  }
}

// Who owns the cart right now (same fallback Module 2 uses for its own records).
export function cartOwner() {
  return String(currentUserEmail() || "anonymous").toLowerCase();
}

// Handles "180 PKR", "Rs. 180", "Rs.1,200", 1200 ...
export function parsePrice(value) {
  const match = String(value ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : 0;
}

// cart = { itemName: quantity }, resultData = [{ name, price, est }]
//   → [{ name, price, est, unitPrice, qty, lineTotal }]  (only items with qty > 0)
export function buildCartItems(cart, resultData) {
  const itemByName = {};
  (resultData || []).forEach((item) => {
    if (item && item.name != null) itemByName[item.name] = item;
  });

  return Object.keys(cart || {})
    .filter((name) => Number(cart[name]) > 0)
    .map((name) => {
      const found = itemByName[name];
      const priceText = found && found.price != null ? String(found.price) : "";
      const unitPrice = Math.round(parsePrice(priceText));
      const qty = Number(cart[name]);
      return { name, price: priceText, est: !!(found && found.est), unitPrice, qty, lineTotal: unitPrice * qty };
    });
}

// ---------------------------------------------------------------------------
// The live cart (one logged-in user at a time)
// ---------------------------------------------------------------------------
let store = { owner: "", items: [], updatedMs: 0 };
const listeners = new Set();

function notify() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (_) {}
  });
}

// Called by Module 2 every time its cart (or its list) changes. Never throws.
export function publishCart(cart, resultData) {
  try {
    store = { owner: cartOwner(), items: buildCartItems(cart, resultData), updatedMs: Date.now() };
    notify();
    return true;
  } catch (_) {
    return false;
  }
}

// Called by Module 6. Items are returned only if they belong to the user logged in right now.
export function getCurrentCart() {
  if (store.owner !== cartOwner()) return { items: [], updatedMs: 0 };
  return { items: store.items, updatedMs: store.updatedMs };
}

// Module 6 subscribes to get every change immediately. Returns an unsubscribe function.
export function subscribeCart(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Optional: call this when the user logs out.
export function clearCartMemory() {
  store = { owner: "", items: [], updatedMs: 0 };
  notify();
}

// Same function under the name the earlier patch script used (keeps old code working).
export const saveCartToFirestore = publishCart;