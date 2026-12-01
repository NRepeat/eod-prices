// pm2 start ecosystem.config.cjs: one run each weekday after the US close; the key comes from the server env file
const fs = require('node:fs');
const os = require('node:os');

const envFile = `${os.homedir()}/.config/eod-prices/env`;
const env = Object.fromEntries(
  fs.readFileSync(envFile, 'utf8').split('\n').filter((line) => line.includes('=')).map((line) => line.split(/=(.*)/s).slice(0, 2)),
);

module.exports = {
  apps: [
    {
      name: 'eod-prices',
      script: 'index.mjs',
      args: '--push',
      cwd: __dirname,
      cron_restart: '30 23 * * 1-5',
      autorestart: false,
      env,
    },
  ],
};
