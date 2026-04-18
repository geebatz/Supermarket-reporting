#!/bin/bash
set -e

npm install
npx playwright install chromium --with-deps 2>/dev/null || true
if [ -z "$DEV" ] || [ "$NODE_ENV" = "production" ]; then
	echo "Running in prod."
	npm run start
else
	echo "Running in dev."
	npm run dev
fi