---
title: "Troubleshooting"
description: "Fixes for common problems with uploads, matching, the extension and the CLI."
type: guide
related: [/help/faq, /help/support]
---

# Troubleshooting

Find the symptom, then the fix. If nothing here helps, see [Support](/help/support) for what to include
in a report.

## Uploads

**The upload is rejected as too large.** A HAR upload can be up to 100 MB. Most of that is usually
images, fonts and scripts. Select the `Fetch/XHR` filter in the browser's Network tab before you
export, or record again with only the pages you need. See [Limits](/reference/limits).

**Some entries were skipped.** Check what was accepted before you create anything:

```sh
mocklet mock validate checkout.har
```

The output gives the number of accepted entries and the reason for each skipped one. Requests to
Mocklet mock URLs are always skipped, so a recording of a mock does not become a mock of a mock.

**The mock returns empty bodies.** The recording has no response content. Browsers include it; some
proxies and tools record only headers. Record in the browser, or turn on body capture in your tool. See
[Record a HAR file](/get-started/recording-har).

## Requests that miss

A request that matches nothing gets `404 endpoint_not_found`, and the mock keeps it with the reason.
Open the mock's [stats](/guides/web/stats) and choose **Inspect miss** to see how it differs from the
closest recorded request. Stats can take up to 5 seconds to show a new request.

| Reason | Likely cause | Fix |
| --- | --- | --- |
| Endpoint not found | The path was never recorded, or the app calls another base path | Record the call, or fix the base URL (for example a missing `/api` prefix) |
| Method mismatch | The path was recorded with another method, often `GET` versus `POST` | Record the call with the method the app uses |
| Query parameter values differ | A timestamp, page number or cache buster in the query | [Ignore the parameter](/concepts/matching#ignore-rules), or record each value |
| Query parameters missing or extra | The app adds or drops a parameter | Ignore the parameter, or record the request as the app sends it |
| Header mismatch | `Authorization` was sent in one and not the other | Ignore `Authorization`, or record with the same sign-in state |
| Request JSON body mismatch | A volatile field such as a request ID or a time | Ignore that body field, [also inside objects and lists](/concepts/matching#nested-json-fields) |
| A field of `match_on` differs or is missing | No entry was recorded with this value | Record a request with the value, or [compare fewer fields](/concepts/matching#chosen-fields) |
| The entry that has to answer first has not answered yet | The entry has [`after`](/guides/testing/state), and the other request did not come in this session | Send it first, with the same `X-Mocklet-Session` |
| The condition of the entry is not true | The entry has [`when`](/guides/testing/conditions). A comparison with a missing field is not true either | Change the condition, or add an entry without one for all other requests |
| JSON body formatting differs | Only key order, spaces or the spelling of a value differ | The entry has `exact_body`: remove it. A mock from before December 25, 2026 compares bytes: create it again |

**Every request with `Authorization` misses.** Recent Chrome versions export HAR files without
`Authorization` headers and cookies unless you allow sensitive data in DevTools. If your app sends the
header, add an ignore rule for it. See [Record a HAR file](/get-started/recording-har).

**`GET /health` returns `{"status":"ok"}` instead of the recorded response.** The runtime answers
`/health` itself only when no recording matches. Check that the HAR has a `GET` or `HEAD /health` entry
and that it is not excluded from the mock. See [Runtime behaviour](/reference/runtime#reserved-path).

**Repeated requests return responses in an unexpected order.** Requests recorded more than once form a
[sequence](/concepts/sequences). Restart the mock to go back to the first response. When tests run in
parallel, give each one its own [session](/guides/testing/parallel-sessions).

## Errors from a mock URL

| Status and code | Meaning | What to do |
| --- | --- | --- |
| `410 mock_gone` | The mock expired or was deleted | Create a new mock from the HAR or template. Extend mocks you still need before they expire |
| `404 mock_not_found` | No mock has this ID | Check the URL. A copied ID may be cut short |
| `400 invalid_session_header` | `X-Mocklet-Session` is not 1 to 64 letters, digits, `_` or `-` | Fix the value your tests send |
| `429 too_many_sessions` | A mock with the rule [`after`](/guides/testing/state) has no room for a new session | Reuse sessions, or restart the mock |
| `429 too_many_requests` | Too many slow responses at once with latency emulation on, or too many large or compressed bodies at once | Lower the parallelism; for slow responses, you can also turn latency emulation off; for large or compressed bodies, try again after the time in `Retry-After` |
| `413 condition_too_complex` | The [conditions](/guides/testing/conditions#limits) take too long, or need a JSON body above 1 MiB | Use shorter conditions or smaller bodies |
| `413 request_too_complex` | The body has too many JSON values or form fields | Send [smaller bodies](/concepts/matching#large-bodies), or replay with the CLI |

**The browser reports a CORS error.** Mocks allow every origin, so the cause is usually elsewhere:

- The page calls an `http://` mock URL. Plain HTTP is redirected to HTTPS, and browsers do not follow a
  redirect from a preflight request. Use the `https://` URL.
- The request missed. The `404` is real; check the stats as above.
- The page sends a custom header outside `Content-Type`, `Authorization` and `X-Mocklet-Session`, which
  the preflight does not allow.

See [Runtime behaviour](/reference/runtime#cors) and the guide for
[front-end development](/guides/testing/frontend).

## Browser extension

**Nothing is recorded.** Recording reads the requests that DevTools shows for the tab. Open DevTools on
the tab, select the **Mocklet** panel and choose **Start Recording** before you use the app. Requests
made before that are not in the recording.

**The Mocklet panel is missing in DevTools.** Close DevTools and open it again after installing or
updating the extension.

**A flow that worked while recording fails in replay.** The flow may depend on a session cookie or token
that redaction replaced. Record again with redaction off and a test account. See
[Secret redaction](/concepts/redaction).

**Replay says the mock expired or was deleted.** Requests go to the real backend. Choose ■, then ▶ to
spawn a new mock.

**In Chrome, requests reach the real backend during replay.** Someone chose **Cancel** on the debugging
bar, which stops interception. The toolbar button shows **!**. Choose **Reconnect** in the panel, or ■.

**In Firefox, images or page loads are not replayed.** Firefox replay answers only `fetch` and
`XMLHttpRequest`. Other reads go to the real backend and writes are blocked. See
[Chrome and Firefox](/guides/extension/replay#chrome-and-firefox).

## CLI

**Commands fail with exit code 10.** The token is missing, invalid, expired or lacks permission. A
sign-in with `mocklet auth login` lasts 24 hours, so sign in again. Check which token is used: the
`--token` flag comes first, then `MOCKLET_TOKEN`, then the saved sign-in. A stale `MOCKLET_TOKEN` in your
shell overrides a fresh sign-in. See [CLI](/integrations/cli#sign-in-and-store-the-token) and
[Output and exit codes](/reference/cli/output).

**A mock or template is missing from a list.** `mocklet auth whoami` shows which account you are signed
in as. Pass `--workspace` to `mocklet mock list` and `mocklet template list` to list what a workspace
owns. Lists show 20 items by default; raise `--limit` to see more.

**Commands reach Mocklet Cloud instead of your server.** Point the CLI at a self-hosted server with a
profile or with `MOCKLET_API_BASE_URL` and `MOCKLET_AUTH_BASE_URL`. See
[Self-hosted servers](/integrations/cli#self-hosted-servers).

For problems with a self-hosted installation, see
[Self-hosting troubleshooting](/self-hosting/troubleshooting).
