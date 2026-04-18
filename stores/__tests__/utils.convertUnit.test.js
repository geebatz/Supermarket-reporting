"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fc = require("fast-check");

const { convertUnit, globalUnits } = require("../utils");

const CANONICAL_UNITS = new Set(["g", "ml", "stk", "cm", "wg"]);
const KNOWN_UNITS = Object.keys(globalUnits);

// Property P4: for every raw item with a known unit, result.unit is in the canonical whitelist.
// Validates: Requirements 6.1, 6.2
test("P4: convertUnit yields a canonical unit for every known globalUnits key", () => {
    fc.assert(
        fc.property(
            fc.constantFrom(...KNOWN_UNITS),
            fc.double({ min: Number.EPSILON, max: 1e6, noNaN: true, noDefaultInfinity: true }),
            (unit, quantity) => {
                const item = { name: "probe", quantity, unit };
                const result = convertUnit(item, {}, "test-store");
                assert.ok(CANONICAL_UNITS.has(result.unit), `expected canonical unit for input '${unit}', got '${result.unit}'`);
            }
        ),
        { numRuns: 200 }
    );
});

// Property: factor application preserves numeric scaling.
// Validates: Requirements 6.1, 6.2
test("factor application: 2 kg -> 2000 g", () => {
    const result = convertUnit({ name: "x", quantity: 2, unit: "kg" }, {}, "test");
    assert.equal(result.unit, "g");
    assert.equal(result.quantity, 2000);
});

test("factor application: 1.5 l -> 1500 ml", () => {
    const result = convertUnit({ name: "x", quantity: 1.5, unit: "l" }, {}, "test");
    assert.equal(result.unit, "ml");
    assert.equal(result.quantity, 1500);
});

test("NZ pack word: 3 pk -> 3 stk", () => {
    const result = convertUnit({ name: "x", quantity: 3, unit: "pk" }, {}, "test");
    assert.equal(result.unit, "stk");
    assert.equal(result.quantity, 3);
});

test("NZ pack word: 1 bunch -> 1 stk", () => {
    const result = convertUnit({ name: "x", quantity: 1, unit: "bunch" }, {}, "test");
    assert.equal(result.unit, "stk");
    assert.equal(result.quantity, 1);
});

test("identity: 100 cm -> 100 cm", () => {
    const result = convertUnit({ name: "x", quantity: 100, unit: "cm" }, {}, "test");
    assert.equal(result.unit, "cm");
    assert.equal(result.quantity, 100);
});

// P5: Unknown unit with fallback uses fallback quantity/unit without throwing.
// Validates: Requirements 6.3
test("unknown unit with fallback applies fallback values and does not throw", () => {
    const item = { name: "mystery", quantity: 1, unit: "zzzz" };
    const fallback = { quantity: 5, unit: "stk" };
    let result;
    assert.doesNotThrow(() => {
        result = convertUnit(item, {}, "test-store", fallback);
    });
    assert.equal(result.quantity, 5);
    assert.equal(result.unit, "stk");
});

// P5: Unknown unit without fallback logs and returns item with original unit.
// Validates: Requirements 6.4
test("unknown unit without fallback logs to console.error and leaves unit unchanged", () => {
    const originalError = console.error;
    let calls = 0;
    console.error = () => {
        calls += 1;
    };
    try {
        const item = { name: "mystery", quantity: 1, unit: "zzzz" };
        let result;
        assert.doesNotThrow(() => {
            result = convertUnit(item, {}, "test-store");
        });
        assert.equal(result.unit, "zzzz");
        assert.equal(calls, 1);
    } finally {
        console.error = originalError;
    }
});

// String quantity with comma decimal parses and scales correctly.
// Validates: Requirements 6.1, 6.2
test("string quantity '2,5' kg parses as 2.5 and scales to 2500 g", () => {
    const result = convertUnit({ name: "x", quantity: "2,5", unit: "kg" }, {}, "test");
    assert.equal(result.unit, "g");
    assert.equal(result.quantity, 2500);
});
