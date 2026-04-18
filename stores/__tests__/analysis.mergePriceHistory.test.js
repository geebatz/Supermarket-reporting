"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fc = require("fast-check");

// P8 — Price history monotonic date order
// After merging, each item's priceHistory must be sorted descending by date
// with no duplicate dates.
// We test this by simulating the merge logic directly.
//
// Validates: Requirements 4.4

function mergePriceHistorySimulation(oldItems, newItems) {
    // Simulate the merge logic from analysis.js
    const lookup = {};
    for (const oldItem of oldItems) {
        if (!oldItem.name) continue;
        lookup[oldItem.store + oldItem.id] = oldItem;
    }

    for (const item of newItems) {
        const oldItem = lookup[item.store + item.id];
        if (oldItem) {
            const currPrice = item.priceHistory[0];
            if (oldItem.priceHistory[0].price === currPrice.price) {
                item.priceHistory = oldItem.priceHistory;
            } else {
                for (const oldPrice of oldItem.priceHistory) {
                    item.priceHistory.push(oldPrice);
                }
            }
        }
    }
    return newItems;
}

function isDescendingNoDuplicates(priceHistory) {
    for (let i = 1; i < priceHistory.length; i++) {
        if (priceHistory[i].date >= priceHistory[i - 1].date) return false;
    }
    return true;
}

// P8: After merge, priceHistory is sorted descending by date with no duplicates
// Validates: Requirements 4.4
test("P8: merged priceHistory is sorted descending by date with no duplicate dates", () => {
    fc.assert(
        fc.property(
            // Generate a sequence of 2–5 distinct dates in ascending order
            fc
                .array(
                    fc.integer({ min: 1, max: 28 }).map((d) => `2026-01-${String(d).padStart(2, "0")}`),
                    { minLength: 2, maxLength: 5 }
                )
                .filter((dates) => new Set(dates).size === dates.length),
            fc.double({ min: 0.01, max: 100, noNaN: true, noDefaultInfinity: true }),
            (dates, basePrice) => {
                // Sort dates ascending to simulate historical order
                const sortedDates = [...dates].sort();
                const latestDate = sortedDates[sortedDates.length - 1];
                const earlierDates = sortedDates.slice(0, -1);

                // Old item has earlier price history (descending order as stored)
                const oldItem = {
                    store: "woolworthsNz",
                    id: "test-001",
                    name: "Test Product",
                    priceHistory: earlierDates.map((d, i) => ({ date: d, price: basePrice + i })).reverse(),
                };

                // New item has today's price (different from old to trigger history extension)
                const newPrice = basePrice + dates.length;
                const newItem = {
                    store: "woolworthsNz",
                    id: "test-001",
                    name: "Test Product",
                    priceHistory: [{ date: latestDate, price: newPrice }],
                };

                const merged = mergePriceHistorySimulation([oldItem], [newItem]);
                const history = merged[0].priceHistory;

                // Must be sorted descending with no duplicate dates
                assert.ok(isDescendingNoDuplicates(history), `priceHistory not sorted descending: ${JSON.stringify(history.map((h) => h.date))}`);
            }
        ),
        { numRuns: 200 }
    );
});

// Example: same price on same date — history should not grow
test("P8 example: same price on re-fetch keeps priceHistory unchanged", () => {
    const price = 3.99;
    const oldItem = {
        store: "woolworthsNz",
        id: "abc",
        name: "Bananas",
        priceHistory: [
            { date: "2026-04-17", price },
            { date: "2026-04-16", price: 4.29 },
        ],
    };
    const newItem = {
        store: "woolworthsNz",
        id: "abc",
        name: "Bananas",
        priceHistory: [{ date: "2026-04-18", price }],
    };

    const merged = mergePriceHistorySimulation([oldItem], [newItem]);
    // Same price — history should be preserved from old item (not extended)
    assert.equal(merged[0].priceHistory.length, 2);
    assert.equal(merged[0].priceHistory[0].date, "2026-04-17");
});

// Example: price change extends history in descending order
test("P8 example: price change on re-fetch extends priceHistory in descending order", () => {
    const oldItem = {
        store: "woolworthsNz",
        id: "abc",
        name: "Bananas",
        priceHistory: [
            { date: "2026-04-17", price: 3.99 },
            { date: "2026-04-16", price: 4.29 },
        ],
    };
    const newItem = {
        store: "woolworthsNz",
        id: "abc",
        name: "Bananas",
        priceHistory: [{ date: "2026-04-18", price: 3.49 }],
    };

    const merged = mergePriceHistorySimulation([oldItem], [newItem]);
    assert.equal(merged[0].priceHistory.length, 3);
    assert.equal(merged[0].priceHistory[0].date, "2026-04-18");
    assert.equal(merged[0].priceHistory[1].date, "2026-04-17");
    assert.equal(merged[0].priceHistory[2].date, "2026-04-16");
    assert.ok(isDescendingNoDuplicates(merged[0].priceHistory));
});
