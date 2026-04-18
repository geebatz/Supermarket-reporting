#!/usr/bin/env node
/*
 * One-shot fixture capture for NZ retailers.
 *
 * Hits each retailer's public product-listing endpoint ONCE for a single
 * category, trims the response to a manageable slice, and saves it under
 * stores/__fixtures__/. Safe to rerun — each run overwrites the previous
 * fixture.
 *
 * Usage:
 *   node scripts/capture-fixtures.js              # capture all three
 *   node scripts/capture-fixtures.js woolworths   # capture one
 *   node scripts/capture-fixtures.js newworld
 *   node scripts/capture-fixtures.js paknsave
 */

"use strict";

const axios = require("axios");
const fs = require("fs");
const path = require("path");

const FIXTURE_DIR = path.join(__dirname, "..", "stores", "__fixtures__");
const MAX_ITEMS = 20; // Trim fixtures to a reasonable size.

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

function ensureDir() {
    if (!fs.existsSync(FIXTURE_DIR)) fs.mkdirSync(FIXTURE_DIR, { recursive: true });
}

function save(name, data) {
    const file = path.join(FIXTURE_DIR, `${name}.sample.json`);
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
    console.log(`  saved ${path.relative(process.cwd(), file)}`);
}

async function captureWoolworths() {
    console.log("Woolworths NZ — fruit-veg, page 1");
    const url = "https://www.woolworths.co.nz/api/v1/products" + "?target=browse&dasFilter=Department;;fruit-veg;false&page=1&size=24";
    const headers = {
        "User-Agent": UA,
        "x-requested-with": "OnlineShopping.WebApp",
        Accept: "application/json, text/plain, */*",
        Referer: "https://www.woolworths.co.nz/shop/browse/fruit-veg",
    };
    const { data, status } = await axios.get(url, { headers, timeout: 20000, validateStatus: () => true });
    console.log(`  HTTP ${status}`);
    if (status !== 200) {
        save("woolworths-nz.error", { status, body: data });
        return;
    }
    const items = data?.products?.items ?? data?.products ?? [];
    const slice = Array.isArray(items) ? items.slice(0, MAX_ITEMS) : items;
    save("woolworths-nz", {
        endpoint: url,
        capturedAt: new Date().toISOString(),
        topLevelKeys: Object.keys(data || {}),
        itemCount: Array.isArray(items) ? items.length : null,
        sampleItems: slice,
    });
}

async function captureFoodstuffs(name, baseUrl, categoryCode) {
    console.log(`${name} — establishing session`);
    const jar = [];
    const headers = {
        "User-Agent": UA,
        Accept: "application/json, text/plain, */*",
        Referer: baseUrl,
    };

    // 1. Store list
    const storeListUrl = `${baseUrl}/CommonApi/Store/GetStoreList`;
    const storeList = await axios.get(storeListUrl, { headers, timeout: 20000, validateStatus: () => true });
    console.log(`  GetStoreList HTTP ${storeList.status}`);
    if (storeList.status !== 200) {
        save(`${name}.error`, { step: "GetStoreList", status: storeList.status, body: storeList.data });
        return;
    }
    // Save a trimmed copy of the store list too — it's useful context.
    const stores = storeList.data?.stores ?? storeList.data ?? [];
    const trimmedStoreList = Array.isArray(stores) ? stores.slice(0, 5) : stores;
    save(`${name}.storelist`, {
        endpoint: storeListUrl,
        capturedAt: new Date().toISOString(),
        topLevelKeys: Object.keys(storeList.data || {}),
        sampleStores: trimmedStoreList,
    });
    if (storeList.headers["set-cookie"]) jar.push(...storeList.headers["set-cookie"]);

    // 2. Pick the first store with an online ordering flag set, else the first one.
    const candidates = Array.isArray(stores) ? stores : [];
    const pick = candidates.find((s) => s.isOnline || s.isActive || s.onlineOrderingEnabled) ?? candidates[0];
    const storeId = pick?.id ?? pick?.storeId ?? pick?.Id;
    if (!storeId) {
        console.log("  could not find a storeId in GetStoreList response — aborting this retailer");
        return;
    }
    console.log(`  picked storeId: ${storeId}`);

    // 3. Set store
    const setStoreUrl = `${baseUrl}/BrandsApi/BrandsStore/SetStore`;
    const setResp = await axios.post(
        setStoreUrl,
        { storeId },
        {
            headers: { ...headers, "Content-Type": "application/json", Cookie: jar.join("; ") },
            timeout: 20000,
            validateStatus: () => true,
        }
    );
    console.log(`  SetStore HTTP ${setResp.status}`);
    if (setResp.headers["set-cookie"]) jar.push(...setResp.headers["set-cookie"]);

    // 4. Product list
    const productUrl =
        `${baseUrl}/CommonApi/Product/ProductList` +
        `?storeId=${encodeURIComponent(storeId)}&categoryCode=${encodeURIComponent(categoryCode)}` +
        `&pageNumber=1&pageSize=24`;
    const prod = await axios.get(productUrl, {
        headers: { ...headers, Cookie: jar.join("; ") },
        timeout: 20000,
        validateStatus: () => true,
    });
    console.log(`  ProductList HTTP ${prod.status}`);
    const items = prod.data?.products ?? prod.data?.Products ?? prod.data ?? [];
    const slice = Array.isArray(items) ? items.slice(0, MAX_ITEMS) : items;
    save(name, {
        endpoint: productUrl,
        capturedAt: new Date().toISOString(),
        storeIdUsed: storeId,
        topLevelKeys: Object.keys(prod.data || {}),
        itemCount: Array.isArray(items) ? items.length : null,
        sampleItems: slice,
    });
}

async function main() {
    ensureDir();
    const which = (process.argv[2] || "all").toLowerCase();
    const run = async (label, fn) => {
        try {
            await fn();
        } catch (e) {
            console.log(`  ERROR while capturing ${label}: ${e.message}`);
            save(`${label}.error`, { message: e.message, code: e.code, stack: e.stack?.split("\n").slice(0, 6) });
        }
    };

    if (which === "all" || which === "woolworths") await run("woolworths-nz", captureWoolworths);
    if (which === "all" || which === "newworld") await run("new-world", () => captureFoodstuffs("new-world", "https://www.newworld.co.nz", "01"));
    if (which === "all" || which === "paknsave") await run("paknsave", () => captureFoodstuffs("paknsave", "https://www.paknsave.co.nz", "01"));

    console.log("Done.");
}

main();
