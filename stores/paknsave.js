"use strict";

const common = require("./foodstuffs-common");

const CATEGORIES = require("./new-world-categories.json");

const API_BASE = "https://api-prod.paknsave.co.nz";
const LOGIN_URL = "https://www.paknsave.co.nz/shop/my-account";

exports.fetchData = function () {
    return common.fetchProducts(API_BASE, LOGIN_URL, "paknsave", CATEGORIES);
};

exports.getCanonical = function (item, today) {
    return common.toCanonical(item, today, "paknsave");
};

exports.mapCategory = (rawItem) => rawItem.mappedCategory;

exports.urlBase = "https://www.paknsave.co.nz";

exports.initializeCategoryMapping = async () => {};
