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
MOCK=https://<mock-id>.mocklet.io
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

- 1 to 64 characters: letters, digits, `-` and `_`. Anything else gets `400 invalid_session_header`.
- Use a new value per test run, for example the test name plus a random suffix. Reusing a value
  continues where the last run stopped.
- The header does not take part in [matching](/concepts/matching), so it never causes a miss.
- A session idle for an hour is forgotten and starts again from the first response.
- A mock keeps up to 10,000 sessions at once in Mocklet Cloud. Requests beyond that share the common
  counter. See [Limits](/reference/limits).
- Restarting the mock (`mocklet mock restart <mock-id>`) resets every session.

## Playwright

In a project with `@playwright/test` installed, override the `extraHTTPHeaders` option with a
fixture, so every test gets its own value. It applies
to the `request` fixture and to every request the page makes:

```js
// tests/fixtures.js
const { test: base, expect } = require('@playwright/test');

const test = base.extend({
  extraHTTPHeaders: async ({}, use, testInfo) => {
    await use({ 'X-Mocklet-Session': `t-${testInfo.testId}-${testInfo.retry}` });
  },
});

module.exports = { test, expect };
```

```js
// tests/orders.spec.js
const { test, expect } = require('./fixtures');

test('order is shipped after two polls', async ({ request }) => {
  for (const status of ['pending', 'paid', 'shipped']) {
    const res = await request.get(`${process.env.MOCK_URL}/orders/ord_1001`);
    expect((await res.json()).status).toBe(status);
  }
});
```

Run it with as many workers as you like: `MOCK_URL=https://<mock-id>.mocklet.io npx playwright test --workers 4`.
Including `retry` gives a retried test a fresh session.

Pages may send the header to the mock from any origin: the mock allows it in the
[CORS preflight](https://developer.mozilla.org/en-US/docs/Glossary/Preflight_request).

## pytest

With `pytest` and `requests` installed (`pip install pytest requests`), give each test an HTTP
session with its own header:

```python
# conftest.py
import re
import uuid

import pytest
import requests


@pytest.fixture
def api(request):
    session = requests.Session()
    name = re.sub(r"[^A-Za-z0-9_-]", "-", request.node.name)[:48]
    session.headers["X-Mocklet-Session"] = f"{name}-{uuid.uuid4().hex[:8]}"
    yield session
    session.close()
```

```python
# test_orders.py
import os

MOCK_URL = os.environ["MOCK_URL"]


def test_order_flow(api):
    statuses = [api.get(f"{MOCK_URL}/orders/ord_1001").json()["status"] for _ in range(3)]
    assert statuses == ["pending", "paid", "shipped"]
```

This works with [pytest-xdist](https://pypi.org/project/pytest-xdist/) (`pytest -n 4`). The name is
cut to 48 characters so that, with the suffix, it stays within 64.

## Code under test

When the app under test calls the mock itself, pass the session value to it, for example through
configuration that sets a default header on its HTTP client. Each test then starts the app with its
own value.

## Local replay

`mocklet mock serve` and the [Playwright](/integrations/playwright) and [pytest](/integrations/pytest)
plugins do not use the session header: requests to one local server share one counter. The plugins
start a separate server for each test instead, which gives the same isolation.
