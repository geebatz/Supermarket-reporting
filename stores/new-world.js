"use strict";

const common = require("./foodstuffs-common");

const CATEGORIES = require("./new-world-categories.json");

const API_BASE = "https://api-prod.newworld.co.nz";
const LOGIN_URL = "https://www.newworld.co.nz/shop/my-account";

exports.fetchData = function () {
    return common.fetchProducts(API_BASE, LOGIN_URL, "new-world", CATEGORIES);
};

exports.getCanonical = function (item, today) {
    return common.toCanonical(item, today, "new-world");
};

exports.mapCategory = (rawItem) => rawItem.mappedCategory;

exports.urlBase = "https://www.newworld.co.nz";

exports.initializeCategoryMapping = async () => {};
