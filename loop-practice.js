"use strict";

// Console-only practice for the do...while loop. Run it with:  node loop-practice.js
// (or paste it into the browser console).

// A do...while loop always runs its body once BEFORE it checks the condition.
// That is fine for a non-empty array, but for an empty array the first pass
// would read items[0], which is undefined. So the function guards against it.
function sumPricesDoWhile(items) {
  if (!Array.isArray(items) || items.length === 0) {
    console.log("Guard: the array is empty, so there is nothing to process.");
    return 0;
  }
  let index = 0;
  let total = 0;
  do {
    console.log("Processing " + items[index].name + " (PKR " + items[index].price + ")");
    total += items[index].price;
    index++;
  } while (index < items.length);
  return total;
}

const samplePlan = [
  { name: "Swat Valley Weekend Trip", price: 15000 },
  { name: "Hunza Valley 4-Day Tour", price: 25000 },
  { name: "Murree Day Trip", price: 8000 }
];

console.log("Total of sample plan: " + sumPricesDoWhile(samplePlan)); // 48000
console.log("Total of empty plan: " + sumPricesDoWhile([]));           // 0, guard message shown
