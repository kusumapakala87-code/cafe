const ORDERS_KEY = "quickbite_orders";
const MAX_ORDERS = 10;
let menuItems = [];

const menuGrid = document.getElementById("menu-grid");
const filterButtons = document.querySelectorAll(".filter-btn");
const loadingMsg = document.getElementById("loading");
const menuError = document.getElementById("menu-error");

const orderForm = document.getElementById("order-form");
const nameInput = document.getElementById("customer-name");
const itemSelect = document.getElementById("item-select");
const quantityInput = document.getElementById("quantity");
const billTotal = document.getElementById("bill-total");

const nameError = document.getElementById("name-error");
const itemError = document.getElementById("item-error");
const quantityError = document.getElementById("quantity-error");

const ordersList = document.getElementById("orders-list");
const clearOrdersBtn = document.getElementById("clear-orders");

function calcTotal(price, qty) {
  return price * qty;
}

function renderMenu(items) {
  menuGrid.innerHTML = "";

  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "status-message";
    empty.textContent = "No items in this category.";
    menuGrid.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "menu-card";
    if (!item.available) card.classList.add("sold-out");

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = item.name;

    const category = document.createElement("p");
    category.className = "card-category";
    category.textContent = item.category;

    const price = document.createElement("p");
    price.className = "card-price";
    price.textContent = `₹${item.price}`;

    const status = document.createElement("p");
    status.className = item.available
      ? "card-status available"
      : "card-status unavailable";
    status.textContent = item.available ? "Available" : "Sold out";

    card.append(title, category, price, status);
    menuGrid.appendChild(card);
  });
}

function populateSelect(items) {
  itemSelect.length = 1; 

  items.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.available
      ? `${item.name} – ₹${item.price}`
      : `${item.name} (sold out)`;
    option.disabled = !item.available;
    itemSelect.appendChild(option);
  });
}

async function loadMenu() {
  loadingMsg.hidden = false;
  menuError.hidden = true;

  try {
    const response = await fetch("menu.json");

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("menu.json is not an array");
    }

    menuItems = data;
    renderMenu(menuItems);
    populateSelect(menuItems);
    setActiveButton(filterButtons[0]);
  } catch (error) {
    console.error("Menu load failed:", error);
    menuError.textContent =
      "Sorry, we couldn't load the menu right now. Please refresh the page or try again shortly.";
    menuError.hidden = false;
  } finally {
    loadingMsg.hidden = true;
  }
}

function setActiveButton(activeBtn) {
  filterButtons.forEach((btn) => btn.classList.remove("active"));
  activeBtn.classList.add("active");
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const category = btn.dataset.category;

    const filtered =
      category === "All"
        ? menuItems
        : menuItems.filter((item) => item.category === category);

    renderMenu(filtered);
    setActiveButton(btn);
  });
});

function updateBill() {
  const selectedId = Number(itemSelect.value);
  const qty = Number(quantityInput.value);
  const item = menuItems.find((m) => m.id === selectedId);

  if (!item || !Number.isInteger(qty) || qty < 1) {
    billTotal.textContent = "₹0";
    return;
  }

  billTotal.textContent = `₹${calcTotal(item.price, qty)}`;
}

itemSelect.addEventListener("change", updateBill);
quantityInput.addEventListener("input", updateBill);

function clearErrors() {
  nameError.textContent = "";
  itemError.textContent = "";
  quantityError.textContent = "";
}

function validateOrder() {
  clearErrors();

  const name = nameInput.value.trim();
  const itemId = Number(itemSelect.value);
  const qty = Number(quantityInput.value.trim());
  const item = menuItems.find((m) => m.id === itemId);

  let isValid = true;

  if (name.length < 3) {
    nameError.textContent = "Please enter a name with at least 3 characters.";
    isValid = false;
  }

  if (!item) {
    itemError.textContent = "Please choose an item from the menu.";
    isValid = false;
  } else if (!item.available) {
    itemError.textContent = "Sorry, that item is sold out.";
    isValid = false;
  }

  if (!Number.isInteger(qty) || qty < 1) {
    quantityError.textContent = "Quantity must be a whole number of 1 or more.";
    isValid = false;
  }

  return isValid ? { name, item, qty } : null;
}

function getOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Could not read saved orders:", error);
    return [];
  }
}

function saveOrders(orders) {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  } catch (error) {
    console.error("Could not save orders:", error);
  }
}

function renderOrders() {
  const orders = getOrders();
  ordersList.innerHTML = "";

  if (orders.length === 0) {
    const li = document.createElement("li");
    li.className = "status-message";
    li.textContent = "No recent orders yet.";
    ordersList.appendChild(li);
    return;
  }

  orders.forEach((order) => {
    const li = document.createElement("li");
    li.textContent = `${order.name} ordered ${order.qty} × ${order.itemName} – ₹${order.total}`;
    ordersList.appendChild(li);
  });
}

orderForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const result = validateOrder();
  if (!result) return;

  const orders = getOrders();
  orders.unshift({
    id: Date.now(),
    name: result.name,
    itemName: result.item.name,
    qty: result.qty,
    total: calcTotal(result.item.price, result.qty),
  });

  saveOrders(orders.slice(0, MAX_ORDERS));
  renderOrders();

  orderForm.reset();
  updateBill(); 
});

clearOrdersBtn.addEventListener("click", () => {
  localStorage.removeItem(ORDERS_KEY);
  renderOrders();
});

renderOrders();
updateBill();
loadMenu();