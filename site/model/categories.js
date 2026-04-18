// NZ grocery category hierarchy.
// Each top-level category gets a code 0-Z, subcategory also gets a code.
// Together they form a 2-char code stored in item.category.
exports.categories = [
    {
        name: "🍌🥑 Fruit & Veg",
        subcategories: [/*00*/ "Fruit & Veg"],
    },
    {
        name: "🍞 Bakery",
        subcategories: [/*10*/ "Bakery"],
    },
    {
        name: "🥛🧀 Fridge & Deli",
        subcategories: [/*20*/ "Fridge & Deli"],
    },
    {
        name: "🌾 Pantry",
        subcategories: [/*30*/ "Pantry"],
    },
    {
        name: "🧊 Frozen",
        subcategories: [/*40*/ "Frozen"],
    },
    {
        name: "🥤 Drinks",
        subcategories: [/*50*/ "Drinks"],
    },
    {
        name: "🥩 Meat & Seafood",
        subcategories: [/*60*/ "Meat & Seafood"],
    },
    {
        name: "🧹 Household",
        subcategories: [/*70*/ "Household"],
    },
    {
        name: "👶 Baby & Child",
        subcategories: [/*80*/ "Baby & Child"],
    },
    {
        name: "🐶 Pets",
        subcategories: [/*90*/ "Pets"],
    },
    {
        name: "💄 Beauty & Personal Care",
        subcategories: [/*A0*/ "Beauty & Personal Care"],
    },
    {
        name: "💊 Health & Wellness",
        subcategories: [/*B0*/ "Health & Wellness"],
    },
    {
        name: "Unknown",
        subcategories: [/*C0*/ "Unknown"],
    },
];

exports.categories.forEach((category, index) => (category.index = index));

exports.toCategoryCode = (i, j) => {
    return (
        (i < 10 ? "" + i : String.fromCharCode("A".charCodeAt(0) + (i - 10))) + (j < 10 ? "" + j : String.fromCharCode("A".charCodeAt(0) + (j - 10)))
    );
};

exports.fromCategoryCode = (code) => {
    if (!code || code.length < 2) return [exports.categories.length - 1, 0];
    const codeI = code.charCodeAt(0);
    const codeJ = code.charCodeAt(1);
    let i = codeI - (codeI < "A".charCodeAt(0) ? "0".charCodeAt(0) : "A".charCodeAt(0) - 10);
    let j = codeJ - (codeJ < "A".charCodeAt(0) ? "0".charCodeAt(0) : "A".charCodeAt(0) - 10);
    if (i < 0 || i >= exports.categories.length) {
        i = exports.categories.length - 1;
        j = 0;
    }
    return [i, j];
};

exports.isValidCode = (code) => {
    const [i, j] = exports.fromCategoryCode(code);
    if (i < 0 || i >= exports.categories.length) return false;
    const category = exports.categories[i];
    if (j < 0 || j >= category.subcategories.length) return false;
    return true;
};

exports.getCategory = (code) => {
    const [i, j] = exports.fromCategoryCode(code);
    return [exports.categories[i], exports.categories[i].subcategories[j]];
};

exports.UNKNOWN_CATEGORY = exports.toCategoryCode(exports.categories.length - 1, 0);
