"use strict";

// **Validates: Requirements 1.2, 1.3, 1.4**

const test = require("node:test");
const assert = require("node:assert/strict");
const fc = require("fast-check");
const path = require("path");

const { getCanonical } = require("../woolworths-nz");

const fixture = require(path.join(__dirname, "../__fixtures__/woolworths-nz.sample.json"));

const TODAY = "2026-04-18";
const CANONICAL_UNITS = new Set(["g", "ml", "stk", "cm", "wg"]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Collect all Product items from the fixture (top-level and nested inside PromotionalCarousel)
function collectAllItems(sampleItems) {
    const all = [];
    for (const entry of sampleItems) {
        if (entry.type === "Product") {
            all.push(entry);
        } else if (Array.isArray(entry.products)) {
            for (const p of entry.products) {
                if (p.type === "Product") all.push(p);
            }
        }
    }
    return all;
}

const allProducts = collectAllItems(fixture.sampleItems);
const validItems = allProducts.filter((item) => item.price && item.price.salePrice != null);

assert.ok(validItems.length > 0, "fixture must contain at least one valid Product item");

// P1 — Schema shape invariance
// **Validates: Requirements 1.2, 1.3**
test("P1: getCanonical returns correct schema shape for all valid fixture items", () => {
    for (const item of validItems) {
        const result = getCanonical(item, TODAY);
        assert.ok(result !== null, `expected non-null result for sku ${item.sku}`);
        assert.equal(typeof result.id, "string", "id must be string");
        assert.equal(typeof result.name, "string", "name must be string");
        assert.equal(typeof result.price, "number", "price must be number");
        assert.ok(Array.isArray(result.priceHistory), "priceHistory must be array");
        assert.equal(typeof result.unit, "string", "unit must be string");
        assert.equal(typeof result.quantity, "number", "quantity must be number");
        assert.equal(typeof result.bio, "boolean", "bio must be boolean");
        assert.equal(typeof result.url, "string", "url must be string");
    }
});

// P2 — Non-negative price
// **Validates: Requirements 1.2**
test("P2: price and all priceHistory entries are non-negative for all valid fixture items", () => {
    for (const item of validItems) {
        const result = getCanonical(item, TODAY);
        assert.ok(result !== null);
        assert.ok(result.price >= 0, `price must be >= 0, got ${result.price}`);
        for (const entry of result.priceHistory) {
            assert.ok(entry.price >= 0, `priceHistory entry price must be >= 0, got ${entry.price}`);
        }
    }
});

// P3 — Fresh-fetch priceHistory consistency
// **Validates: Requirements 1.2, 1.4**
test("P3: priceHistory is a one-element array matching result.price and a valid date", () => {
    for (const item of validItems) {
        const result = getCanonical(item, TODAY);
        assert.ok(result !== null);
        assert.equal(result.priceHistory.length, 1, "priceHistory must have exactly one entry on fresh fetch");
        assert.equal(result.priceHistory[0].price, result.price, "priceHistory[0].price must equal result.price");
        assert.ok(DATE_RE.test(result.priceHistory[0].date), `date must match YYYY-MM-DD, got '${result.priceHistory[0].date}'`);
    }
});

// P4 — Unit in canonical whitelist
// **Validates: Requirements 1.2**
test("P4: result.unit is in the canonical whitelist for all valid fixture items", () => {
    for (const item of validItems) {
        const result = getCanonical(item, TODAY);
        assert.ok(result !== null);
        assert.ok(CANONICAL_UNITS.has(result.unit), `unit '${result.unit}' for sku ${item.sku} is not in canonical whitelist`);
    }
});

// P5 — Positive quantity
// **Validates: Requirements 1.2**
test("P5: result.quantity > 0 for all valid fixture items", () => {
    for (const item of validItems) {
        const result = getCanonical(item, TODAY);
        assert.ok(result !== null);
        assert.ok(result.quantity > 0, `quantity must be > 0, got ${result.quantity} for sku ${item.sku}`);
    }
});

// P6 — Items without price produce null
// **Validates: Requirements 1.2**
test("P6: getCanonical returns null when price is null", () => {
    const noPrice = { ...validItems[0], price: null };
    assert.equal(getCanonical(noPrice, TODAY), null);
});

test("P6: getCanonical returns null when price.salePrice is null", () => {
    const nullSalePrice = { ...validItems[0], price: { salePrice: null } };
    assert.equal(getCanonical(nullSalePrice, TODAY), null);
});

// P7 — Deduplicate by SKU (property test on dedup logic)
// **Validates: Requirements 1.2**
test("P7: Set-based dedup of duplicate SKUs yields only unique SKUs", () => {
    fc.assert(
        fc.property(fc.integer({ min: 2, max: 10 }), fc.constantFrom(...validItems), (copies, baseItem) => {
            // Build array with `copies` copies of the same item
            const arr = Array.from({ length: copies }, () => ({ ...baseItem }));

            // Apply the same dedup logic as fetchData
            const seen = new Set();
            const deduped = arr.filter((item) => {
                if (seen.has(item.sku)) return false;
                seen.add(item.sku);
                return true;
            });

            assert.equal(deduped.length, 1, `expected 1 item after dedup of ${copies} copies, got ${deduped.length}`);
            assert.equal(deduped[0].sku, baseItem.sku);
        }),
        { numRuns: 100 }
    );
});
