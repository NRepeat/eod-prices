// Daily close + ATR(14) from Twelve Data into data/prices.json, then commit and push.
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const KEY = process.env.TWELVE_DATA_API_KEY;
const API = 'https://api.twelvedata.com';
const OUT = new URL('./data/prices.json', import.meta.url);
// free plan: 8 requests a minute
const PAUSE_MS = 8000;

if (!KEY) {
  throw new Error('TWELVE_DATA_API_KEY is not set');
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(path, params) {
  const query = new URLSearchParams({ ...params, apikey: KEY });
  const body = await (await fetch(`${API}/${path}?${query}`)).json();
  await sleep(PAUSE_MS);

  if (body.status === 'error') {
    throw new Error(`${path} ${params.symbol}: ${body.message}`);
  }

  return body;
}

async function quote(symbol) {
  const eod = await get('eod', { symbol });
  // a fresh listing has under 14 days of history: close only, no ATR
  const atr = await get('atr', { symbol, interval: '1day', time_period: 14, outputsize: 1 }).catch(() => null);

  return {
    date: eod.datetime,
    close: Number(eod.close),
    atr14: atr ? Number(Number(atr.values[0].atr).toFixed(4)) : null,
    currency: eod.currency,
    exchange: eod.exchange,
  };
}

const tickers = JSON.parse(await readFile(new URL('./tickers.json', import.meta.url), 'utf8'));
const previous = JSON.parse(await readFile(OUT, 'utf8').catch(() => '{"prices":{}}'));
const prices = {};
const errors = {};

for (const symbol of tickers) {
  try {
    prices[symbol] = await quote(symbol);
  } catch (error) {
    // keep yesterday's value rather than a hole in the report
    prices[symbol] = previous.prices[symbol] ? { ...previous.prices[symbol], stale: true } : null;
    errors[symbol] = error.message.replace(KEY, '***');
  }
}

const result = { updatedAt: new Date().toISOString(), prices, errors };
await writeFile(OUT, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify({ ok: Object.keys(prices).length - Object.keys(errors).length, errors }));

if (process.argv.includes('--push')) {
  const git = (...args) => execFileSync('git', args, { cwd: new URL('.', import.meta.url), stdio: 'inherit' });
  git('add', 'data/prices.json');
  git('commit', '-q', '-m', `prices ${result.updatedAt.slice(0, 10)}`);
  git('push', '-q');
}
