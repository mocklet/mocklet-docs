---
title: "Recording a good HAR"
description: "Record a HAR file in Chrome, Firefox or Safari that contains everything Mocklet needs."
type: guide
related: [/get-started/web, /concepts/redaction, /guides/cli/record]
---

# Recording a good HAR

A [HAR](/concepts/glossary#har) file is the input for every mock of recorded traffic. Mocklet can answer only what the file
recorded, so a good recording is one that has every request your app will send, with the full
responses, and nothing private.

If you use the [browser extension](/get-started/extension), it records for you and you can skip the
export steps below. The advice on what to record still applies.

## Before you record

- **Use a test account and test data.** The recording keeps what the API returned: names, emails,
  tokens. [Secret redaction](/concepts/redaction) replaces common secret fields, but it finds them by
  name and cannot catch everything.
- **Clear the network log** so the file starts with your scenario, not with whatever happened earlier.
- **Keep the log across page loads.** Otherwise a redirect or reload throws away what was recorded.
- **Disable the cache** in the developer tools, so the browser really sends requests instead of
  answering from its cache.

## Record in your browser

::: code-group

```text [Chrome and Edge]
1. Open DevTools (F12) and select the Network tab.
2. Turn on "Preserve log" and "Disable cache".
3. Click the clear button, then use your app.
4. Click the "Export HAR" button (a download arrow) in the Network toolbar.
```

```text [Firefox]
1. Open the developer tools (F12) and select the Network tab.
2. In the settings menu (gear icon), turn on "Persist Logs";
   tick "Disable Cache" in the toolbar.
3. Click the trash icon to clear the log, then use your app.
4. In the settings menu, choose "Save All As HAR".
```

```text [Safari]
1. Turn on the Develop menu: Safari → Settings → Advanced →
   "Show features for web developers".
2. Develop → Show Web Inspector, select the Network tab.
3. Turn on "Preserve Log", clear the log, then use your app.
4. Click "Export" in the Network toolbar.
```

:::

::: warning Chrome may leave out credentials
Recent Chrome versions export a "sanitized" HAR without cookies and `Authorization` headers unless you
allow sensitive data in the DevTools settings. That is usually what you want. Mocklet only checks
whether `Authorization` is present, so if your app sends one, a recording without it makes those
requests miss. In that case add an [ignore rule](/concepts/matching#ignore-rules) for `Authorization`.
:::

## What makes a recording work well

**Response bodies.** Each entry needs the response content. Browsers include it; some proxies and
tools record only headers, and a mock built from them has nothing useful to return.

**Every variant you need.** If your app polls an order until it is `shipped`, record the whole sequence.
Mocklet serves repeated requests in the order they were recorded and then starts over, unless the
mock uses `stick_last`; see [Response sequences](/concepts/sequences).

**The same requests your app sends later.** A request matches only if the method, path, query,
presence of `Authorization` and body are the same as recorded. Values that change on every call
(timestamps, one-time random values, request IDs) break matching. Either keep them out of the request, or add
[ignore rules](/concepts/matching#ignore-rules) for them after upload.

**Only the hosts you need.** Analytics, fonts and images add noise. You can deselect them after upload,
or select the `Fetch/XHR` filter (API calls only) in the Network tab before you export. If your app calls several API hosts, read
[Cross-domain mocks](/concepts/cross-domain).

**Not your mocks.** Requests to Mocklet mock URLs that ended up in the recording are skipped, with a
warning.

## Check the file before you use it

Upload it in the [web app](/get-started/web) and look at the list of endpoints, or validate it from the
terminal:

```sh
mocklet mock validate checkout.har
```

Validation reports how many entries were accepted and why others were not, without creating anything.
File size limits are on the [Limits](/reference/limits) page.
