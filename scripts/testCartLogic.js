const assert = require("node:assert/strict");
const { initCart, increment, decrement, cartTotal, cartLines, canIncrement } = require("../CartLogic");

const items = [
  { name: "Rice", price: 100.4, quantity: 2 },
  { name: "Milk", price: 80, quantity: 1 },
  { name: "Eggs", price: 150, quantity: 0 },
];
const recommended = initCart(items);
assert.deepEqual(recommended, { Rice: 2, Milk: 1, Eggs: 1 });
assert.ok(Object.values(recommended).every((quantity) => quantity >= 1));

let cart = decrement({ Eggs: 1 }, "Eggs");
assert.deepEqual(cart, {});
cart = decrement(cart, "Eggs");
assert.deepEqual(cart, {});
assert.deepEqual(cartLines(cart, items), []);

const initial = { Rice: 2, Milk: 1 };
assert.equal(canIncrement(initial, items, "Rice", 500), true);
assert.equal(canIncrement(initial, items, "Rice", 379), false);
assert.deepEqual(increment(initial, items, "Rice", 379), initial);
assert.deepEqual(increment(initial, items, "Rice", 400), { Rice: 3, Milk: 1 });

// The screen and cartSync round unit prices to whole PKR before line multiplication.
assert.equal(cartTotal(initial, items), 280);
assert.deepEqual(cartLines(initial, items), [
  { name: "Rice", quantity: 2, price: 100, lineTotal: 200 },
  { name: "Milk", quantity: 1, price: 80, lineTotal: 80 },
]);
assert.deepEqual(initCart(items), recommended);

console.log("Cart logic checks passed.");
