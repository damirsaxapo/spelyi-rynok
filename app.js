"use strict";
const products = [
  {
    "id": "tomatoes",
    "name": "Томаты мясистые",
    "group": "Овощи",
    "note": "Сочные, с тонкой кожицей",
    "unit": "500 г",
    "price": 145
  },
  {
    "id": "mandarins",
    "name": "Мандарины с листом",
    "group": "Фрукты",
    "note": "Сладкие с лёгкой кислинкой",
    "unit": "1 кг",
    "price": 340
  },
  {
    "id": "radishes",
    "name": "Редис пучковой",
    "group": "Овощи",
    "note": "Хрустящий, чуть острый",
    "unit": "1 пучок",
    "price": 135
  },
  {
    "id": "pears",
    "name": "Груши Конференция",
    "group": "Фрукты",
    "note": "Медовые, с плотной мякотью",
    "unit": "500 г",
    "price": 185
  },
  {
    "id": "basil",
    "name": "Базилик зелёный",
    "group": "Зелень",
    "note": "Пряные нежные листья",
    "unit": "50 г",
    "price": 115
  },
  {
    "id": "plums",
    "name": "Сливы тёмные",
    "group": "Фрукты",
    "note": "Бархатистые, янтарные внутри",
    "unit": "500 г",
    "price": 230
  }
];
const requiredPacks = {
  "tomato-basil": [
    {
      "tomatoes": 1,
      "basil": 1
    },
    {
      "tomatoes": 2,
      "basil": 2
    }
  ],
  "citrus-radish": [
    {
      "radishes": 1,
      "mandarins": 1,
      "basil": 1
    },
    {
      "radishes": 1,
      "mandarins": 1,
      "basil": 1
    }
  ],
  "roast-fruit": [
    {
      "pears": 1,
      "plums": 1
    },
    {
      "pears": 2,
      "plums": 2
    }
  ]
};
const inventory = new Map(products.map(product => [product.id, product]));
const key = "spelyi-rynok:cart:v1";
const cash = new Intl.NumberFormat("ru-RU");
const money = value => cash.format(value) + " ₽";
const byId = id => document.getElementById(id);
const page = document.body.dataset.page;
const cart = new Map();
const status = byId("announce");
const query = new URLSearchParams(location.search);
const box = {size: query.get("size") === "2" ? 2 : 1, fruit: query.get("fruit") === "pears" ? "pears" : "plums"};
let servings = query.get("size") === "2" ? 2 : 1;
let receiptOpen = false;

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    cart.clear();
    for (const {id} of products) {
      if (Number.isInteger(saved[id]) && saved[id] > 0 && saved[id] <= 99) cart.set(id, saved[id]);
    }
  } catch { /* The current page can also be used without browser storage. */ }
}

function controls(p) {
  const n = cart.get(p.id) || 0;
  if (!n) return '<button class="add" data-id="' + p.id + '" data-change="1" aria-label="В корзину: ' + p.name + '"><span aria-hidden="true">+</span> В корзину</button>';
  return '<div class="qty"><button data-id="' + p.id + '" data-change="-1" aria-label="Убрать одну упаковку: ' + p.name +
    '">−</button><output aria-label="Упаковок">' + n + '</output><button data-id="' + p.id + '" data-change="1" aria-label="Добавить упаковку: ' +
    p.name + '"' + (n === 99 ? " disabled" : "") + '>+</button></div>';
}

function saveCart() {
  try {
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(cart)));
  } catch { /* Memory-only fallback. */ }
  refresh();
}

function total() {
  return Array.from(cart).reduce((sum,[id,n]) => sum + inventory.get(id).price * n, 0);
}

function renderCart() {
  const panel = byId("cart-content");
  if (receiptOpen) return;
  byId("cart-title").textContent = "Ваша корзина";
  if (!cart.size) {
    panel.innerHTML = '<div class="empty-state"><img src="assets/box-plums.webp" alt="Продукты в бумажном пакете"><div><h2>Пока пусто</h2><p>Начните с готовой корзины недели или выберите продукты по одному на прилавке.</p><a href="catalog.html" class="box-add">На прилавок</a> <a class="text-link" href="weekly.html">Корзина недели</a></div></div>';
    return;
  }
  const rows = products.filter(p => cart.has(p.id)).map(p =>
    '<div class="cart-line"><a class="cart-pic" href="product-' + p.id + '.html"><img src="assets/' + p.id + '.webp" alt="' + p.name + '"></a><div class="cart-name"><a href="product-' + p.id + '.html">' + p.name + '</a><small>' + p.unit + ' · ' + money(p.price) + ' за упаковку</small></div>' +
    controls(p) + '<strong class="line-sum">' + money(p.price * cart.get(p.id)) + '</strong></div>').join("");
  panel.innerHTML = '<div class="cart-columns"><section class="cart-lines" aria-label="Выбранные продукты">' + rows +
    '<a class="cart-continue" href="catalog.html">Дополнить с прилавка</a></section><aside class="order-summary"><h2>Ваш заказ</h2><div class="total"><span>Итого</span><span>' + money(total()) +
    '</span></div><p class="cart-note">Демонстрационный заказ оформляется без оплаты. Доставка отключена.</p><button class="primary" id="checkout">Оформить демо-заказ</button></aside></div>';
}

function checkout() {
  if (!cart.size) return;
  const receipt = products.filter(p => cart.has(p.id)).map(p => '<li><span>' + p.name + ' × ' + cart.get(p.id) + '</span><b>' + money(p.price * cart.get(p.id)) + '</b></li>').join("");
  byId("cart-title").textContent = "Демо-заказ собран";
  byId("cart-content").innerHTML = '<div class="order-summary receipt-card"><h2>Список покупок</h2><ul class="receipt">' + receipt + '</ul><div class="total"><span>Сумма</span><span>' + money(total()) + '</span></div><p>Покупка учебная. Деньги не списаны.</p><a href="catalog.html" class="primary">Вернуться на прилавок</a></div>';
  receiptOpen = true;
  cart.clear();
  saveCart();
  byId("cart-content").querySelector("a").focus();
  status.textContent = "Демо-заказ собран.";
}

function boxProducts() { return ["tomatoes","basil",box.fruit].map(id => inventory.get(id)); }

function paintBox() {
  const items = boxProducts();
  byId("box-items").innerHTML = items.map(p => {
    const weight = box.size === 1 ? p.unit : p.id === "basil" ? "100 г" : "1 кг";
    const other = box.fruit === "plums" ? "груши" : "сливы";
    return '<li><img src="assets/' + p.id + '.webp" alt=""><div><strong><a href="product-' + p.id + '.html">' + p.name +
      '</a></strong><small>' + weight + '</small>' + (p.id === box.fruit ? '<button id="swap-fruit">Заменить на ' + other + '</button>' : '') + '</div><b>' + money(p.price * box.size) + '</b></li>';
  }).join("");
  byId("box-total").textContent = money(items.reduce((sum,p) => sum + p.price * box.size, 0));
  byId("box-photo").src = "assets/box-" + box.fruit + ".webp";
  byId("box-photo").alt = "Корзина с томатами, базиликом и " + (box.fruit === "plums" ? "тёмными сливами" : "грушами");
  byId("box-recipe").href = "recipe-tomato-basil.html?size=" + box.size;
  byId("box-add").disabled = items.some(p => (cart.get(p.id) || 0) + box.size > 99);
  byId("box-limit").hidden = !byId("box-add").disabled;
  document.querySelectorAll("[data-size]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.size) === box.size)));
}

function recipeNeeds() {
  const recipe = document.querySelector("[data-recipe]").dataset.recipe;
  return Object.entries(requiredPacks[recipe][servings-1]).map(([id,target]) => ({
    p:inventory.get(id), needed:Math.max(0, target - (cart.get(id) || 0))
  })).filter(item => item.needed > 0);
}

function paintRecipe() {
  const needs = recipeNeeds();
  document.querySelectorAll("[data-servings]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.servings) === servings)));
  document.querySelectorAll("[data-small]").forEach(el => el.textContent = servings === 2 ? el.dataset.large : el.dataset.small);
  byId("recipe-buy-list").textContent = needs.length
    ? needs.map(({p,needed}) => p.name + " · " + needed + " × " + p.unit).join(" / ")
    : "Все продукты с прилавка для этого рецепта уже есть в корзине.";
  byId("recipe-cart").textContent = needs.length
    ? "Добавить недостающее · " + money(needs.reduce((sum,{p,needed}) => sum + p.price * needed,0))
    : "Перейти в корзину";
}

function refresh() {
  const count = Array.from(cart.values()).reduce((a,b) => a+b, 0);
  document.querySelector("[data-count]").textContent = count;
  document.querySelector("[data-open-cart]").setAttribute("aria-label", "Корзина. Упаковок: " + count);
  document.querySelectorAll("[data-controls]").forEach(wrapper => wrapper.innerHTML = controls(inventory.get(wrapper.dataset.controls)));
  if (page === "cart") renderCart();
  if (page === "weekly") paintBox();
  if (page === "recipe") paintRecipe();
}

function chooseFilter(group) {
  const allowed = ["Все","Фрукты","Овощи","Зелень"];
  if (!allowed.includes(group)) group = "Все";
  let visible=0;
  document.querySelectorAll("#products article").forEach(article => {
    article.hidden = group !== "Все" && group !== article.dataset.group;
    if (!article.hidden) visible++;
  });
  document.querySelectorAll("[data-filter]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filter === group)));
  byId("filter-count").textContent = visible + (visible === 1 ? " товар" : visible < 5 ? " товара" : " товаров");
}

function setQuery(values) {
  const url = new URL(location.href);
  for (const [key,value] of Object.entries(values)) url.searchParams.set(key,value);
  try { history.replaceState(null, "", url); } catch { /* file previews may restrict history */ }
}

document.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.change) {
    const id=b.dataset.id;
    const scope=b.closest("[data-controls]") || byId("cart-content");
    const value=Math.max(0,Math.min(99,(cart.get(id)||0)+Number(b.dataset.change)));
    if (value) cart.set(id,value);
    else cart.delete(id);
    saveCart();
    const focus=scope.querySelector('[data-id="'+id+'"][data-change="'+b.dataset.change+'"]:not(:disabled)') || scope.querySelector('[data-id="'+id+'"]:not(:disabled)') || scope.querySelector("a,button");
    focus?.focus({preventScroll:true});
    status.textContent = inventory.get(id).name + ". Упаковок в корзине: " + value;
  }
  if (b.dataset.filter) { chooseFilter(b.dataset.filter); setQuery({group:b.dataset.filter}); status.textContent=byId("filter-count").textContent; }
  if (b.dataset.size || b.id === "swap-fruit") {
    if (b.dataset.size) box.size=Number(b.dataset.size);
    else box.fruit=box.fruit === "plums" ? "pears" : "plums";
    paintBox();
    setQuery(box);
    if (b.id === "swap-fruit") byId("swap-fruit").focus({preventScroll:true});
    status.textContent = "Состав обновлён. Стоимость " + byId("box-total").textContent;
  }
  if (b.id === "box-add") {
    for (const p of boxProducts()) cart.set(p.id,(cart.get(p.id)||0)+box.size);
    saveCart();
    location.assign("cart.html");
  }
  if (b.dataset.servings) {
    servings=Number(b.dataset.servings);
    paintRecipe();
    setQuery({size:servings});
    status.textContent = "Состав обновлён. " + byId("recipe-cart").textContent;
  }
  if (b.id === "recipe-cart") {
    for (const {p,needed} of recipeNeeds()) cart.set(p.id,(cart.get(p.id)||0)+needed);
    saveCart();
    location.assign("cart.html");
  }
  if (b.id === "checkout") checkout();
});

function redirectLegacy() {
  if (page !== "home") return;
  const route = {"#weekly":"weekly.html","#catalog":"catalog.html","#kitchen":"recipes.html","#tomatoes":"product-tomatoes.html"}[location.hash];
  if (route) location.replace(route);
}
redirectLegacy();
window.addEventListener("hashchange",redirectLegacy);
window.addEventListener("pageshow", () => { loadCart(); refresh(); });
window.addEventListener("storage", e => {
  if (e.key === key || e.key === null) { receiptOpen=false; loadCart(); refresh(); }
});
loadCart();
refresh();
if (page === "catalog") chooseFilter(query.get("group") || "Все");
