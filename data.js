"use strict";

// Shared catalogue data for the Travel Agency planner.
// Every record: unique id, name, category, price per traveller (PKR), capacity (seats left), description.
const services = [
  { id: "S01", name: "Swat Valley Weekend Trip", category: "Northern Areas", price: 15000, capacity: 6,
    description: "Two nights in Swat with a Malam Jabba and Kalam sightseeing day." },
  { id: "S02", name: "Murree Day Trip", category: "Day Trips", price: 8000, capacity: 12,
    description: "Return transport, lunch and a guided stop at Patriata." },
  { id: "S03", name: "Lahore Heritage Walk", category: "Day Trips", price: 5000, capacity: 20,
    description: "Guided walk through the Walled City, Badshahi Mosque and Lahore Fort." },
  { id: "S04", name: "Hunza Valley 4-Day Tour", category: "Northern Areas", price: 25000, capacity: 5,
    description: "Karimabad, Attabad Lake and Passu with hotel stays and breakfast." },
  { id: "S05", name: "Dubai 5-Day Package", category: "International", price: 90000, capacity: 3,
    description: "Flights, hotel, city tour and desert safari." },
  { id: "S06", name: "Baku Budget Tour", category: "International", price: 40000, capacity: 8,
    description: "Four nights in Baku with a city tour and airport transfers." },
  { id: "S07", name: "Neelum Valley 3-Day Tour", category: "Northern Areas", price: 18000, capacity: 10,
    description: "Sharda and Arang Kel with transport and guesthouse stays." },
  { id: "S08", name: "Islamabad and Taxila Day Trip", category: "Day Trips", price: 6000, capacity: 12,
    description: "Faisal Mosque, Daman-e-Koh and the Taxila Museum with a guide." },
  { id: "S09", name: "Katas Raj and Khewra Salt Mine Trip", category: "Day Trips", price: 9000, capacity: 15,
    description: "Full-day trip with entry tickets and lunch included." }
];
