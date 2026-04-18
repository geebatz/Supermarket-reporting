#!/usr/bin/env node
/*
 * Discover the current Foodstuffs (New World / PAK'nSAVE) API surface.
 *
 * The legacy /CommonApi endpoints are gone. This script probes a few likely
 * candidates observed in Next.js-based e-commerce apps and dumps what it
 * finds into stores/__fixtures__/*-discovery.sample.json.
 *
 * Safe: each site gets ~6 GET requests total, all with a normal browser UA.
 */

"use strict";

const axios = require("axios");
const fs = require("fs");
const path = require("path");

const FIXTURE_DIR = path.join(__dirname, "..", "stores", "__fixtures__");
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const RETAILERS = [
    { name: "new-world", base: "https://www.newworld.co.nz" },
    { name: "paknsave", base: "https://www.paknsave.co.nz" },
];

// Candidate API paths often used by Next.js grocery storefronts.
const CANDIDATE_PATHS = [
    "/api/v1/products?query=bread&take=5",
    "/api/v1/products/search?query=bread",
    "/next/api/products?query=bread",
    "/next-api/products?query=bread",
    "/api/product-search?q=bread",
    "/_next/data/latest/shop/category/fresh-foods.json",
];

// Also fetch the landing page + a category page to extract the Next.js build
// manifest and any embedded __NEXT_DATA__ script — that usually reveals the
// actual API base URL.
const PAGE_PROBES = ["/", "/shop/category/fresh-foods-and-bakery", "/shop/category/pantry"];

function save(name, obj) {
    const file = path.join(FIXTURE_DIR, `${name}.sample.json`);
    fs.writeFileSync(file, JSON.stringify(obj, null, 2));
    console.log(`  saved ${path.relative(process.cwd(), file)}`);
}

async function probe(name, base) {
    console.log(`\n== ${name} ==`);
    const headers = { "User-Agent": UA, Accept: "application/json, text/html;q=0.9, */*;q=0.1" };
    const results = {
        base,
        capturedAt: new Date().toISOString(),
        apiProbes: [],
        pageProbes: [],
        nextData: null,
    };

    for (const p of CANDIDATE_PATHS) {
        const url = base + p;
        try {
            const r = await axios.get(url, { headers, timeout: 15000, validateStatus: () => true });
            const isJson = typeof r.data === "object";
            const bodyPreview = isJson ? JSON.stringify(r.data).slice(0, 400) : String(r.data).slice(0, 200);
            results.apiProbes.push({ url, status: r.status, contentType: r.headers["content-type"], isJson, bodyPreview });
            console.log(`  ${r.status}  ${isJson ? "JSON" : "HTML/other"}  ${p}`);
        } catch (e) {
            results.apiProbes.push({ url, error: e.message });
            console.log(`  ERR  ${p}  ${e.message}`);
        }
    }

    for (const p of PAGE_PROBES) {
        const url = base + p;
        try {
            const r = await axios.get(url, { headers, timeout: 20000, validateStatus: () => true });
            const html = typeof r.data === "string" ? r.data : "";
            results.pageProbes.push({ url, status: r.status, length: html.length });
            console.log(`  page ${r.status}  len=${html.length}  ${p}`);

            // Extract __NEXT_DATA__ blob.
            const m = html.match(/<script[^>]+id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
            if (m && !results.nextData) {
                try {
                    const parsed = JSON.parse(m[1]);
                    results.nextData = {
                        sourcePage: url,
                        buildId: parsed.buildId,
                        page: parsed.page,
                        query: parsed.query,
                        runtimeConfig: parsed.runtimeConfig,
                        propsKeys: parsed.props ? Object.keys(parsed.props) : null,
                        pagePropsKeys: parsed.props?.pageProps ? Object.keys(parsed.props.pageProps) : null,
                    };
                    console.log(`  captured __NEXT_DATA__ buildId=${parsed.buildId}`);
                } catch (e) {
                    results.nextData = { sourcePage: url, parseError: e.message };
                }
            }

            // Look for likely API URLs inside HTML.
            const apiHits = new Set();
            const re = /https?:\/\/[a-z0-9.-]+\.co\.nz\/[a-zA-Z0-9/_\-?.=]+(?:api|graphql|products|search)[a-zA-Z0-9/_\-?.=]*/gi;
            let mm;
            while ((mm = re.exec(html)) !== null && apiHits.size < 20) apiHits.add(mm[0]);
            if (apiHits.size) {
                const last = results.pageProbes[results.pageProbes.length - 1];
                last.apiUrlsFound = [...apiHits];
            }
        } catch (e) {
            results.pageProbes.push({ url, error: e.message });
        }
    }

    save(`${name}-discovery`, results);
}

async function main() {
    if (!fs.existsSync(FIXTURE_DIR)) fs.mkdirSync(FIXTURE_DIR, { recursive: true });
    for (const r of RETAILERS) {
        try {
            await probe(r.name, r.base);
        } catch (e) {
            console.log(`top-level error for ${r.name}: ${e.message}`);
        }
    }
    console.log("\nDone.");
}

main();
