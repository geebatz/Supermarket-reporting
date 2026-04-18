"use strict";

const axios = require("axios");
const utils = require("./utils");

function getChromium() {
    try {
        return require("playwright").chromium;
    } catch {
        throw new Error("playwright is not installed. Run: npm install playwright");
    }
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getSession(loginUrl, email, password) {
    const chromium = getChromium();
    const browser = await chromium.launch({ headless: true });
    try {
        const context = await browser.newContext({
            userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        });
        const page = await context.newPage();
        await page.goto(loginUrl, { waitUntil: "networkidle", timeout: 60000 });

        const emailInput = page.locator('input[type="email"], input[name="email"], input[autocomplete="email"]').first();
        const passwordInput = page.locator('input[type="password"]').first();
        const submitBtn = page.locator('button:has-text("Log in"), button[type="submit"]').first();

        await emailInput.waitFor({ state: "visible", timeout: 30000 });
        await emailInput.fill(email);
        await passwordInput.fill(password);
        await submitBtn.click();

        await page.waitForURL((url) => !url.pathname.includes("my-account"), { timeout: 30000 }).catch(() => {});
        await sleep(3000);

        const cookies = await context.cookies();
        return {
            cfClearance: cookies.find((c) => c.name === "cf_clearance")?.value,
            fsToken: cookies.find((c) => c.name === "fs-user-token")?.value,
            storeId: cookies.find((c) => c.name === "eCom_STORE_ID")?.value,
        };
    } finally {
        await browser.close();
    }
}

/**
 * Fetch all products from the Foodstuffs API.
 * The real API returns products in `response.products[]` with pagination via
 * `totalPages` / `page`. We fetch all pages without category filters to get
 * the full catalogue, since the Algolia category facets aren't exposed in the
 * response.
 */
async function fetchProducts(apiBase, loginUrl, storeName, categories) {
    const email = process.env.FS_EMAIL;
    const password = process.env.FS_PASSWORD;

    if (!email || !password) {
        console.error(`${storeName}: FS_EMAIL / FS_PASSWORD not set — skipping fetch`);
        return [];
    }

    let session;
    try {
        session = await getSession(loginUrl, email, password);
    } catch (err) {
        console.error(`${storeName}: login failed — ${err.message}`);
        return [];
    }

    const { cfClearance, fsToken, storeId } = session;
    if (!fsToken) {
        console.error(`${storeName}: could not obtain fs-user-token after login`);
        return [];
    }

    const origin = loginUrl.replace("/shop/my-account", "");
    const cookie = [`cf_clearance=${cfClearance}`, `eCom_STORE_ID=${storeId}`, `STORE_ID_V2=${storeId}|False`, `fs-user-token=${fsToken}`].join("; ");

    const headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Authorization: `Bearer ${fsToken}`,
        "Content-Type": "application/json",
        Accept: "*/*",
        Origin: origin,
        Referer: `${origin}/`,
        Cookie: cookie,
        DNT: "1",
    };

    const items = [];
    let page = 0;
    let totalPages = 1;

    while (page < totalPages) {
        const body = {
            algoliaQuery: {
                attributesToHighlight: [],
                attributesToRetrieve: ["*"],
                facets: ["category0NI", "category1NI", "brand", "onPromotion"],
                filters: `stores:${storeId}`,
                highlightPostTag: "__/ais-highlight__",
                highlightPreTag: "__ais-highlight__",
                hitsPerPage: 48,
                maxValuesPerFacet: 200,
                page,
                analyticsTags: ["fs#WEB:desktop"],
            },
            algoliaFacetQueries: [],
            storeId,
            hitsPerPage: 48,
            page,
            sortOrder: "NI_POPULARITY_ASC",
            tobaccoQuery: false,
            precisionMedia: { adDomain: "CATEGORY_PAGE", adPositions: [], publishImpressionEvent: false, disableAds: true },
        };

        let data;
        try {
            const resp = await axios.post(`${apiBase}/v1/edge/search/paginated/products`, body, { headers, timeout: 30000 });
            data = resp.data;
        } catch (err) {
            if (err.response?.status === 429) {
                await sleep(2000);
                const resp = await axios.post(`${apiBase}/v1/edge/search/paginated/products`, body, { headers, timeout: 30000 });
                data = resp.data;
            } else {
                console.error(`${storeName}: failed to fetch page ${page} — ${err.message}`);
                if (err.response?.data) {
                    console.error(`${storeName}: response body: ${JSON.stringify(err.response.data).slice(0, 300)}`);
                }
                break;
            }
        }

        const products = data.products ?? [];
        if (products.length === 0) break;

        if (page === 0) {
            totalPages = data.totalPages ?? 1;
            console.log(`${storeName}: totalHits=${data.totalHits ?? "?"}, totalPages=${totalPages}, first product: ${products[0]?.name}`);
        }

        // Assign category from the product's own categoryTrees
        for (const p of products) {
            const cat = p.categoryTrees?.[0];
            p.mappedCategory = cat?.level0 ?? "Unknown";
        }
        items.push(...products);

        page++;
        await sleep(200);
    }

    console.log(`${storeName}: fetched ${items.length} raw products across ${page} pages`);
    return dedupeBy(items, "productId");
}

/**
 * Map a Foodstuffs product to the canonical schema.
 * Prices are in cents (e.g. 349 = $3.49).
 */
function toCanonical(product, today, storeName) {
    const priceRaw = product.singlePrice?.price ?? product.price?.price ?? null;
    if (priceRaw == null) return null;

    // Prices are in cents
    const price = priceRaw / 100;

    const displayUnit = (product.displayName || "ea").toLowerCase();
    const isWeighted = !!product.variableWeight;
    const rawUnit = isWeighted ? "kg" : displayUnit;

    // Quantity: for variable-weight items use averageWeight in grams, otherwise 1
    let quantity = 1;
    if (product.variableWeight?.averageWeight) {
        quantity = product.variableWeight.averageWeight;
    }

    const bio = /organic/i.test(product.name ?? "");
    const cat = product.categoryTrees?.[0];

    return utils.convertUnit(
        {
            id: String(product.productId),
            name: product.name ?? "",
            description: product.name ?? "",
            price,
            priceHistory: [{ date: today, price }],
            isWeighted,
            unit: rawUnit,
            quantity,
            bio,
            url: `/shop/product/${product.productId}`,
        },
        {},
        storeName
    );
}

function dedupeBy(arr, key) {
    const seen = new Set();
    return arr.filter((x) => {
        if (seen.has(x[key])) return false;
        seen.add(x[key]);
        return true;
    });
}

module.exports = { getSession, fetchProducts, toCanonical, dedupeBy };
