import { defineConfig } from '@playwright/test'
import { readFileSync } from 'node:fs'

const { mocks } = JSON.parse(readFileSync('docs/.vitepress/docs-mocks.json', 'utf8'))
const baseURL = 'http://127.0.0.1:4179'

export default defineConfig({
  timeout: 90000,
  use: { baseURL },
  webServer: mocks.length ? {
    command: 'npm run preview -- --host 127.0.0.1 --port 4179',
    url: baseURL,
  } : undefined,
})
