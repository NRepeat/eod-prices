# eod-prices

Once a day: closing price and ATR(14) for the tickers in `tickers.json`, from Twelve Data, written to
[`data/prices.json`](data/prices.json) and pushed here. No dependencies, Node 20+.

```sh
TWELVE_DATA_API_KEY=... node index.mjs          # write data/prices.json
TWELVE_DATA_API_KEY=... node index.mjs --push   # and commit + push it
```

Raw file for readers: `https://raw.githubusercontent.com/NRepeat/eod-prices/main/data/prices.json`

`prices[symbol]` = `{ date, close, atr14, currency, exchange }`; `atr14` is null for a listing younger than 14 trading days. A ticker that failed today keeps yesterday's
value with `stale: true`, and the reason is in `errors`. The free plan allows 8 requests a minute, so each
ticker takes about 16 seconds.

Schedule: pm2 (`pm2 start ecosystem.config.cjs`, `cron_restart` 23:30 Mon–Fri, server time). The key is read from the env file below.


The API key lives only on the server (`~/.config/eod-prices/env`, chmod 600), never in this repo.
