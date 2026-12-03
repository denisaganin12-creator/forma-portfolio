const shop = document.querySelector(".orne");
const filterBar = shop.querySelector(".orne-filters");
const categoryButtons = [...shop.querySelectorAll("[data-category-filter]")];
const budgetButton = shop.querySelector(".orne-budget");
const emptyCatalog = shop.querySelector(".orne-empty");
const catalogStatus = shop.querySelector("[data-catalog-status]");
const pieces = [...shop.querySelectorAll("[data-piece]")];
const cart = shop.querySelector(".orne-cart");
const cartLink = shop.querySelector(".orne-cart-link");
const cartCount = shop.querySelector(".orne-count");
const cartList = shop.querySelector(".orne-cart-list");
const cartEmpty = shop.querySelector(".orne-cart-empty");
const order = shop.querySelector(".orne-order");
const cartFooter = shop.querySelector(".orne-cart-footer");
const cartTotal = shop.querySelector(".orne-total strong");
const cartStatus = shop.querySelector("[data-cart-status]");
const checkout = shop.querySelector(".orne-checkout");
const lineTemplate = shop.querySelector(".orne-line-template");
const currency = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});
const storageKey = "forma-orne-cart";
const products = new Map(
  pieces.map((piece) => [
    piece.dataset.piece,
    {
      name: piece.querySelector("h3").textContent,
      image: piece.querySelector("img").getAttribute("src"),
      price: Number(piece.dataset.price),
    },
  ]),
);
const units = new Map();
let category = "all";
let limited = false;

try {
  const saved = JSON.parse(localStorage.getItem(storageKey)) || {};
  for (const id of products.keys()) {
    if (Number.isInteger(saved[id]) && saved[id] > 0) units.set(id, Math.min(9, saved[id]));
  }
} catch {
  // The cart remains usable when storage is disabled.
}

function filterCatalog() {
  let matches = 0;
  for (const piece of pieces) {
    const matchesCategory = category === "all" || category === piece.dataset.category;
    const matchesPrice = !limited || Number(piece.dataset.price) <= 9000;
    piece.hidden = !matchesCategory || !matchesPrice;
    if (!piece.hidden) matches++;
  }
  for (const button of categoryButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.categoryFilter === category));
  }
  budgetButton.setAttribute("aria-pressed", String(limited));
  emptyCatalog.hidden = matches > 0;
  catalogStatus.textContent = matches ? "Украшений в подборке: " + matches : "По выбранным фильтрам ничего нет.";
}

function updateCart() {
  const lines = document.createDocumentFragment();
  let total = 0;
  let quantity = 0;
  for (const [id, count] of units) {
    const item = products.get(id);
    const line = lineTemplate.content.firstElementChild.cloneNode(true);
    line.dataset.cartItem = id;
    line.querySelector("img").src = item.image;
    line.querySelector("h3").textContent = item.name;
    line.querySelector(".orne-line-price").textContent = currency.format(item.price * count);
    line.querySelector(".orne-quantity span").textContent = String(count);
    line.querySelector('[data-delta="1"]').disabled = count === 9;
    for (const [action, label] of [["1", "Добавить"], ["-1", "Уменьшить количество"], ["remove", "Убрать"]]) {
      line.querySelector('[data-delta="' + action + '"]').setAttribute("aria-label", label + " — " + item.name);
    }
    total += item.price * count;
    quantity += count;
    lines.append(line);
  }
  cartList.replaceChildren(lines);
  cartCount.textContent = String(quantity);
  cartTotal.textContent = currency.format(total);
  cartEmpty.hidden = units.size > 0 || !order.hidden;
  cartFooter.hidden = units.size === 0;
  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(units)));
  } catch {
    // In-memory state also supports the complete demo.
  }
}

function openCart() {
  if (cart.open) return;
  cart.showModal();
  cart.querySelector(".orne-close").focus();
}

for (const button of categoryButtons) {
  button.addEventListener("click", () => {
    category = button.dataset.categoryFilter;
    filterCatalog();
  });
}
budgetButton.addEventListener("click", () => {
  limited = !limited;
  filterCatalog();
});
shop.querySelector("[data-clear]").addEventListener("click", () => {
  category = "all";
  limited = false;
  filterCatalog();
  categoryButtons[0].focus();
});

for (const piece of pieces) {
  const button = piece.querySelector(".orne-add");
  button.addEventListener("click", () => {
    const id = piece.dataset.piece;
    order.hidden = true;
    const count = Math.min(9, (units.get(id) || 0) + 1);
    units.set(id, count);
    updateCart();
    openCart();
    cartStatus.textContent = products.get(id).name + " в корзине, количество: " + count + ".";
  });
  button.hidden = false;
}

cartLink.addEventListener("click", openCart);
cartList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-delta]");
  if (!button) return;
  const { cartItem } = button.closest("[data-cart-item]").dataset;
  const action = button.dataset.delta;
  const count = action === "remove" ? 0 : (units.get(cartItem) || 0) + Number(action);
  if (count > 0) units.set(cartItem, Math.min(9, count));
  else units.delete(cartItem);
  updateCart();
  const line = [...cartList.children].find((item) => item.dataset.cartItem === cartItem);
  const updatedControl = line?.querySelector('[data-delta="' + action + '"]:not(:disabled)');
  (updatedControl || line?.querySelector('[data-delta="-1"]') || cartList.querySelector("button") || cart.querySelector(".orne-close")).focus();
  cartStatus.textContent = count > 0 ? products.get(cartItem).name + ", количество: " + count + "." : products.get(cartItem).name + " убрано из корзины.";
});
checkout.addEventListener("click", () => {
  if (!units.size) return;
  const lines = [...units].map(([id, count]) => {
    const item = products.get(id);
    return item.name + " × " + count + " — " + currency.format(item.price * count);
  });
  const result = ["ORNE", "Ваш список украшений", "", ...lines, "", "Итого: " + cartTotal.textContent];
  const file = new Blob([result.join("\n")], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "orne-selection.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  order.hidden = false;
  order.focus();
});

updateCart();
filterCatalog();
filterBar.hidden = false;
cartLink.hidden = false;
