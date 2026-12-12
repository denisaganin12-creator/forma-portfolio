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
const sizes = {
  ring: { title: "Размер кольца", values: [16, 17, 18], unit: " мм" },
  pendant: { title: "Длина цепочки", values: [42, 43, 44, 45, 46, 47], unit: " см" },
};
for (const [id, {title, values, unit}] of Object.entries(sizes)) {
  const product = products.get(id);
  for (const value of values) {
    products.set(id + "-" + value, { ...product, size: title + " " + value + unit });
  }
}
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
    const size = line.querySelector(".orne-line-size");
    size.textContent = item.size || (sizes[id] ? "Размер на примерке" : "");
    size.hidden = !size.textContent;
    line.querySelector(".orne-line-price").textContent = currency.format(item.price * count);
    line.querySelector(".orne-quantity span").textContent = String(count);
    line.querySelector('[data-delta="1"]').disabled = count === 9;
    for (const [action, label] of [["1", "Добавить"], ["-1", "Уменьшить количество"], ["remove", "Убрать"]]) {
      line.querySelector('[data-delta="' + action + '"]').setAttribute("aria-label", label + " — " + item.name + (item.size ? ", " + item.size : ""));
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

function addPiece(id) {
  order.hidden = true;
  const count = Math.min(9, (units.get(id) || 0) + 1);
  units.set(id, count);
  updateCart();
  openCart();
  cartStatus.textContent = products.get(id).name + " в корзине, количество: " + count + ".";
}

const viewer = shop.querySelector(".orne-view");
const zoom = viewer.querySelector(".orne-zoom");
const photo = zoom.querySelector("img");
const pager = viewer.querySelector(".orne-pager");
const dimensions = viewer.querySelector("fieldset");
const choices = dimensions.querySelector("div");
const buy = viewer.querySelector(".orne-buy");
const feature = shop.querySelector(".orne-feature");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
let selection = [];
let current = 0;
let selectedId;

function setZoom(active) {
  if (!active) photo.style.removeProperty("transform-origin");
  zoom.setAttribute("aria-pressed", String(active));
  zoom.querySelector("span").textContent = active ? "−" : "+";
}

function showPiece(index) {
  current = (index + selection.length) % selection.length;
  const piece = selection[current];
  const id = piece.dataset.piece;
  const product = products.get(id);
  const size = sizes[id];
  selectedId = id;
  setZoom(false);
  photo.src = product.image;
  photo.alt = product.name;
  pager.hidden = selection.length < 2;
  pager.querySelector("span").textContent = current + 1 + " / " + selection.length;
  viewer.querySelector("h2").textContent = product.name;
  viewer.querySelector("[data-metal]").textContent = piece.querySelector(".orne-piece-info p").textContent;
  viewer.querySelector("[data-about]").textContent = piece.querySelector("details p").textContent
    + (size ? "" : " " + piece.querySelector("details p:last-child").textContent + ".");
  buy.lastElementChild.textContent = currency.format(product.price);
  dimensions.hidden = !size;
  choices.replaceChildren();
  if (size) {
    dimensions.querySelector("legend").textContent = size.title + ", " + size.unit.trim();
    for (const value of size.values) {
      const option = document.createElement("button");
      option.type = "button";
      option.textContent = value;
      option.setAttribute("aria-pressed", "false");
      option.addEventListener("click", () => {
        const active = option.getAttribute("aria-pressed") !== "true";
        for (const button of choices.children) button.setAttribute("aria-pressed", String(button === option && active));
        selectedId = active ? id + "-" + value : id;
      });
      choices.append(option);
    }
  }
  if (!viewer.open) viewer.showModal();
  else if (!reduced.matches) {
    photo.animate([{ opacity: 0.5, scale: "1.1" }, { opacity: 1, scale: "1" }], { duration: 430, easing: "ease-out" });
  }
  viewer.scrollTop = 0;
}

for (const piece of pieces) {
  const button = piece.querySelector(".orne-add");
  const enlarge = piece.querySelector(".orne-enlarge");
  button.addEventListener("click", () => addPiece(piece.dataset.piece));
  enlarge.addEventListener("click", () => {
    selection = pieces.filter((el) => !el.hidden);
    showPiece(selection.indexOf(piece));
  });
  enlarge.hidden = false;
  button.hidden = false;
}
feature.hidden = false;
feature.addEventListener("click", () => {
  selection = pieces;
  showPiece(0);
});
zoom.addEventListener("click", () => setZoom(zoom.getAttribute("aria-pressed") !== "true"));
zoom.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || reduced.matches || zoom.getAttribute("aria-pressed") !== "true") return;
  const rect = zoom.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 100;
  const y = ((event.clientY - rect.top) / rect.height) * 100;
  photo.style.transformOrigin = x + "% " + y + "%";
});
for (const button of pager.querySelectorAll("button")) {
  button.addEventListener("click", () => showPiece(current + Number(button.dataset.go)));
}
viewer.addEventListener("keydown", (event) => {
  if (pager.hidden || dimensions.contains(event.target)) return;
  if (event.key === "ArrowLeft") showPiece(current - 1);
  if (event.key === "ArrowRight") showPiece(current + 1);
});
buy.addEventListener("click", () => {
  viewer.close();
  addPiece(selectedId);
});

const studio = shop.querySelector(".orne-studio");
const reveal = studio.querySelector(".orne-reveal");
const sketch = studio.querySelector(".orne-sketch");
const drawingLabel = sketch.getAttribute("aria-label");
reveal.hidden = false;
reveal.addEventListener("click", () => {
  const real = studio.classList.toggle("orne-real");
  sketch.setAttribute("aria-label", real ? "Золотистое кольцо Lune на ткани" : drawingLabel);
  reveal.textContent = real ? "Показать эскиз" : "Показать кольцо";
});
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    studio.classList.add("orne-etched");
    observer.disconnect();
  }, {threshold: 0.2});
  observer.observe(studio);
}

cartLink.addEventListener("click", openCart);
cartList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-delta]");
  if (!button) return;
  const { cartItem } = button.closest("[data-cart-item]").dataset;
  order.hidden = true;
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
    return item.name + " × " + count + " — " + currency.format(item.price * count) + (item.size ? ", " + item.size : "");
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
