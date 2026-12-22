---
title: "pytest"
description: "Replay a HAR file on a local port in each pytest test and fail the test when a live API response drifts from the recording."
type: integration
prerequisites: [/integrations/cli]
related: [/integrations/playwright, /concepts/drift, /guides/testing/parallel-sessions, /reference/runtime]
---

# pytest

The `mocklet-pytest` plugin adds a `mocklet` fixture to pytest. In each test it can:

- replay a recorded [HAR](/concepts/glossary#har) file on a free local port, so the code under test
  talks to a local mock instead of the real API;
- check a live response against the same recording and fail the test on [drift](/concepts/drift).

Local replay and drift checks run on your machine through the [CLI](/integrations/cli). No Mocklet account, token or
network access is needed.

## Install

```sh
pip install mocklet-pytest
```

It needs Python 3.9 or newer, pytest 7 or newer, and the `mocklet` CLI 0.3.0 or newer. The plugin
registers itself with pytest; there is nothing to add to `conftest.py`. The examples below also use
`requests` (`pip install requests`); any HTTP client works. Put `mocklet` on `PATH` (see
[CLI](/integrations/cli#install)), or set `MOCKLET_CLI` to its full path.

## Replay a recording

Mark the test with `@mocklet.baseline(path)` and take the `mocklet` fixture. The replay server is
running when the test starts, and `mocklet.url` is its address:

```python
# tests/test_shop.py
import requests

import mocklet_pytest as mocklet


@mocklet.baseline("har/coffee-shop.har")
def test_product(mocklet):
    response = requests.get(f"{mocklet.url}/products/1")

    assert response.status_code == 200
    assert response.json()["name"] == "Espresso cup"
```

The import name `mocklet` and the fixture name `mocklet` are separate things: the decorator comes from
the module, and the test argument is the fixture.

Without the decorator, start the server inside the test. `baseline()` returns the URL:

```python
import requests


def test_product(mocklet):
    url = mocklet.baseline("har/coffee-shop.har")
    assert requests.get(f"{url}/products/1").ok
```

The server answers with the recorded responses, walking through [sequences](/concepts/sequences)
like a cloud mock. It is stopped after every test, also when the test fails, so tests do not share
state.

## Share a mock across tests

With `mocklet-pytest` 0.2.0 or later, request the `mocklet_session` fixture and pass
`headers=mocklet_session.headers` on every request to the mock. Each test attempt gets
its own [sequence](/concepts/sequences). Use `mocklet_session.id` for the value alone.

To build a session ID yourself, import `make_session_id` and `SESSION_HEADER` from
`mocklet_pytest`. Call `make_session_id(nodeid, run_prefix, worker_id="")` with a unique
run prefix. `SESSION_HEADER` is `X-Mocklet-Session`.
See [Parallel tests on one mock](/guides/testing/parallel-sessions#pytest) for a complete example.

## Check for drift

`mocklet.assert_no_drift(response)` compares a response with the recording of the same endpoint:

```python
@mocklet.baseline("har/coffee-shop.har")
def test_products_contract(mocklet):
    live = requests.get("https://staging.example.com/products/1")
    mocklet.assert_no_drift(live)
```

When the shape changed, the test fails with the report:

```text
DRIFT DETECTED
endpoint: GET /products/1
- response.body.id: expected integer
+ response.body.id: actual string
- response.body.in_stock: expected boolean
+ response.body.in_stock: missing
```

- It accepts a `requests` or `httpx` response and takes the method, URL and status from it.
- For anything else pass them yourself. The body can be `bytes`, `str`, or a value that is encoded
  as JSON:
  `mocklet.assert_no_drift({"id": 1}, method="GET", url="/products/1", status=200)`.
- The recording is chosen by method, path and query. The host is ignored, so a production recording
  can check a staging response.
- The expected shape is inferred from every recording of the endpoint, so optional fields and
  values that vary between recordings do not fail the test.

## Errors

Drift fails the test. Problems that are not drift stop the run with a pytest usage error, so they are
not mistaken for an API change:

| Message | Cause |
| --- | --- |
| `Call mocklet.baseline(path) or use @mocklet.baseline(path) first` | `assert_no_drift` was called before a baseline was set. |
| `@mocklet.baseline requires exactly one HAR path` | The decorator got no path or several. |
| `Mocklet HAR baseline does not exist: <path>` | The HAR path is wrong. Relative paths are resolved from the directory pytest runs in; `~` is expanded. |
| `Mocklet CLI 'mocklet' was not found` | The CLI is not on `PATH`. Set `MOCKLET_CLI`. |
| `Mocklet replay server failed to start: …` | The CLI exited at once, for example because the HAR is invalid. |
| `Mocklet replay server did not become ready within 10s` | The CLI did not start in time. |
| `mocklet drift check failed (exit N): …` | The check could not run, for example an invalid HAR. See [exit codes](/reference/cli/output#exit-codes). |

## In CI

Install the CLI in the job before the tests; the plugin needs nothing else:

```sh
curl -fsSL "https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v0.14.0/downloads/mocklet_0.14.0_linux_amd64.tar.gz" \
  | tar -xz -C /usr/local/bin mocklet
pip install mocklet-pytest requests
pytest
```

To run the tests against a cloud mock instead, see [CI/CD](/integrations/ci).
