function itemPrice(items, name) {
  const item = (items || []).find((candidate) => candidate && candidate.name === name);
  const price = Number(item && item.price);
  return Number.isFinite(price) && price > 0 ? Math.round(price) : 0;
}

function initCart(items) {
  return (items || []).reduce((cart, item) => {
    if (item && item.name != null) {
      const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
      cart[item.name] = quantity;
    }
    return cart;
  }, {});
}

function cartTotal(cart, items) {
  return Object.entries(cart || {}).reduce((total, [name, quantity]) => {
    return total + itemPrice(items, name) * Math.max(0, Number(quantity) || 0);
  }, 0);
}

function canIncrement(cart, items, name, budget) {
  const limit = Number(budget);
  const price = itemPrice(items, name);
  return price > 0 && Number.isFinite(limit) && limit >= 0 && cartTotal(cart, items) + price <= limit;
}

function increment(cart, items, name, budget) {
  if (!canIncrement(cart, items, name, budget)) return cart || {};
  return { ...(cart || {}), [name]: Math.max(0, Number((cart || {})[name]) || 0) + 1 };
}

function decrement(cart, name) {
  const next = { ...(cart || {}) };
  const quantity = Math.max(0, Number(next[name]) || 0) - 1;
  if (quantity <= 0) delete next[name];
  else next[name] = quantity;
  return next;
}

function cartLines(cart, items) {
  const itemByName = new Map((items || []).filter(Boolean).map((item) => [item.name, item]));
  return Object.entries(cart || {})
    .filter(([, quantity]) => Number(quantity) > 0)
    .map(([name, quantity]) => {
      const item = itemByName.get(name);
      const price = itemPrice(items, name);
      const qty = Math.floor(Number(quantity));
      return { name, quantity: qty, price, lineTotal: price * qty };
    })
    .filter((line) => itemByName.has(line.name));
}

module.exports = { initCart, increment, decrement, cartTotal, cartLines, canIncrement };
