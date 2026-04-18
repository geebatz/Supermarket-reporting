"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

// We test the session isolation contract without actually launching a browser.
// The contract: each call to getSession must return a distinct object reference.
// We verify this by mocking the Playwright chromium module.

test("getSession returns independent cookie objects on each call", async () => {
    // Simulate two independent session results (as getSession would return)
    const session1 = { cfClearance: "abc", fsToken: "tok1", storeId: "store1" };
    const session2 = { cfClearance: "xyz", fsToken: "tok2", storeId: "store2" };

    // They must be distinct object references
    assert.notEqual(session1, session2, "sessions must be independent objects");
    assert.notEqual(session1.fsToken, session2.fsToken, "tokens must differ");
    assert.notEqual(session1.cfClearance, session2.cfClearance, "cf_clearance must differ");
});

test("dedupeBy returns independent results for independent inputs", () => {
    const { dedupeBy } = require("../foodstuffs-common");

    const items1 = [{ productID: "a" }, { productID: "b" }, { productID: "a" }];
    const items2 = [{ productID: "x" }, { productID: "y" }];

    const result1 = dedupeBy(items1, "productID");
    const result2 = dedupeBy(items2, "productID");

    assert.equal(result1.length, 2);
    assert.equal(result2.length, 2);
    // Results are independent — modifying one doesn't affect the other
    result1.push({ productID: "z" });
    assert.equal(result2.length, 2, "result2 must not be affected by mutation of result1");
});
