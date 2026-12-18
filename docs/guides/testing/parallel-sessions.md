---
title: "Parallel tests on one mock"
description: "Give each test its own response sequence on a shared mock with the X-Mocklet-Session header, in Playwright, pytest, browsers and plain HTTP."
type: guide
prerequisites: [/concepts/sequences]
related: [/integrations/playwright, /integrations/pytest, /reference/runtime]
---

# Parallel tests on one mock

When a recording has several responses for the same request, the mock returns them in order: a
[sequence](/concepts/sequences). Polling an order gives `pending`, then `paid`, then `shipped`. By
default the whole mock shares one position in that sequence, so tests that run at the same time
take responses from each other and fail at random.

The `X-Mocklet-Session` header fixes that. Each distinct value gets its own position for every
recorded request, starting at the first response.

## See the problem

With [coffee-shop.har](https://docs.mocklet.io/examples/coffee-shop.har), `GET /orders/ord_1001`
returns `pending`, `paid`, `shipped`, then starts again. Two callers without the header share one
counter (the examples use [jq](https://jqlang.org/) to print one field):

```sh
MOCK='https://<mock-id>.mocklet.io'
curl -s $MOCK/orders/ord_1001 | jq -r .status   # test A: pending
curl -s $MOCK/orders/ord_1001 | jq -r .status   # test B: paid  (expected pending)
```

With a session each, both see the full sequence:

```sh
curl -s $MOCK/orders/ord_1001 -H 'X-Mocklet-Session: test-a' | jq -r .status   # pending
curl -s $MOCK/orders/ord_1001 -H 'X-Mocklet-Session: test-a' | jq -r .status   # paid
curl -s $MOCK/orders/ord_1001 -H 'X-Mocklet-Session: test-b' | jq -r .status   # pending
curl -s $MOCK/orders/ord_1001 -H 'X-Mocklet-Session: test-a' | jq -r .status   # shipped
```

## Rules for the value

- 1 to 64 characters: ASCII letters, digits, `-` and `_`. In Mocklet Cloud, anything else gets `400 invalid_session_header`.
- Use a new value per test run, for example the test name plus a random suffix. Reusing a value
  continues where the last run stopped.
- The header does not take part in [matching](/concepts/matching), so it never causes a miss.
- A session idle for an hour is forgotten and starts again from the first response.
- A mock keeps up to 10,000 sessions at once in Mocklet Cloud. Requests beyond that share the common
  counter. See [Limits](/reference/limits).
- Restarting the mock (`mocklet mock restart <mock-id>`) resets every session.

Without a plugin, set `X-Mocklet-Session` manually to a unique value per test attempt.

## Playwright

Install [mocklet-playwright](/integrations/playwright) 0.2.0 or later in your Playwright project.
Pass `mockletSessionHeaders(testInfo)` to requests that go to the mock. Each retry gets a fresh
session.

```js
// tests/orders.spec.js
const { test, expect, mockletSessionHeaders } = require('mocklet-playwright');

test('order is shipped after two polls', async ({ request }, testInfo) => {
  const headers = mockletSessionHeaders(testInfo);
  for (const status of ['pending', 'paid', 'shipped']) {
    const res = await request.get(`${process.env.MOCK_URL}/orders/ord_1001`, { headers });
    expect((await res.json()).status).toBe(status);
  }
});
```

Replace `<mock-id>` with the ID of your coffee shop mock and run the test.

```sh
MOCK_URL='https://<mock-id>.mocklet.io' npx playwright test --workers 4
```

If you set `extraHTTPHeaders` for the whole test, the browser also sends the header to
third-party hosts. Cross-origin requests can trigger a
[CORS preflight](https://developer.mozilla.org/en-US/docs/Glossary/Preflight_request).
Mocklet Cloud allows the header, but other servers may reject it.

## pytest

Install [mocklet-pytest](/integrations/pytest) 0.2.0 or later and `requests`
(`pip install mocklet-pytest requests`). Use the `mocklet_session` fixture for each test
and pass its headers on every poll.

```python
# test_orders.py
import os

import requests


def test_order_flow(mocklet_session):
    url = f"{os.environ['MOCK_URL']}/orders/ord_1001"
    for status in ("pending", "paid", "shipped"):
        response = requests.get(url, headers=mocklet_session.headers)
        assert response.json()["status"] == status
```

```sh
MOCK_URL='https://<mock-id>.mocklet.io' pytest test_orders.py
```

## Code under test

When the app under test calls the mock itself, pass the session value to it, for example through
configuration that sets a default header on its HTTP client. Each test then starts the app with its
own value.

## Local replay

With CLI 0.7.0 or later, `mocklet mock serve` also honors `X-Mocklet-Session`.
Sessions reset after an hour of inactivity or a server restart. Missing or invalid IDs
use the shared counter, as do new IDs once the server has 1,000 active sessions.
