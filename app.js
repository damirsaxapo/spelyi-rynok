"use strict";

const products = [
  {id: "tomatoes", name: "Томаты мясистые", group: "Овощи", note: "Сочные, с тонкой кожицей", unit: "500 г", price: 145},
  {id: "mandarins", name: "Мандарины с листом", group: "Фрукты", note: "Сладкие с лёгкой кислинкой", unit: "1 кг", price: 340},
  {id: "radishes", name: "Редис пучковой", group: "Овощи", note: "Хрустящий, чуть острый", unit: "1 пучок", price: 135},
  {id: "pears", name: "Груши Конференция", group: "Фрукты", note: "Медовые, с плотной мякотью", unit: "500 г", price: 185},
  {id: "basil", name: "Базилик зелёный", group: "Зелень", note: "Пряные нежные листья", unit: "50 г", price: 115},
  {id: "plums", name: "Сливы тёмные", group: "Фрукты", note: "Бархатистые, янтарные внутри", unit: "500 г", price: 230}
];
const formatMoney = new Intl.NumberFormat("ru-RU");
const money = value => formatMoney.format(value) + " ₽";
const key = "spelyi-rynok:cart:v1";
const cart = new Map();
const grid = document.getElementById("products");
const cartDialog = document.getElementById("cart");
const recipeDialog = document.getElementById("recipe");
const content = document.getElementById("cart-content");
const title = document.getElementById("cart-title");
const status = document.getElementById("announce");

try {
  const stored = JSON.parse(localStorage.getItem(key)) || {};
  for (const {id} of products) {
    if (Number.isInteger(stored[id]) && stored[id] > 0 && stored[id] <= 99) cart.set(id, stored[id]);
  }
} catch { /* The basket also works in memory when storage is unavailable. */ }

function quantityControl(product) {
  const count = cart.get(product.id) || 0;
  if (!count) {
    return '<button class="add" data-change="1" data-id="' + product.id + '" aria-label="В корзину: ' + product.name + '"><span aria-hidden="true">+</span> В корзину</button>';
  }
  return '<div class="qty">' +
    '<button data-change="-1" data-id="' + product.id + '" aria-label="Убрать одну упаковку: ' + product.name + '">−</button>' +
    '<output aria-label="Упаковок">' + count + '</output>' +
    '<button data-change="1" data-id="' + product.id + '" aria-label="Добавить упаковку: ' + product.name + '"' + (count >= 99 ? " disabled" : "") + '>+</button></div>';
}

function renderProducts() {
  grid.innerHTML = products.map(p => '<article class="product" id="' + p.id + '" data-group="' + p.group + '">' +
    '<div class="product-photo"><img src="assets/' + p.id + '.webp" alt="' + p.name + '" width="510" height="510" loading="lazy"><span class="unit">' + p.unit + '</span></div>' +
    '<div class="product-info"><div><h3>' + p.name + '</h3><p>' + p.note + '</p></div></div>' +
    '<div class="product-buy"><span class="price">' + money(p.price) + '</span><div data-controls="' + p.id + '">' + quantityControl(p) + '</div></div></article>').join("");
}

function setFilter(filter, announce = true) {
  let visible = 0;
  grid.querySelectorAll(".product").forEach(card => {
    card.hidden = filter !== "Все" && card.dataset.group !== filter;
    if (!card.hidden) visible++;
  });
  document.querySelectorAll("[data-filter]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.filter === filter)));
  if (announce) status.textContent = "Раздел " + filter + ". Товаров на прилавке: " + visible;
}

function updateBadge() {
  const count = [...cart.values()].reduce((sum, n) => sum + n, 0);
  document.querySelector("[data-count]").textContent = count;
  document.querySelector("[data-open-cart]").setAttribute("aria-label", "Открыть корзину. Упаковок: " + count);
}

function updateCart() {
  updateBadge();
  try {
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(cart)));
  } catch { /* In-memory mode. */ }
  products.forEach(p => grid.querySelector('[data-controls="' + p.id + '"]').innerHTML = quantityControl(p));
}

function entries() {
  return products.filter(p => cart.has(p.id));
}

function total() {
  return entries().reduce((sum, p) => sum + p.price * cart.get(p.id), 0);
}

function renderCart() {
  title.textContent = "Ваша корзина";
  if (!cart.size) {
    content.innerHTML = '<div class="cart-empty"><p>Корзина пока пуста. Загляните на прилавок за спелыми овощами и фруктами.</p><a class="empty-cta" data-to-catalog href="#catalog">К прилавку</a></div>';
    return;
  }
  content.innerHTML = entries().map(p => '<div class="cart-row"><img src="assets/' + p.id + '.webp" alt=""><div><h3>' + p.name + '</h3>' +
    '<div class="unit-cost">' + p.unit + ' · ' + money(p.price) + ' за упаковку</div></div>' + quantityControl(p) + '</div>').join("") +
    '<div class="total"><span>Итого</span><span>' + money(total()) + '</span></div>' +
    '<p class="cart-note">Это демонстрационная покупка. Оплата и доставка отключены.</p>' +
    '<button class="primary" id="checkout">Оформить демо-заказ</button>';
}

function checkout() {
  if (!cart.size) return;
  const receipt = entries().map(p => '<li><span>' + p.name + ' × ' + cart.get(p.id) + '</span><span>' + money(p.price * cart.get(p.id)) + '</span></li>').join("");
  title.textContent = "Демо-заказ собран";
  content.innerHTML = '<p>Ваш список покупок готов. Это пример заказа, деньги не списаны.</p><ul class="receipt">' + receipt +
    '</ul><div class="total"><span>Сумма</span><span>' + money(total()) + '</span></div><a class="primary" href="#catalog" data-to-catalog>Вернуться на прилавок</a>';
  cart.clear();
  updateCart();
  content.querySelector("a").focus();
  status.textContent = "Демо-заказ собран.";
}

function changeQuantity(button) {
  const product = products.find(p => p.id === button.dataset.id);
  const scope = cartDialog.open ? content : grid;
  const delta = Number(button.dataset.change);
  const count = Math.max(0, Math.min(99, (cart.get(product.id) || 0) + delta));
  if (count) cart.set(product.id, count);
  else cart.delete(product.id);
  updateCart();
  if (cartDialog.open) renderCart();
  const focusTarget = scope.querySelector('[data-id="' + product.id + '"][data-change="' + delta + '"]:not(:disabled)') ||
    scope.querySelector('[data-id="' + product.id + '"]:not(:disabled)') || scope.querySelector("button, a");
  focusTarget?.focus({preventScroll: true});
  status.textContent = product.name + ". В корзине упаковок: " + count;
}

document.addEventListener("click", event => {
  const button = event.target.closest("button, a, dialog");
  if (!button) return;
  if (button.hasAttribute("data-filter")) setFilter(button.dataset.filter);
  if (button.id === "hero-tomato") setFilter("Все", false);
  if (button.hasAttribute("data-change")) changeQuantity(button);
  if (button.hasAttribute("data-open-cart")) { renderCart(); cartDialog.showModal(); }
  if (button.id === "open-recipe") recipeDialog.showModal();
  if (button.hasAttribute("data-dismiss") || button.hasAttribute("data-to-catalog")) button.closest("dialog").close();
  if (button.id === "checkout") checkout();
  if (button.id === "recipe-cart") {
    for (const id of ["tomatoes", "basil"]) cart.set(id, Math.min(99, (cart.get(id) || 0) + 1));
    updateCart();
    recipeDialog.close();
    renderCart();
    cartDialog.showModal();
  }
  if (event.target === button && button.tagName === "DIALOG") {
    const bounds = button.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) button.close();
  }
});

renderProducts();
updateBadge();
