---
title: "RapidAPI"
description: "Call the Mocklet API through RapidAPI with your RapidAPI key: which endpoints are available, how accounts and billing work, and a full example."
type: integration
related: [/reference/api/, /reference/api/auth, /get-started/cli]
---

# RapidAPI

Mocklet is listed on RapidAPI as [Mocklet](https://rapidapi.com/KeyStorke/api/mocklet). Through it you
can validate [HAR](/concepts/glossary#har) files and create, inspect, restart and delete
[mocks](/concepts/mocks) with your RapidAPI key, billed by your RapidAPI plan. Use it if you already
manage API subscriptions on RapidAPI. Otherwise a Mocklet account with a
[service token](/reference/api/auth#service-tokens) gives you the whole API, templates and
workspaces included.

## How it differs from a Mocklet account

- **Authentication.** You send your RapidAPI key, not a Mocklet token. RapidAPI forwards the request
  with your RapidAPI user name, and Mocklet creates an account for that user name on the first
  request.
- **Separate account.** That account is not linked to a Mocklet account you created at
  [app.mocklet.io](https://app.mocklet.io), even with the same email. Mocks made through RapidAPI do
  not appear in the web app, and the other way round.
- **Billing and limits.** RapidAPI counts your requests and applies your plan's quota. Mocklet's own
  [rate limits](/reference/limits) apply as well.
- **Endpoints.** The listing exposes the mock endpoints below (plus sign-in endpoints you do not
  need with a RapidAPI key). Templates, workspaces and service
  tokens need a Mocklet account.

| Endpoint | What it does |
| --- | --- |
| `POST /api/v1/har/validate` | Validate a HAR (JSON body). Nothing is stored. |
| `POST /api/v1/har/validate-file` | The same for a multipart file upload. |
| `POST /api/v1/mocks` | Create a mock from a HAR (JSON body). |
| `POST /api/v1/mocks/file` | Create a mock from a multipart file upload. |
| `GET /api/v1/mocks` | List your mocks. |
| `GET /api/v1/mocks/{mock_id}` | Get one mock. |
| `DELETE /api/v1/mocks/{mock_id}` | Delete a mock. |
| `POST /api/v1/mocks/{mock_id}/restart` | Reset the mock's [sequences](/concepts/sequences). |
| `GET /api/v1/mocks/{mock_id}/stats` | Hits, misses and recent requests. |

Parameters and responses are the same as in the [API reference](/reference/api/). The mocks
themselves are served by the Mocklet [runtime](/reference/runtime) at their `base_url`, and calls to
them are not billed through RapidAPI and need no key.

## Example

Subscribe to a plan on the listing, then copy your key from the RapidAPI dashboard:

```sh
export RAPIDAPI_KEY=...            # your RapidAPI application key
export RAPIDAPI_HOST=mocklet.p.rapidapi.com
API="https://${RAPIDAPI_HOST}"
```

Download the example recording and create a mock from it. `ttl_seconds` is required. The commands
use [jq](https://jqlang.org/) to read the response:

```sh
curl -fsSLO https://docs.mocklet.io/examples/coffee-shop.har

curl -sS -X POST "${API}/api/v1/mocks?ttl_seconds=3600&ssl_enabled=true" \
  -H "x-rapidapi-key: ${RAPIDAPI_KEY}" \
  -H "x-rapidapi-host: ${RAPIDAPI_HOST}" \
  -H "Content-Type: application/json" \
  --data-binary @coffee-shop.har > mock.json

MOCK_ID=$(jq -r .mock_id mock.json)
BASE_URL=$(jq -r .base_url mock.json)
```

Call the mock directly, without RapidAPI headers:

```sh
curl -s "${BASE_URL}/products/1"
```

Read its stats, then delete it:

```sh
curl -sS "${API}/api/v1/mocks/${MOCK_ID}/stats?history_limit=50" \
  -H "x-rapidapi-key: ${RAPIDAPI_KEY}" -H "x-rapidapi-host: ${RAPIDAPI_HOST}"

curl -sS -X DELETE "${API}/api/v1/mocks/${MOCK_ID}" \
  -H "x-rapidapi-key: ${RAPIDAPI_KEY}" -H "x-rapidapi-host: ${RAPIDAPI_HOST}"
```

Errors use the usual Mocklet [error format](/reference/api/auth#error-responses). Errors about the
key, the subscription or the quota come from RapidAPI itself; see your RapidAPI dashboard for those.
