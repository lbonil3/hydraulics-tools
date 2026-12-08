# Bid Estimator

Suggested unit price, low/mid/high range, total and plain-language reasons for a TxDOT bid code at a given quantity, from TxDOT Open Data Bid Tabulations (Socrata `de7b-7dna`). Planning-level only.

- `estimator.js` — pure statistics and estimation logic (browser + node).
- `flags.js` — the one list of "possibly unbalanced" rules and thresholds (flagged, never removed).
- `charts.js` — inline SVG scatter (price vs log quantity) and box plot.
- `app.js`, `index.html`, `estimator.css` — page; line items are saved in localStorage.
- Deep link: `/bid-estimator/?code=5002-7001&qty=12000[&scope=houston|statewide]`.

Prices refresh by themselves on the 3rd of every month (`.github/workflows/refresh-bid-prices.yml`): it runs the steps below, rebuilds Bid Cost's tables too (`bid-cost/build-csv.js`, `build-prices.js`, `build-example-samples.js`), checks the result against last month (`scripts/check-bid-refresh.js`) and the tests, then commits to main. If tests fail it keeps the new data on a `bid-price-refresh/<date>` branch and opens an issue instead. It can also be started by hand from the Actions tab.

Regenerate data by hand (the raw pull is not committed):

```
node bid-estimator/scripts/fetch-bids.js /tmp/estimator-raw/lowbid.ndjson   # optional SOCRATA_APP_TOKEN
node bid-estimator/scripts/build-data.js /tmp/estimator-raw/lowbid.ndjson
node bid-estimator/test.js
```

`data/index.json` holds the search index, county/district lookups, the pooled price-vs-quantity slope and meta. `data/items/<item>.json` holds, per bid code, every low-bid observation `[qty, price, engEst, letDate, countyIdx, districtIdx, projectIdx, nBidders, avgAllBids, flagBits, pairedItemPrice]` plus Houston and statewide statistics (percentiles, means, quantity bands, engineer's-estimate ratio, log-log fit, trend, outliers).
