---
title: "Latency, SSL and failures"
description: "Make a mock answer as slowly as the real API, choose its URL scheme, and make endpoints fail or slow down to test error handling."
type: guide
prerequisites: [/guides/web/create-mock]
related: [/guides/web/templates, /guides/testing/frontend, /guides/testing/network-faults, /reference/runtime]
---

# Latency, SSL and failures

A mock that answers instantly and never fails is good for most tests, but it hides loading states,
timeouts and error handling. This guide shows how to make a mock behave more like the real thing.

## Latency

With **Emulate recorded latency** on, each response takes about as long as it did when it was recorded. The
time comes from the `time` field of the HAR entry, the total time the browser measured for the request,
in milliseconds.

| Where | How | Default |
| --- | --- | --- |
| Web app, new mock | **Emulate recorded latency** in the last step | on |
| Web app, running mock | **Emulate recorded latency** in the mock's **Settings** | as created |
| Web app, new template | **Latency emulation by default** | on |
| CLI | `mocklet mock create <har> --latency-emulation` | off |
| Template default | `mocklet template update <template-id> --default-latency` | as saved |
| API and MCP | `latency_emulation` on mock creation and spawn | off on creation; the template default on spawn |

![The step Create the mock with its options](/screenshots/web/create-mock-options.webp)

The wait counts from when the request reaches Mocklet, and network time comes on top of it. A response
recorded at 90 ms reaches you after roughly 90 ms plus the round trip.

Limits:

- One response waits at most 9.5 seconds, however long the recording took.
- At most 256 responses can wait at the same time. More get `429 too_many_requests` until some finish.

See [Limits](/reference/limits) and [Runtime behaviour](/reference/runtime#responses). The
**Avg ms** column of the [stats](/guides/web/stats) shows the time actually spent per endpoint.

::: tip Fast tests, realistic demos
Leave latency off for automated tests, so they stay fast, and turn it on for demos and for working on
loading states.
:::

## HTTPS

**HTTPS** decides whether the URL you get from the app, CLI or API starts with `https://` or
`http://`. The mock itself answers on both: a request to `http://<mock-id>.mocklet.io` is redirected
with `301` to the same path on `https://`.

Keep it on. Turn it off only for a client that cannot use TLS, and check that the client follows
redirects. Browsers block calls from an `https://` page to an `http://` URL, so a frontend served over
HTTPS needs the HTTPS URL.

| Where | How | Default |
| --- | --- | --- |
| Web app, new mock | **HTTPS** in the last step | on |
| Web app, new template | **SSL enabled by default** | on |
| CLI | `mocklet mock create <har> --ssl-enabled=false` to turn it off | on |
| API | `ssl_enabled=false` to turn it off | on |

## Simulate failures

A mock returns what is in the recording, so you decide which request fails and how. There are three
ways to change the recorded answers, below. To break the connection itself (a reset, a hang, a cut or
slow body) or to fail only chosen calls, add [fault rules](/guides/testing/network-faults).

### Record the failure

The simplest way is to record the real API failing: an expired session, a validation error, an empty
search. The mock serves the error status and body as recorded. In the
[example recording](https://docs.mocklet.io/examples/coffee-shop.har), `GET /products/3` returns
`404`.

### Change the status in a template

To make an endpoint fail that succeeded when recorded:

1. Save the recording as a template, and open it on the **Templates** page.
2. Pick the entry, open **Response** and change `"status": 200` to `503`. Change the body too, if
   your app reads an error message from it.
3. Choose **Save as revision v2** and confirm.
4. Go back to **Templates** and choose **Spawn mock**.

![The template editor with the response of GET /products/1, status changed to 503](/screenshots/web/template-editor.webp)

The new mock returns `503` for that request and the recorded answers for everything else:

```sh
curl -s -w '\n%{http_code}\n' https://<mock-id>.mocklet.io/products/1
```

```text
{"id":1,"name":"Espresso cup","price":12.5,"in_stock":true}
503
```

Keep a separate template for the happy path: the web app spawns mocks from the current revision. See
[Manage templates](/guides/web/templates#edit-entries).

Scripts and AI assistants change one response in one call, without the editor:
`PATCH /api/v1/templates/{template_id}/entries/{index}`, or the MCP tool
`mocklet_patch_template_entry`. See [Change one response](/concepts/templates#change-one-response).

### Slow down one endpoint

To test a timeout or a loading spinner, raise the `time` of one entry in the **Raw JSON** tab of the
template editor, for example to `8000`. With latency emulation on, a mock spawned from that revision
waits about 8 seconds before it answers that request. Stay under the 9.5-second limit.

### Fail, then succeed

A request recorded several times is answered in turn: a [sequence](/concepts/sequences). Record, or
edit, a first response that fails and a second that succeeds, and the mock lets you test retries: the
first call gets `503`, the retry gets `200`. **Restart** on the page of the mock starts the sequence again.

## Errors from Mocklet itself

Some answers come from the runtime, not from the recording: `404 endpoint_not_found` for a request that
matches no recording, `410 mock_gone` after the mock expired, `429 too_many_requests` when too many
responses wait. They are listed in [Runtime behaviour](/reference/runtime#errors). Do not rely on them
to test your error handling; use a recorded failure instead.
