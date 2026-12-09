"use strict";

/* ------------------------------------------------------------------
   Business rules (roll number 258 -> R = 8)
   Discount rate        : 5 + R      = 13 percent
   Discount eligibility : at least 3 distinct selected items
   Service charge       : 100 + 20R  = PKR 260 per non-empty plan
   Maximum travellers     : smaller of seats left and 2 + R (= 10) per tour
   Additional rule      : group limit - a plan may hold at most
                          15 travellers in total (one tour guide team's capacity)
------------------------------------------------------------------- */
const ROLL_LAST_DIGIT = 8;
const DISCOUNT_RATE = (5 + ROLL_LAST_DIGIT) / 100;
const SERVICE_CHARGE = 100 + 20 * ROLL_LAST_DIGIT;
const QUANTITY_RULE_LIMIT = 2 + ROLL_LAST_DIGIT;
const DISCOUNT_MIN_ITEMS = 3;
const MAX_TOTAL_UNITS = 15;

// The selected plan: an array of { id, name, price, quantity } objects.
let plan = [];
let budgetChecked = false;

/* ---------------------------- Helpers ---------------------------- */

// Trim and lower-case text so searches ignore spaces and letter case.
function normalizeText(text) {
  return String(text).trim().toLowerCase();
}

// Round to two decimals (avoids floating-point noise such as 0.1 + 0.2).
function roundMoney(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function formatMoney(amount) {
  return "PKR " + amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// Per-tour traveller limit: the smaller of seats left and 2 + R.
function getMaxQuantity(service) {
  return Math.min(service.capacity, QUANTITY_RULE_LIMIT);
}

function findServiceById(id) {
  return services.find(function (service) {
    return service.id === id;
  });
}

// while loop: search the plan for an existing id; returns its index or -1.
function findPlanIndex(planList, id) {
  let index = 0;
  while (index < planList.length) {
    if (planList[index].id === id) {
      return index;
    }
    index++;
  }
  return -1;
}

// Total units in the plan, optionally leaving one item out.
function countUnits(planList, excludeId) {
  let units = 0;
  for (let i = 0; i < planList.length; i++) {
    if (planList[i].id !== excludeId) {
      units += planList[i].quantity;
    }
  }
  return units;
}

// Convert raw text to a number. Blank text becomes NaN (not 0).
function parseQuantity(raw) {
  const text = String(raw).trim();
  if (!text) {
    return NaN;
  }
  return Number(text);
}

/* ------------------------ Filtering logic ------------------------ */

function filterServices(list, query, category) {
  const q = normalizeText(query);
  return list.filter(function (service) {
    const nameMatches = q === "" || normalizeText(service.name).includes(q);
    const categoryMatches = category === "all" || service.category === category;
    return nameMatches && categoryMatches;
  });
}

/* ------------------------- Plan operations ------------------------ */

// Highest traveller count this tour may have, given the per-tour rule and the group limit.
function getAllowedQuantity(service, planList) {
  const room = MAX_TOTAL_UNITS - countUnits(planList, service.id);
  return Math.min(getMaxQuantity(service), room);
}

function explainLimit(service, allowed) {
  if (allowed < getMaxQuantity(service)) {
    return "The group limit of " + MAX_TOTAL_UNITS + " travellers per plan allows at most " +
      Math.max(allowed, 0) + " of " + service.name + ".";
  }
  return "The maximum for " + service.name + " is " + allowed + " travellers.";
}

// Add an item, or increase the quantity of an item already in the plan.
function addToPlan(id, rawQuantity) {
  const service = findServiceById(id);
  if (!service) {
    return { ok: false, message: "That tour does not exist." };
  }
  const quantity = parseQuantity(rawQuantity);
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, message: "Enter a whole number of travellers, 1 or more." };
  }

  const index = findPlanIndex(plan, id);
  const current = index === -1 ? 0 : plan[index].quantity;
  const wanted = current + quantity;
  const allowed = getAllowedQuantity(service, plan);

  if (wanted > allowed) {
    return {
      ok: false,
      message: "Cannot add " + quantity + " travellers. " + explainLimit(service, allowed) +
        (current > 0 ? " You already have " + current + "." : "")
    };
  }

  if (index === -1) {
    plan.push({ id: service.id, name: service.name, price: service.price, quantity: wanted });
    return { ok: true, message: "Added " + quantity + " traveller(s) to " + service.name + " to your trip plan." };
  }
  plan[index].quantity = wanted;
  return { ok: true, message: "Updated " + service.name + " to " + wanted + " travellers." };
}

// Set an exact quantity for an item already in the plan.
function setPlanQuantity(id, rawQuantity) {
  const index = findPlanIndex(plan, id);
  if (index === -1) {
    return { ok: false, message: "That item is not in your plan." };
  }
  const service = findServiceById(id);
  const quantity = parseQuantity(rawQuantity);
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, message: "Enter a whole number of travellers, 1 or more, or use Remove." };
  }
  const allowed = getAllowedQuantity(service, plan);
  if (quantity > allowed) {
    return { ok: false, message: "Number of travellers not changed. " + explainLimit(service, allowed) };
  }
  plan[index].quantity = quantity;
  return { ok: true, message: "Travellers on " + service.name + " changed to " + quantity + "." };
}

function removeFromPlan(id) {
  const index = findPlanIndex(plan, id);
  if (index === -1) {
    return { ok: false, message: "That item is not in your plan." };
  }
  const removed = plan.splice(index, 1)[0];
  return { ok: true, message: "Removed " + removed.name + " from your plan." };
}

/* ------------------------ Quotation logic ------------------------- */

// Quotation order: subtotal -> discount -> service charge -> final total.
// Throws when the plan contains an invalid price or quantity.
function calculateQuote(planList) {
  if (!Array.isArray(planList)) {
    throw new TypeError("The plan must be an array.");
  }
  let subtotal = 0;
  for (let i = 0; i < planList.length; i++) {
    const price = Number(planList[i].price);
    const quantity = Number(planList[i].quantity);
    if (!Number.isFinite(price) || price < 0) {
      throw new Error("Invalid price for " + planList[i].name + ".");
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Invalid traveller count for " + planList[i].name + ".");
    }
    subtotal += price * quantity;
  }

  const distinctCount = planList.length;
  let discount = 0;
  if (distinctCount >= DISCOUNT_MIN_ITEMS) {
    discount = roundMoney(subtotal * DISCOUNT_RATE);
  }
  let serviceCharge = 0;
  if (distinctCount > 0) {
    serviceCharge = SERVICE_CHARGE;
  }
  subtotal = roundMoney(subtotal);
  const total = roundMoney(subtotal - discount + serviceCharge);

  return {
    distinctCount: distinctCount,
    subtotal: subtotal,
    discount: discount,
    serviceCharge: serviceCharge,
    total: total
  };
}

/* -------------------------- Budget logic -------------------------- */

// Blank, negative and non-numeric budgets are invalid; 0 is valid.
function parseBudget(rawText) {
  const text = String(rawText).trim();
  // A blank string is falsy, but the string "0" is truthy, so "0" gets through.
  if (!text) {
    return { valid: false, message: "Enter your budget as a number (0 is allowed)." };
  }
  const value = Number(text);
  if (!Number.isFinite(value)) {
    return { valid: false, message: "The budget must be a number, for example 50000." };
  }
  if (value < 0) {
    return { valid: false, message: "The budget cannot be negative." };
  }
  return { valid: true, value: value };
}

function evaluateBudget(total, budget) {
  const roundedTotal = roundMoney(total);
  const roundedBudget = roundMoney(budget);
  if (roundedTotal < roundedBudget) {
    return { status: "within", amount: roundMoney(roundedBudget - roundedTotal) };
  } else if (roundedTotal === roundedBudget) {
    return { status: "exact", amount: 0 };
  }
  return { status: "over", amount: roundMoney(roundedTotal - roundedBudget) };
}

/* ------------------------------ DOM ------------------------------- */

if (typeof document !== "undefined") {
  const searchInput = document.getElementById("search-input");
  const categoryFilter = document.getElementById("category-filter");
  const resetButton = document.getElementById("reset-filters");
  const resultCount = document.getElementById("result-count");
  const noResults = document.getElementById("no-results");
  const catalogueBody = document.querySelector("#catalogue-table tbody");
  const catalogueTable = document.getElementById("catalogue-table");
  const planBody = document.querySelector("#plan-table tbody");
  const planWrap = document.getElementById("plan-wrap");
  const planEmpty = document.getElementById("plan-empty");
  const clearButton = document.getElementById("clear-plan");
  const statusMessage = document.getElementById("status-message");
  const budgetForm = document.getElementById("budget-form");
  const budgetInput = document.getElementById("budget-input");
  const budgetResult = document.getElementById("budget-result");
  const rulesNote = document.getElementById("rules-note");

  let currentQuote = calculateQuote(plan);

  function showMessage(text, isError) {
    statusMessage.textContent = text;
    statusMessage.classList.toggle("error", isError);
    statusMessage.classList.toggle("success", !isError);
    // Direct style change in addition to the CSS classes.
    statusMessage.style.color = isError ? "#a4262c" : "#17653a";
  }

  function makeCell(text, className) {
    const cell = document.createElement("td");
    cell.textContent = text;
    if (className) {
      cell.className = className;
    }
    return cell;
  }

  function fillCategoryOptions() {
    const seen = [];
    for (let i = 0; i < services.length; i++) {
      if (!seen.includes(services[i].category)) {
        seen.push(services[i].category);
      }
    }
    seen.forEach(function (category) {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      categoryFilter.appendChild(option);
    });
  }

  function renderCatalogue() {
    const matches = filterServices(services, searchInput.value, categoryFilter.value);
    catalogueBody.textContent = "";

    matches.forEach(function (service) {
      const row = document.createElement("tr");
      row.dataset.id = service.id;

      const nameCell = document.createElement("td");
      const nameText = document.createElement("span");
      nameText.className = "tour-name";
      nameText.textContent = service.name;
      nameCell.appendChild(nameText);
      const desc = document.createElement("span");
      desc.className = "desc";
      desc.textContent = service.description;
      nameCell.appendChild(desc);
      row.appendChild(nameCell);

      const categoryCell = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "badge badge-" + service.category.toLowerCase().replace(/\s+/g, "-");
      badge.textContent = service.category;
      categoryCell.appendChild(badge);
      row.appendChild(categoryCell);
      row.appendChild(makeCell(roundMoney(service.price).toFixed(2), "num"));
      row.appendChild(makeCell(String(getMaxQuantity(service)), "num"));

      const qtyCell = document.createElement("td");
      const qtyInput = document.createElement("input");
      qtyInput.type = "number";
      qtyInput.min = "1";
      qtyInput.step = "1";
      qtyInput.value = "1";
      qtyInput.id = "qty-" + service.id;
      qtyInput.setAttribute("aria-label", "Travellers for " + service.name);
      qtyCell.appendChild(qtyInput);
      row.appendChild(qtyCell);

      const actionCell = document.createElement("td");
      const addButton = document.createElement("button");
      addButton.type = "button";
      addButton.className = "add-btn";
      addButton.textContent = "Add to plan";
      addButton.dataset.id = service.id;
      actionCell.appendChild(addButton);
      row.appendChild(actionCell);

      catalogueBody.appendChild(row);
    });

    const empty = matches.length === 0;
    noResults.classList.toggle("hidden", !empty);
    catalogueTable.classList.toggle("hidden", empty);
    resultCount.textContent = "Showing " + matches.length + " of " + services.length + " services.";
  }

  function renderPlan() {
    planBody.textContent = "";
    plan.forEach(function (item) {
      const row = document.createElement("tr");
      row.dataset.id = item.id;
      row.appendChild(makeCell(item.name));
      row.appendChild(makeCell(item.price.toFixed(2), "num"));

      const qtyCell = document.createElement("td");
      const qtyInput = document.createElement("input");
      qtyInput.type = "number";
      qtyInput.min = "1";
      qtyInput.step = "1";
      qtyInput.value = String(item.quantity);
      qtyInput.className = "plan-qty";
      qtyInput.dataset.id = item.id;
      qtyInput.setAttribute("aria-label", "Travellers for " + item.name);
      qtyCell.appendChild(qtyInput);
      row.appendChild(qtyCell);

      row.appendChild(makeCell((item.price * item.quantity).toFixed(2), "num"));

      const actionCell = document.createElement("td");
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "secondary remove-btn";
      removeButton.textContent = "Remove";
      removeButton.dataset.id = item.id;
      actionCell.appendChild(removeButton);
      row.appendChild(actionCell);

      planBody.appendChild(row);
    });

    const isEmpty = plan.length === 0;
    planEmpty.classList.toggle("hidden", !isEmpty);
    planWrap.classList.toggle("hidden", isEmpty);
  }

  function renderQuote() {
    try {
      currentQuote = calculateQuote(plan);
    } catch (error) {
      console.log("Quotation error: " + error.message);
      showMessage("Could not calculate the quotation: " + error.message, true);
      return;
    }
    document.getElementById("quote-distinct").textContent = String(currentQuote.distinctCount);
    document.getElementById("quote-subtotal").textContent = formatMoney(currentQuote.subtotal);
    document.getElementById("quote-discount").textContent = formatMoney(currentQuote.discount);
    document.getElementById("quote-service").textContent = formatMoney(currentQuote.serviceCharge);
    document.getElementById("quote-total").textContent = formatMoney(currentQuote.total);
    document.getElementById("discount-label").textContent =
      "Group discount (" + (DISCOUNT_RATE * 100) + "% with " + DISCOUNT_MIN_ITEMS + "+ distinct tours)";
    console.log("Quote: " + JSON.stringify(currentQuote));
  }

  function renderBudgetResult() {
    const parsed = parseBudget(budgetInput.value);
    budgetResult.classList.remove("hidden", "budget-within", "budget-exact", "budget-over", "budget-invalid");

    if (!parsed.valid) {
      budgetResult.textContent = parsed.message;
      budgetResult.classList.add("budget-invalid");
      return;
    }
    const result = evaluateBudget(currentQuote.total, parsed.value);
    if (result.status === "within") {
      budgetResult.textContent = "Within budget. You have " + formatMoney(result.amount) + " remaining.";
      budgetResult.classList.add("budget-within");
    } else if (result.status === "exact") {
      budgetResult.textContent = "Exactly on budget. Nothing remaining.";
      budgetResult.classList.add("budget-exact");
    } else {
      budgetResult.textContent = "Over budget by " + formatMoney(result.amount) + ".";
      budgetResult.classList.add("budget-over");
    }
  }

  // Redraw everything that depends on the plan.
  function refreshPlanViews() {
    renderPlan();
    renderQuote();
    if (budgetChecked) {
      renderBudgetResult();
    }
  }

  function handleResult(result) {
    showMessage(result.message, !result.ok);
    console.log((result.ok ? "OK: " : "Rejected: ") + result.message);
    refreshPlanViews();
  }

  /* ----------------------------- Events ----------------------------- */

  // input: search while typing; change: category dropdown
  searchInput.addEventListener("input", renderCatalogue);
  categoryFilter.addEventListener("change", renderCatalogue);

  resetButton.addEventListener("click", function () {
    searchInput.value = "";
    categoryFilter.value = "all";
    renderCatalogue();
    showMessage("Showing the full list of services.", false);
  });

  // click: Add buttons (event delegation on the catalogue body)
  catalogueBody.addEventListener("click", function (event) {
    const button = event.target.closest("button.add-btn");
    if (!button) {
      return;
    }
    const quantityInput = document.getElementById("qty-" + button.dataset.id);
    handleResult(addToPlan(button.dataset.id, quantityInput.value));
  });

  // click: Remove buttons; change: quantity edits in the plan
  planBody.addEventListener("click", function (event) {
    const button = event.target.closest("button.remove-btn");
    if (button) {
      handleResult(removeFromPlan(button.dataset.id));
    }
  });

  planBody.addEventListener("change", function (event) {
    if (event.target.classList.contains("plan-qty")) {
      handleResult(setPlanQuantity(event.target.dataset.id, event.target.value));
    }
  });

  clearButton.addEventListener("click", function () {
    if (plan.length === 0) {
      showMessage("Your plan is already empty.", false);
      return;
    }
    if (confirm("Clear the whole plan? This cannot be undone.")) {
      plan = [];
      showMessage("Your plan has been cleared.", false);
      refreshPlanViews();
    } else {
      showMessage("Clear cancelled. Your plan is unchanged.", false);
    }
  });

  // submit: budget form (no page reload)
  budgetForm.addEventListener("submit", function (event) {
    event.preventDefault();
    budgetChecked = true;
    renderBudgetResult();
  });

  /* ------------------------------ Start ------------------------------ */
  rulesNote.textContent =
    "Rules: " + (DISCOUNT_RATE * 100) + "% discount with at least " + DISCOUNT_MIN_ITEMS +
    " distinct tours; service charge " + formatMoney(SERVICE_CHARGE) +
    " per plan; travellers per tour: smaller of seats left and " + QUANTITY_RULE_LIMIT +
    "; group limit of " + MAX_TOTAL_UNITS + " travellers per plan.";
  fillCategoryOptions();
  renderCatalogue();
  refreshPlanViews();
}
