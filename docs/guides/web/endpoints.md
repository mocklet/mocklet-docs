---
title: "Choose endpoints and hosts"
description: "Pick which recorded requests a mock serves, leave out hosts and noise, ignore volatile fields and test a request before you create the mock."
type: guide
prerequisites: [/guides/web/create-mock]
related: [/concepts/matching, /concepts/cross-domain, /guides/web/stats]
---

# Choose endpoints and hosts

After you upload a HAR, the wizard shows **Choose endpoints**. What you select here is what the
mock serves, or what a template stores. This step also decides which parts of a request have to match
the recording. Get it right and you avoid most misses later.

![The step Choose endpoints, with the Match tab of GET /products open](/screenshots/web/endpoint-match.webp)

## Read the list

Each row is one recorded request, or a group of requests with the same method and path:

- `GET /products · 1 entry · 1 endpoint · 1 variant` is one recorded request.
- `GET /orders/ord_1001 · 3 entries · 1 endpoint · 3 variants` is one request recorded three times
  with different answers. The mock returns them in turn: a [sequence](/concepts/sequences). Choose
  **Expand** to see the entries.

**Valid** means the entry can be served. Entries with a problem have a tag that names it. **Re-validate** checks the file again.

## Select what the mock serves

- Clear the box of a row to leave it out. **Continue with N entries** counts what
  is still selected.
- Type in **Filter by URL** to show only matching rows, for example `/api/`.
- **Resource types** hides whole kinds of requests: XHR, Doc, CSS, JS, Img, Font,
  Media, WS Upgrade and Other. All are on by default. When you mock an API, turn off everything but
  XHR to drop pages, scripts and images the browser recorded along the way.
- When the HAR has requests to more than one host, a bar above the list shows each host with the
  number of its selected requests, for example `api.example.com 5/5`. Click a host to leave out all its requests, and again to
  include them. Use it to drop analytics, fonts and other third parties.

Several hosts that belong to your app, such as `api.example.com` and `auth.example.com`, can each get
their own mock. Turn on **Cross-domain mode** when you create the mock; see
[Cross-domain mocks](/concepts/cross-domain).

## Look at one entry

Choose a row to open its details on the right: the full URL with **Copy URL**, the recorded status, and
the **In mock** switch, which leaves just this entry out. The details have three tabs:

- **Match** shows what a live request needs in order to get this response.
- **Inspect** shows whether the entry is valid, and the warnings about it.
- **Response** shows the recorded answer: its body and its headers.

## Make the mock ignore volatile fields

**Match** starts with a summary such as:

> A request matches this entry when it has `GET` `/products` `?page=1` `Authorization: absent`
> · 4 compared · 0 ignored

Below it, each field of the [request key](/concepts/matching#the-request-key) is listed with its
recorded value and a **Compare** / **Ignore** switch. The method is always compared, and the path unless you
set a [path pattern](/concepts/matching#path-patterns).

Choose **Ignore** for a field that changes on every call: a timestamp, a nonce, a cache-busting
parameter. The summary changes at once, for example to `3 compared · 1 ignored`, and the mock no longer
looks at that field. With `page` ignored on `GET /products`, both `/products?page=2` and `/products`
get the recorded first page.

The app helps you find these fields:

- When a field has another value in every recorded request, a message above the list names it. If the name makes clear that
  the field is new in each request, such as `timestamp` or `nonce`, **Ignore … in all entries** adds the rule for all of them. For
  any other field, **Show an entry** opens one, so that you can decide.
- Fields whose value is a timestamp or a UUID that changes between recorded requests are marked, with
  an **Ignore suggestion**.
- For an entry with several recordings, you choose whether the rule applies to **This entry**, the
  **Whole group**, or **All entries with this field**.

Fields inside of an object or a list go into **Ignored JSON fields**, for example `alerts[].startsAt, meta.request_id`.
See [Nested JSON fields](/concepts/matching#nested-json-fields). JSON bodies are compared
[by their meaning](/concepts/matching#json-bodies); **Compare the exact bytes of the JSON body** turns that off for an
entry without other rules about the body.

When only a few fields select the response, fill in **Compare only these fields**, for example
`json.order.country, query.page`. Nothing else in the query and the body is compared, so this rule takes the place of
the rules that ignore parts of them. See [Compare only chosen fields](/concepts/matching#chosen-fields).

When an answer depends on an earlier request, choose that request in **Answer only after**: `GET /order` shows `paid` only
after `POST /pay`. See [Mocks that keep state](/guides/testing/state).

When a range or a combination of values selects the response, write a condition in **Answer only when**, for example
`request.json.amount > 1000`. See [Responses by condition](/guides/testing/conditions).

For a webhook or a log collector that gives the same answer whatever it is sent, turn on
**Accept any body**: the request body is no longer compared, and entries that do compare it are tried first.
The switch is not shown for `GET` and `HEAD` entries without a body.

When the path itself contains a changing id, fill in **Path pattern**, for example `/orders/*`. The entry then
answers every path that the pattern matches. See [Path patterns](/concepts/matching#path-patterns).

Ignore rules are saved with the mock or the template. The rules themselves are explained in
[Request matching](/concepts/matching#ignore-rules).

::: tip When two entries look the same
If two entries become identical after you ignore a field, they turn into a sequence and are answered in
turn. The match pane shows this as **Same key as #2 → rotation**, naming the other entries.
:::

## Test a request before you create the mock

**Test a request** checks a request against the selected entries without creating anything. Paste a
`curl` command, for example one copied from your browser's DevTools with **Copy as cURL**, or a HAR
entry in JSON. The result is one of:

| Result | Meaning |
| --- | --- |
| **Matches #N** | Entry N would answer |
| **Won’t match #N — 2 differences** | The closest entry, and the fields that differ |
| **No matching endpoint** | No selected entry has this path, or none has this method for it; the message says which |

From the result you can **Ignore field in entry** for a differing field, **Exclude entry**, or
**Add as a new entry**, which adds the request with an empty `200` response for you to fill in later.

## Next

Choose **Continue with N entries**. In the last step you [create the mock](/guides/web/create-mock#_4-create-the-mock), or keep
the selection and its rules [as a template](/guides/web/templates).
