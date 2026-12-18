---
title: "From Postman mock servers"
description: "Move from Postman mock servers to Mocklet: record the behaviour your clients rely on as HAR, check parity, and switch the base URL safely."
type: guide
related: [/guides/web/create-mock, /guides/web/export, /concepts/matching]
---

# From Postman mock servers

A Postman mock server answers from the examples saved in a collection, picked by method and path.
A Mocklet [mock](/concepts/mocks) answers from recorded traffic: a [HAR](/concepts/glossary#har)
file of real requests and responses. This guide moves the behaviour your clients rely on, not the
Postman workspace itself.

::: warning Collections are not imported as mocks
Mocklet does not build a mock from a Postman collection. Record the calls as HAR instead. Keep the
collection and its environments as a reference until the switch is done.
:::

## How the concepts map

| Postman | Mocklet | What to do |
| --- | --- | --- |
| Saved example | A recorded request and response | Call the real API and record it |
| Several examples for one request | A [sequence](/concepts/sequences), or several requests that differ in query or body | Record each case |
| Mock server URL | The mock URL, `https://<mock-id>.mocklet.io` | Change the client's base URL |
| Matching on body, query and headers | The [request key](/concepts/matching#the-request-key) and [ignore rules](/concepts/matching#ignore-rules) | Ignore fields that change on every call |
| Collection and environment variables | Not imported | Keep values in the client or CI secrets |
| Pre-request scripts and tests | Not run | Move assertions into the client's tests |
| Private mock API key | The mock URL needs no key; management needs a [service token](/guides/teams/service-tokens) | Anyone with the URL can call the mock: keep secrets out of the recording |

## 1. List what clients depend on

Write down every method, path and status your clients call on the Postman mock, including the error
examples: validation errors, `401`, `404`. That list is your checklist for recording and for the
parity check.

## 2. Record the behaviour

Use a development or sandbox API with test accounts, never a production session.

- From a web app: record with the [browser extension](/guides/extension/capture) while you use the
  screens that make these calls.
- From any other client: run the requests through a tool that saves HAR, such as the browser's
  developer tools or a proxy, or [record a HAR](/get-started/recording-har) another way.

Record the error cases too. A mock answers only what was recorded: an example that existed in
Postman but was never recorded gets `404 endpoint_not_found` from the mock.

## 3. Decide about secrets

Recordings contain the tokens and cookies of the account you used. Turn on
**Redact secrets before upload** in the extension or web app settings to replace them with
`[REDACTED]`, or remove them from the file yourself. Check the result before you share the mock URL: anyone who
has it can read the recorded responses. See [Secret redaction](/concepts/redaction).

## 4. Create the mock

Upload the HAR in the [web app](/guides/web/create-mock), choose the endpoints, and add ignore rules
for values that change on every call, such as timestamps and request IDs. Save it as a
[template](/concepts/templates) if you will need fresh mocks later, for example in CI.

## 5. Check parity

Point the client's tests at the new mock URL in one non-production environment, keeping the Postman
URL at hand. Compare status codes, bodies and the headers the client reads. Misses show up in
the mock's [stats](/guides/web/stats) with the reason and the field that differs.

## 6. Switch

Change the base URL in the remaining environments, run the client tests, then delete the Postman
mock server and revoke any Postman API key that was used only for a private mock.

## Keep a collection for exploring

Teams that browse the API in Postman can keep doing so: export a Postman collection from the template
with **⋮ → Postman** on the **Templates** page. See
[Export to HAR, Postman, OpenAPI](/guides/web/export).

## Checklist

- Every request and status on the list was recorded.
- The recording has no live credentials or personal data you did not mean to keep.
- Client tests pass against the Mocklet URL.
- The Postman mock and its API key are retired.
