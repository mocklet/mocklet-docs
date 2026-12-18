---
title: "Frontend development against a mock"
description: "Point a local frontend at a mock when the backend is not ready or not stable: record, configure the API URL, handle CORS, links, timing and polling."
type: guide
prerequisites: [/get-started/web]
related: [/guides/web/latency-failures, /guides/testing/mock-lifetime, /concepts/matching, /concepts/cross-domain]
---

# Frontend development against a mock

A [mock](/concepts/mocks) built from recorded traffic gives a frontend a backend that always
answers the same way: useful when the real API is not finished, is down, or keeps changing under you.
This guide sets up a local dev server against a mock.

## 1. Record what the frontend needs

Record the API calls of the screens you work on, with the
[extension](/get-started/extension) or your browser's DevTools (see
[Recording a HAR file](/get-started/recording-har)). Click through every state you need: empty lists,
errors, the order before and after payment. The mock can only answer requests that were recorded.

## 2. Create the mock

Upload the HAR in the [web app](/get-started/web) and create a mock. Two options under
**More options** matter for a frontend:

- **HTTPS mock URL** (on by default): the mock URL starts with `https://`.
- **Rewrite URLs to Mock Host**: turn it on when responses contain absolute links to the API,
  such as `"next": "https://api.example.com/products?page=2"`. They then point at the mock, so the
  frontend follows them to the mock instead of the real API. See
  [Rewriting links](/concepts/cross-domain#rewriting-links).

Choose a **Lifetime** that covers your working session, or longer; see
[Keep a mock alive](/guides/testing/mock-lifetime).

If the frontend calls more than one API host, the HAR produces a
[cross-domain group](/concepts/cross-domain): one mock per host.

## 3. Point the frontend at it

Keep the API base URL in configuration, not in code, and set it to the mock URL:

::: code-group

```sh [Vite]
# .env.development.local
VITE_API_URL=https://<mock-id>.mocklet.io
```

```sh [Next.js]
# .env.local
NEXT_PUBLIC_API_URL=https://<mock-id>.mocklet.io
```

```sh [Create React App]
# .env.development.local
REACT_APP_API_URL=https://<mock-id>.mocklet.io
```

:::

Read the variable where you build requests. With Vite:

```js
const api = import.meta.env.VITE_API_URL;
const res = await fetch(`${api}/products/1`);
```

In Next.js read `process.env.NEXT_PUBLIC_API_URL`, in Create React App
`process.env.REACT_APP_API_URL`.

The mock serves the recorded paths, so keep the same path prefix the real API uses. If the API was
recorded at `https://example.com/api/products`, the mock answers `/api/products`, and the fetch above
becomes `${api}/api/products/1`.

## Calls from the browser just work

The mock answers browser calls from any origin, `http://localhost:5173` included:

- [CORS preflight](https://developer.mozilla.org/en-US/docs/Glossary/Preflight_request) requests are answered with your page's origin, the usual methods and the headers
  `Content-Type`, `Authorization` and `X-Mocklet-Session`.
- Responses allow credentials, so `fetch(..., { credentials: 'include' })` works.

No proxy is needed. Details are in [Runtime behaviour](/reference/runtime#cors).

## Things that cause misses

A request the mock cannot match gets `404 endpoint_not_found`. Common reasons in frontend work:

| Cause | Fix |
| --- | --- |
| A query parameter with a timestamp or cache buster (`?_=1734...`) | Add an [ignore rule](/concepts/matching#ignore-rules) for it. |
| The `Authorization` header is sent now but was not recorded, or the other way round | The mock checks whether the header is present. Record with the same sign-in state. |
| A JSON body serialized differently (spaces, key order) | Bodies are compared byte for byte. Send the body exactly as recorded, or ignore the changing fields. |
| A screen state you never recorded | Record it and upload a new HAR or [template revision](/concepts/templates#revisions). |

The mock's [stats](/guides/web/stats) list each miss with the reason. See
[When a request misses](/concepts/matching#when-a-request-misses).

## Polling and multi-step flows

When the recording has several responses for one request, the mock returns them in order, then
starts again: a [sequence](/concepts/sequences). A page that polls an order sees `pending`, `paid`,
`shipped`. To start over from `pending`, restart the mock: **Restart** on the **My Mocks** page, or
with the [CLI](/integrations/cli):

```sh
mocklet mock restart <mock-id>
```

Several developers or browser tabs share one sequence. Give each its own with the
`X-Mocklet-Session` header; see [Parallel tests on one mock](/guides/testing/parallel-sessions).

## Realistic timing

**Emulate HAR Latency** (on by default in the Create Mock dialog) replays each response after the
time it took when recorded, so loading states show as they do against the real API. Turn it off for
instant answers. See [Latency and failures](/guides/web/latency-failures).

## Keep the mock in step with the API

When the real API changes, record again and upload a new template revision; mocks spawned
afterwards use it. To find out that the API changed before your users do, add
[drift checks](/guides/testing/drift-ci) to CI.
