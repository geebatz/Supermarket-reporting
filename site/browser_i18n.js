const i18n = require("../i18n");

/**
 * The currently selected locale.
 * @type {?string}
 */
var currentLocale = i18n.defaultLocale;

/**
 * Set the globally used locale.
 * Expects a 2 character language code string, one from locales.
 * @param {string} locale
 */
function setLocale(locale) {
    if (i18n.locales.includes(locale)) {
        console.log("Locale changed to " + locale);
        currentLocale = locale;
        return true;
    }
    console.error("Attempted to setLocale to unsupported language: ", locale);
    return false;
}

/**
 * Translates the key using the current global locale.
 *
 * @param {!string} key to translate
 * @param {!Object.<string, string>} [args] arguments to substitute into the translated key
 * @returns {string} translated string
 */
function translate(key, args) {
    return i18n.translateWithLocale(currentLocale, key, args);
}

// Find the most preferred supported language
// Check for exact match first (e.g. en-NZ -> en_NZ), then fall back to 2-char code
for (const langCode of navigator.languages) {
    // Normalise browser locale (e.g. "en-NZ") to our key format (e.g. "en_NZ")
    const normalised = langCode.replace("-", "_");
    if (i18n.locales.includes(normalised)) {
        setLocale(normalised);
        break;
    }
    // Fall back to 2-char language code
    const lang = langCode.length >= 2 ? langCode.substring(0, 2) : null;
    if (lang && i18n.locales.includes(lang)) {
        setLocale(lang);
        break;
    }
}

exports.__ = translate;
