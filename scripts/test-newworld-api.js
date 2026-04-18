#!/usr/bin/env node
/*
 * Test the real New World product API using session cookies.
 * Credentials are loaded from .env.newworld (gitignored).
 *
 * Required env vars in .env.newworld:
 *   CF_CLEARANCE=<value>
 *   FS_USER_TOKEN=<jwt>
 *   STORE_ID=<uuid>
 *
 * Usage:
 *   node scripts/test-newworld-api.js
 */
"use strict";

const axios = require("axios");
const fs = require("fs");
const path = require("path");

const FIXTURE_DIR = path.join(__dirname, "..", "stores", "__fixtures__");

function loadEnv() {
    const envFile = path.join(__dirname, "..", ".env.newworld");
    if (fs.existsSync(envFile)) {
        const lines = fs.readFileSync(envFile, "utf8").split("\n");
        for (const line of lines) {
            const [k, ...rest] = line.split("=");
            if (k && rest.length) process.env[k.trim()] = rest.join("=").trim();
        }
    }
}

loadEnv();

const CF_CLEARANCE = process.env.CF_CLEARANCE;
const FS_USER_TOKEN = process.env.FS_USER_TOKEN;
const STORE_ID = process.env.STORE_ID;

if (!CF_CLEARANCE || !FS_USER_TOKEN || !STORE_ID) {
    console.error("Missing required env vars: CF_CLEARANCE, FS_USER_TOKEN, STORE_ID");
    console.error("Set them in .env.newworld or export them before running.");
    process.exit(1);
}

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const COOKIE = [`cf_clearance=${CF_CLEARANCE}`, `eCom_STORE_ID=${STORE_ID}`, `STORE_ID_V2=${STORE_ID}|False`].join("; ");

async function testAlgoliaApi() {
    console.log("\n=== Test: api-prod.newworld.co.nz Algolia endpoint ===");
    const url = "https://api-prod.newworld.co.nz/v1/edge/search/paginated/products";
    const body = {
        algoliaQuery: {
            attributesToHighlight: [],
            attributesToRetrieve: ["*"],
            facets: ["category0NI", "category1NI", "brand", "onPromotion"],
            filters: `stores:${STORE_ID}`,
            highlightPostTag: "__/ais-highlight__",
            highlightPreTag: "__ais-highlight__",
            hitsPerPage: 5,
            maxValuesPerFacet: 100,
            page: 0,
            analyticsTags: ["fs#WEB:desktop"],
        },
        algoliaFacetQueries: [],
        storeId: STORE_ID,
        hitsPerPage: 5,
        page: 0,
        sortOrder: "NI_POPULARITY_ASC",
        tobaccoQuery: false,
        precisionMedia: { adDomain: "CATEGORY_PAGE", adPositions: [], publishImpressionEvent: false, disableAds: true },
    };

    const { data, status } = await axios.post(url, body, {
        headers: {
            "User-Agent": UA,
            Authorization: `Bearer ${FS_USER_TOKEN}`,
            "Content-Type": "application/json",
            Accept: "*/*",
            Origin: "https://www.newworld.co.nz",
            Referer: "https://www.newworld.co.nz/",
            Cookie: COOKIE,
            DNT: "1",
        },
        timeout: 20000,
        validateStatus: () => true,
    });

    console.log(`  HTTP ${status}`);
    if (status === 200 && data) {
        const products = data.products ?? [];
        console.log(`  products count: ${products.length}`);
        console.log(`  totalHits: ${data.totalHits}`);
        console.log(`  totalPages: ${data.totalPages}`);
        if (products.length > 0) {
            console.log("  First product keys:", Object.keys(products[0]));
            console.log("  Sample:", JSON.stringify(products[0], null, 2).slice(0, 800));
        }
    } else {
        console.log("  Response body:", JSON.stringify(data).slice(0, 500));
    }
}

async function main() {
    if (!fs.existsSync(FIXTURE_DIR)) fs.mkdirSync(FIXTURE_DIR, { recursive: true });
    try {
        await testAlgoliaApi();
    } catch (e) {
        console.log("  ERROR:", e.message);
    }
    console.log("\nDone.");
}

main();
