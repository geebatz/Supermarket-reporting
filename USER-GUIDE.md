# Hot Prices NZ — User Guide

## Table of Contents

-   [Goals & Open Source](#goals--open-source)
-   [Data Sources](#data-sources)
-   [Product Search](#product-search)
    -   [Search Terms](#search-terms)
    -   [Excluding Words](#excluding-words)
    -   [Filtering by Quantity](#filtering-by-quantity)
    -   [Filtering by Chain](#filtering-by-chain)
    -   [Budget Brands Only](#budget-brands-only)
    -   [Organic Only](#organic-only)
    -   [Categories](#categories)
-   [Results List](#results-list)
    -   [JSON Download](#json-download)
    -   [CSV Download](#csv-download)
    -   [Sorting](#sorting)
-   [Charts](#charts)
-   [Sharing Searches](#sharing-searches)
-   [Price Changes](#price-changes)
-   [Shopping Carts](#shopping-carts)
-   [Advanced Search](#advanced-search)

---

## Goals & Open Source

Hot Prices NZ is a non-commercial open source project. It enables consumers to find the cheapest version of a product across supermarkets, helping reduce the burden of rising food prices. As a secondary goal, it serves as a research and analysis tool for tracking price movements across retail chains and product segments.

Source code: https://github.com/badlogic/heissepreise

---

## Data Sources

Product and price data is fetched once daily from the online shops of Woolworths NZ, New World, and PAK'nSAVE. Products that have been discontinued remain in the dataset to enable historical analysis.

Data is normalised across all chains. Price changes are tracked for each product. Quantities and units are standardised where possible to pieces (stk), grams (g) and millilitres (ml). Categories are mapped to a standardised categorisation.

---

## Product Search

### Search Terms

Enter one or more (partial) words in the search field to find products. Products whose names contain **all** search terms appear in the results.

For example, searching `trim milk` returns all products whose names contain both "trim" and "milk". Case is ignored.

With the **Exact word** checkbox ticked, only complete word matches are returned — so "Trim Milk Powder" would not match a search for "trim milk" if "trim" only appears as part of another word.

### Excluding Words

Use the `-` prefix (no space) to exclude products containing a word.

For example, `butter -peanut` returns products with "butter" but not "peanut" in the name.

### Filtering by Quantity

Use `>`, `>=`, `=`, `<`, `<=` followed by a quantity and unit to filter by sold quantity.

For example: `milk >= 1 l <= 2 l` returns milk products sold in quantities between 1 and 2 litres.

Available units: `stk` (pieces), `cm`, `m`, `g`, `dag`, `kg`, `ml`, `dl`, `l`, `wg` (wash cycles).

### Filtering by Chain

Use the **Woolworths NZ**, **New World**, **PAK'nSAVE** checkboxes to filter results by store.

### Budget Brands Only

Ticking **Budget brands only** restricts results to budget/own-brand products (e.g. Pams, Woolworths). Hover over the checkbox to see the included brand names.

### Organic Only

Ticking **Organic only** restricts results to products classified as organic.

### Categories

Select one or more category checkboxes to show only products in those categories. Multiple categories can be selected at once.

---

## Results List

The results header shows the number of results vs. the total count.

### JSON Download

The **JSON** link downloads the results as a JSON file. The root object is an array where each product has:

| Field          | Description                                                       |
| -------------- | ----------------------------------------------------------------- |
| `store`        | Chain ID: `woolworthsNz`, `newWorld`, `paknsave`                  |
| `id`           | Product ID (unique within the chain)                              |
| `name`         | Product name                                                      |
| `category`     | Assigned category ID                                              |
| `price`        | Current price in NZD                                              |
| `priceHistory` | Array of `{ date: "yyyy-mm-dd", price: 0.00 }`, most recent first |
| `isWeighted`   | `true` if sold by weight                                          |
| `unit`         | `ml`, `g`, or `stk`                                               |
| `quantity`     | Quantity sold at the given price                                  |
| `bio`          | `true` if organic                                                 |
| `available`    | `true` if currently available                                     |
| `url`          | Link to the product page                                          |

### CSV Download

The **CSV** link downloads results as a long-form CSV (UTF-8 encoded). Each row represents a product on a day when its price changed. Columns match the JSON fields above, plus:

-   `priceDate` — date of the price change (yyyy-mm-dd)
-   `isBudgetBrand` — "true" if a budget own-brand product
-   `isAvailable` — "true" if currently available

When importing into Excel, set `store`, `id`, and `name` columns to **Text** type, and `priceDate` to **Date** with format YMD.

### Sorting

Sorting options include price ascending/descending, quantity ascending/descending, store & name, and **Name similarity**.

**Name similarity** groups products with similar names and quantities together — useful for comparing the same product across chains. Only available for results with fewer than 1,000 items (500 on mobile).

Clicking ▼ next to a price expands/collapses the price history as a bar chart.

The 📈 checkbox adds/removes a product's price history from the chart.

Discontinued products are marked with a skull 💀. These can be hidden in Settings by ticking **Show only available products**.

---

## Charts

The chart area shows price histories for products selected with 📈. Each line represents one product's price history within the selected date range. Each point is a price change — hover for details.

Three additional display options:

-   **Total price sum** — for each day with at least one price change, shows the sum of all product prices that day
-   **Price sum by chain** — same, broken down per chain
-   **Today's prices only** — shows only today's price sums

---

## Sharing Searches

The URL in the browser address bar updates automatically with every search or display change, including charted products. Copy and share the URL to share a search result and its display state.

---

## Price Changes

Select a **Date** to see all products whose price changed on that day. Use the **More expensive** and **Cheaper** checkboxes to filter by direction of change.

**Cheaper since last change** shows all products that became cheaper at their most recent price change.

---

## Shopping Carts

The carts overview lets you create and manage shopping carts.

-   Click **New cart** to create a cart (name must be unique)
-   Search for products and add them with the **+** button
-   After adding the first product, the cart contents appear as a results list with a price-sum chart per chain
-   Products can be added/removed from the chart, removed from the cart, or reordered
-   Carts are saved automatically to local browser storage — if browser data is cleared, carts are permanently lost
-   Carts can be exported/imported as JSON files from the carts overview
-   Carts can be shared via link — click **Share** under the cart name and share the URL; the recipient can save it locally

---

## Advanced Search

In addition to word and filter-based search, an SQL-like language is supported. Advanced searches must start with `!`. The `select * from result where` part is fixed — you only enter the `WHERE` conditions and optional `ORDER BY`.

### Available Columns

| Column                       | Description                                                              |
| ---------------------------- | ------------------------------------------------------------------------ |
| `` `store` ``                | Chain (backtick-escaped). Values: `woolworthsNz`, `newWorld`, `paknsave` |
| `id`                         | Product ID                                                               |
| `name`                       | Product name                                                             |
| `price`                      | Current sale price                                                       |
| `unitPrice`                  | Current unit price                                                       |
| `date`                       | Date current price was set (yyyy-mm-dd)                                  |
| `numPrices`                  | Number of price changes                                                  |
| `price1`, `price2`, `price3` | Last 3 prices before current                                             |
| `date1`, `date2`, `date3`    | Dates of those prices                                                    |
| `priceOldest`                | Oldest recorded price                                                    |
| `dateOldest`                 | Date of oldest price                                                     |
| `unit`                       | `wg`, `ml`, `g`, or `stk`                                                |
| `quantity`                   | Sold quantity                                                            |

### Examples

All products starting with "pams" weighing at least 200g, sorted by number of price changes descending:

```
!name like "pams%" and unit="g" and quantity>=200 order by numPrices desc
```

All products whose current price is lower than the last price, set in January 2026:

```
!price < price1 and date like "2026-01%"
```

### Additional Functions

**`hasPriceChange(priceHistory, startDate, endDate)`**
Returns `true` if the product had a price change in the given period. `endDate` is optional (defaults to today).

**`hasPriceChangeLike(priceHistory, date)`**
Returns `true` if the product had a price change on a date matching the given pattern.

**`daysBetween(date, date1)`**
Returns the number of days between two dates.

All products with a price change between 2026-01-01 and 2026-01-31 at Woolworths NZ:

```
!hasPriceChange(priceHistory, "2026-01-01", "2026-01-31") and `store`="woolworthsNz"
```

All products with fewer than 7 days between the current and previous price date:

```
!daysBetween(date, date1) < 7
```
