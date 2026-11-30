const { defineConfig } = require('@playwright/test');

const baseURL = 'http://127.0.0.1:4175';

module.exports = defineConfig({
  testDir: './tests',
  use: { baseURL },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', channel: process.platform === 'win32' ? 'msedge' : undefined } },
    { name: 'webkit', use: { browserName: 'webkit' } }
  ],
  webServer: {
    command: 'npm run server -- --ip 127.0.0.1 --port 4175',
    url: baseURL
  }
});
