---
title: "Playwright"
description: "Replay a HAR file on a local port in each Playwright test and fail the test when a live API response drifts from the recording."
type: integration
prerequisites: [/integrations/cli]
related: [/integrations/pytest, /concepts/drift, /guides/testing/parallel-sessions, /reference/runtime]
---

# Playwright

The `mocklet-playwright` package adds a `mocklet` fixture to Playwright Test. In each test it can:

- replay a recorded [HAR](/concepts/glossary#har) file on a free local port, so the test talks to a
  local mock instead of the real API;
- check a live response against the same recording and fail the test on [drift](/concepts/drift).

Local replay and drift checks run on your machine through the [CLI](/integrations/cli). No Mocklet account, token or
network access is needed.

## Install

```sh
npm install --save-dev mocklet-playwright
```

It needs `@playwright/test` 1.40 or newer, Node.js 18 or newer, and the `mocklet` CLI 0.3.0 or newer.
Put `mocklet` on `PATH` (see [CLI](/integrations/cli#install)), or set `MOCKLET_CLI` to its full path.

## Replay a recording

Import `test` and `expect` from `mocklet-playwright` instead of `@playwright/test`.
`mocklet.baseline(path)` starts the replay server and returns its URL:

```js
// tests/shop.spec.js
const { test, expect } = require('mocklet-playwright');

test('shows a product', async ({ request, mocklet }) => {
  const api = await mocklet.baseline('har/coffee-shop.har');

  const res = await request.get(`${api}/products/1`);
  expect(res.ok()).toBeTruthy();
  expect((await res.json()).name).toBe('Espresso cup');
});
```

The replay server answers with the recorded responses, walking through
[sequences](/concepts/sequences) like a cloud mock. It is stopped after the test, also when the test
fails. Each test gets its own server and its own sequence state, so tests do not affect each other.

To make a page under test use the mock, give your app the mock URL, or answer the page's API
calls from the replay server with a route:

```js
test('product page', async ({ page, mocklet }) => {
  const api = await mocklet.baseline('har/coffee-shop.har');
  await page.route('https://api.example.com/**', async (route) => {
    const url = route.request().url().replace('https://api.example.com', api);
    await route.fulfill({ response: await route.fetch({ url }) });
  });
  await page.goto('http://localhost:3000/products/1');
});
```

`route.fetch` sends the request to the replay server from the test process, so the page keeps its
own origin and no CORS settings are needed.

## Share a mock across tests

With `mocklet-playwright` 0.2.0 or later, pass `mockletSessionHeaders(testInfo)` as the
`headers` option to `request.get`. Each test and retry gets its own [sequence](/concepts/sequences).
The package also exports `mockletSessionId(testInfo)` for the value alone and
`MOCKLET_SESSION_HEADER` for the header name (`X-Mocklet-Session`).

To group sessions in logs, set `MOCKLET_RUN_ID` to a unique value before each Playwright run.
All workers share the prefix. Without it, each process generates a random prefix.
See [Parallel tests on one mock](/guides/testing/parallel-sessions#playwright) for a complete example.

## Check for drift

`mocklet.assertNoDrift(response)` compares a response with the recording of the same endpoint:

```js
test('products contract', async ({ request, mocklet }) => {
  await mocklet.baseline('har/coffee-shop.har');

  const live = await request.get('https://staging.example.com/products/1');
  await mocklet.assertNoDrift(live);
});
```

When the shape changed, the test fails with the report:

```text
DRIFT DETECTED
endpoint: GET /products/1
- response.body.id: expected integer
+ response.body.id: actual string
```

- It accepts a Playwright `APIResponse` or a page `Response`, and takes the method, URL and status
  from it.
- For a plain body, pass them yourself:
  `await mocklet.assertNoDrift(body, { method: 'GET', url: '/products/1', status: 200 })`.
- The recording is chosen by method, path and query. The host is ignored, so a production recording
  can check a staging response.
- The expected shape is inferred from every recording of the endpoint, so optional fields and
  values that vary between recordings do not fail the test.

Call `mocklet.baseline()` first: `assertNoDrift` needs to know which recording to use.

## Options

Build the fixture yourself to change the CLI path or the timeout:

```js
// tests/fixtures.js
const { test: base, expect } = require('@playwright/test');
const { extendTest } = require('mocklet-playwright/runtime');

const test = extendTest(base, { executable: '/opt/mocklet/mocklet', timeout: 30_000 });
module.exports = { test, expect };
```

| Option | Default | Meaning |
| --- | --- | --- |
| `executable` | `MOCKLET_CLI`, then `mocklet` | The CLI to run. |
| `timeout` | `10000` | Time in ms to wait for the replay server and for each drift check, from 1 to 300000. |

## Errors

| Message | Cause |
| --- | --- |
| `Mocklet HAR baseline does not exist: <path>` | The HAR path is wrong. Relative paths are resolved from the working directory of the test run. |
| `Unable to start mocklet: …` | The CLI is not on `PATH`. Set `MOCKLET_CLI` or `executable`. |
| `Mocklet replay server did not become ready within 10000ms` | The CLI did not start in time. Raise `timeout`. |
| `mocklet drift check failed (exit N): …` | The check could not run, for example an invalid HAR. See [exit codes](/reference/cli/output#exit-codes). |

## In CI

Install the CLI in the job before the tests; the package needs nothing else:

```sh
curl -fsSL "https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v0.22.0/downloads/mocklet_0.22.0_linux_amd64.tar.gz" \
  | tar -xz -C /usr/local/bin mocklet
npm ci
npx playwright test
```

To run the tests against a cloud mock instead, see [CI/CD](/integrations/ci).
