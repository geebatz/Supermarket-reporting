const allSpacesRegex = / /g;

exports.stores = {
    woolworthsNz: {
        name: "Woolworths NZ",
        budgetBrands: ["woolworths", "macro"],
        color: "green",
        defaultChecked: true,
        getUrl: (item) => `https://www.woolworths.co.nz${item.url}`,
    },
    newWorld: {
        name: "New World",
        budgetBrands: ["pams"],
        color: "red",
        defaultChecked: true,
        getUrl: (item) => `https://www.newworld.co.nz${item.url}`,
    },
    paknsave: {
        name: "PAK'nSAVE",
        budgetBrands: ["pams"],
        color: "yellow",
        defaultChecked: true,
        getUrl: (item) => `https://www.paknsave.co.nz${item.url}`,
    },
};

exports.STORE_KEYS = Object.keys(exports.stores);
exports.BUDGET_BRANDS = [...new Set([].concat(...Object.values(exports.stores).map((store) => store.budgetBrands)))];
