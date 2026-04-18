# Hot Prices NZ

A grocery price search app for New Zealand. Fetches data daily from Woolworths NZ, New World, and PAK'nSAVE and lets you search and compare prices over time.

This project is a fork of [heissepreise](https://github.com/badlogic/heissepreise), an Austrian grocery price tracker. The Node.js/Express architecture and vanilla HTML/JS frontend are preserved; the Austrian scrapers have been replaced with NZ equivalents.

The project consists of a Node.js Express server that fetches product data, merges price history, and serves it to the frontend (see `server.js`). The frontend is a vanilla HTML/JS app (see `site/`).

## Requirements

-   Node.js

## Running

### Development

Install Node.js, then run this in a shell of your choice.

```bash
git clone <this-repo>
cd heissepreise
mkdir -p data
npm install
npm run dev
```

The first time you run this, data needs to be fetched from the stores. You should see output like:

```bash
Fetching data for date: 2026-04-18
Fetched WOOLWORTHSNZ data, took 12.3 seconds
Fetched NEWWORLD data, took 18.5 seconds
Fetched PAKNSAVE data, took 17.2 seconds
Merged price history
App listening on port 3000
```

Once the app is listening on port 3000, open <http://localhost:3000> in your browser.

**Note:** Woolworths NZ fetches without credentials. New World and PAK'nSAVE require Foodstuffs credentials — see [Foodstuffs credentials](#foodstuffs-credentials) below.

### Production

```bash
git clone <this-repo>
cd heissepreise
node --dns-result-order=ipv4first /usr/bin/npm install --omit=dev
npm run start
```

### Foodstuffs credentials

New World and PAK'nSAVE use Cloudflare-protected APIs that require a logged-in session. Create a `.env.newworld` file (gitignored) in the `heissepreise/` directory:

```
FS_EMAIL=your@email.com
FS_PASSWORD=yourpassword
```

See `.env.newworld.example` for the template.

## Running with Docker

```bash
cd docker
./control.sh startdev
```

Open <http://localhost:3001> in your browser.

## Running with Podman Desktop

On macOS with [Podman Desktop](https://podman-desktop.io/) installed:

```bash
podman machine start
cd docker
./podman-control.sh startdev
```

Open <http://localhost:3001> in your browser.

**Notes:**

-   If you hit a container name conflict on rerun, stop the stack first (`./podman-control.sh stop`) or remove the named containers (`podman rm -f hp_site hp_nginx`).
-   The volume mount `..:/heisse-preise` works under rootless Podman provided the project directory is inside your home directory (Podman Desktop's default machine shares `$HOME`).
-   Use `./podman-control.sh stop` to stop both containers within 5 seconds.

## Data format

The canonical data is a JSON array of items. Each item has:

-   `store`: `woolworthsNz`, `newWorld`, or `paknsave`
-   `name`: product name
-   `price`: current price in NZD (number, no currency symbol)
-   `priceHistory`: array of `{ date: "yyyy-mm-dd", price: number }` objects, sorted descending by date
-   `unit`: canonical unit — one of `g`, `ml`, `stk`, `cm`, `wg`
-   `quantity`: quantity for the given price
-   `bio`: whether the product is classified as organic

## Running tests

```bash
npm test
```

The test suite uses Node.js's built-in test runner with `fast-check` for property-based tests. Tests cover unit conversion (P4), Woolworths NZ `getCanonical` (P1–P7), Foodstuffs `getCanonical` for New World and PAK'nSAVE (P1–P7), and price history merge order (P8).

## Credits

Based on [heissepreise](https://github.com/badlogic/heissepreise) by [@badlogic](https://github.com/badlogic). Austrian store modules are retained on disk for reference but excluded from the active store registration.
