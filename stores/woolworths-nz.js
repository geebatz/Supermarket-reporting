"use strict";

const axios = require("axios");
const utils = require("./utils");
const categories = require("./woolworths-nz-categories.json");

const HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; nz-grocery-price-tracker/1.0)",
    "x-requested-with": "OnlineShopping.WebApp",
    Accept: "application/json",
};

const units = {
    ea: { unit: "stk", factor: 1 },
    each: { unit: "stk", factor: 1 },
    pk: { unit: "stk", factor: 1 },
    pack: { unit: "stk", factor: 1 },
    bag: { unit: "stk", factor: 1 },
    bottle: { unit: "stk", factor: 1 },
    can: { unit: "stk", factor: 1 },
    bunch: { unit: "stk", factor: 1 },
};

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchPage(dept, page) {
    const url = `https://www.woolworths.co.nz/api/v1/products?target=browse` + `&dasFilter=Department;;${dept};false&page=${page}&size=120`;
    try {
        const { data } = await axios.get(url, { headers: HEADERS });
        return data;
    } catch (err) {
        if (err.response && err.response.status === 429) {
            // Retry once with exponential backoff
            await sleep(2000);
            const { data } = await axios.get(url, { headers: HEADERS });
            return data;
        }
        throw err;
    }
}

exports.fetchData = async function () {
    const rawItems = [];

    for (const category of categories) {
        const dept = category.id;
        let page = 1;
        try {
            while (true) {
                const data = await fetchPage(dept, page);
                const batch = data.products?.items ?? [];
                if (batch.length === 0) break;
                for (const item of batch) {
                    if (item.type !== "Product") continue;
                    item.mappedCategory = category.code;
                    rawItems.push(item);
                }
                if (batch.length < 120) break;
                page++;
            }
        } catch (err) {
            console.error(`woolworths-nz: failed to fetch department '${dept}': ${err.message}`);
        }
        await sleep(200);
    }

    // Deduplicate by SKU
    const seen = new Set();
    return rawItems.filter((item) => {
        if (seen.has(item.sku)) return false;
        seen.add(item.sku);
        return true;
    });
};

exports.getCanonical = function (item, today) {
    if (!item.price || item.price.salePrice == null) return null;

    const price = Number(item.price.salePrice);

    const isWeighted = typeof item.unit === "string" && item.unit.toLowerCase() === "kg";

    // Parse unit and quantity from volumeSize (e.g. "450g", "500mL", "6pack", "2L", "per kg")
    const volumeSize = item.size?.volumeSize ?? null;
    let rawUnit = (item.unit || "ea").toLowerCase();
    let quantity = 1;

    if (volumeSize) {
        const match = String(volumeSize).match(/^([\d.]+)\s*([a-zA-Z]+)/);
        if (match) {
            quantity = parseFloat(match[1]);
            const parsedUnit = match[2].toLowerCase();
            // Use the parsed unit if it's a recognised measurement, otherwise keep item.unit
            if (
                parsedUnit === "g" ||
                parsedUnit === "kg" ||
                parsedUnit === "ml" ||
                parsedUnit === "l" ||
                parsedUnit === "pack" ||
                parsedUnit === "pk"
            ) {
                rawUnit = parsedUnit;
            }
        } else if (/per kg/i.test(volumeSize)) {
            rawUnit = "kg";
            quantity = 1;
        }
    }

    const bio = /organic/i.test(item.name) || /organic/i.test(item.brand ?? "");

    return utils.convertUnit(
        {
            id: String(item.sku),
            name: item.name,
            description: item.brand ? `${item.brand} ${item.name}` : item.name,
            price,
            priceHistory: [{ date: today, price }],
            isWeighted,
            unit: rawUnit,
            quantity,
            bio,
            url: `/shop/productdetails?stockcode=${item.sku}`,
        },
        units,
        "woolworths-nz"
    );
};

exports.mapCategory = (rawItem) => rawItem.mappedCategory;

exports.urlBase = "https://www.woolworths.co.nz";

exports.initializeCategoryMapping = async () => {
    // no-op: category mapping is seeded from woolworths-nz-categories.json
};
