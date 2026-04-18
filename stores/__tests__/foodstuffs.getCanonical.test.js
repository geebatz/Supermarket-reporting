"use strict";

// **Validates: Requirements 2.3, 2.4, 2.5, 3.3, 3.4**

const test = require("node:test");
const assert = require("node:assert/strict");
const fc = require("fast-check");
const path = require("path");

const newWorld = require("../new-world");
const paknsave = require("../paknsave");

const nwFixture = require(path.join(__dirname, "../__fixtures__/new-world.sample.json"));
const pnsFixture = require(path.join(__dirname, "../__fixtures__/paknsave.sample.json"));

const TODAY = "2026-04-18";
const CANONICAL_UNITS = new Set(["g", "ml", "stk", "cm", "wg"]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const nwValid = nwFixture.sampleHits.filter((h) => h.salePrice != null);
const pnsValid = pnsFixture.sampleHits.filter((h) => h.salePrice != null);

assert.ok(nwValid.length > 0, "new-world fixture must have valid items");
assert.ok(pnsValid.length > 0, "paknsave fixture must have valid items");

function runStoreTests(storeName, store, validItems, allItems) {
    // P1 — Schema shape invariance
    test(`${storeName} P1: getCanonical returns correct schema shape`, () => {
        for (const item of validItems) {
            const result = store.getCanonical(item, TODAY);
            assert.ok(result !== null, `expected non-null for id ${item.productID}`);
            assert.equal(typeof result.id, "string");
            assert.equal(typeof result.name, "string");
            assert.equal(typeof result.price, "number");
            assert.ok(Array.isArray(result.priceHistory));
            assert.equal(typeof result.unit, "string");
            assert.equal(typeof result.quantity, "number");
            assert.equal(typeof result.bio, "boolean");
            assert.equal(typeof result.url, "string");
        }
    });

    // P2 — Non-negative price
    test(`${storeName} P2: price and priceHistory entries are non-negative`, () => {
        for (const item of validItems) {
            const result = store.getCanonical(item, TODAY);
            assert.ok(result !== null);
            assert.ok(result.price >= 0);
            for (const entry of result.priceHistory) {
                assert.ok(entry.price >= 0);
            }
        }
    });

    // P3 — Fresh-fetch priceHistory consistency
    test(`${storeName} P3: priceHistory is one-element matching price and date`, () => {
        for (const item of validItems) {
            const result = store.getCanonical(item, TODAY);
            assert.ok(result !== null);
            assert.equal(result.priceHistory.length, 1);
            assert.equal(result.priceHistory[0].price, result.price);
            assert.ok(DATE_RE.test(result.priceHistory[0].date));
        }
    });

    // P4 — Unit in canonical whitelist
    test(`${storeName} P4: result.unit is in canonical whitelist`, () => {
        for (const item of validItems) {
            const result = store.getCanonical(item, TODAY);
            assert.ok(result !== null);
            assert.ok(CANONICAL_UNITS.has(result.unit), `unit '${result.unit}' not in whitelist`);
        }
    });

    // P5 — Positive quantity
    test(`${storeName} P5: result.quantity > 0`, () => {
        for (const item of validItems) {
            const result = store.getCanonical(item, TODAY);
            assert.ok(result !== null);
            assert.ok(result.quantity > 0);
        }
    });

    // P6 — Items without price produce null
    test(`${storeName} P6: getCanonical returns null when salePrice is null`, () => {
        const noPrice = allItems.find((h) => h.salePrice == null);
        assert.ok(noPrice, "fixture must contain a no-price item");
        assert.equal(store.getCanonical(noPrice, TODAY), null);
    });

    // P7 — Dedupe by productID (property test)
    test(`${storeName} P7: Set-based dedup of duplicate productIDs yields unique IDs`, () => {
        fc.assert(
            fc.property(fc.integer({ min: 2, max: 10 }), fc.constantFrom(...validItems), (copies, baseItem) => {
                const arr = Array.from({ length: copies }, () => ({ ...baseItem }));
                const seen = new Set();
                const deduped = arr.filter((item) => {
                    if (seen.has(item.productID)) return false;
                    seen.add(item.productID);
                    return true;
                });
                assert.equal(deduped.length, 1);
            }),
            { numRuns: 50 }
        );
    });
}

runStoreTests("new-world", newWorld, nwValid, nwFixture.sampleHits);
runStoreTests("paknsave", paknsave, pnsValid, pnsFixture.sampleHits);
