---
title: "Capture traffic"
description: "Record the requests a page makes with the Mocklet DevTools panel, keep the recording focused, decide about secrets, and hand it to the web app or save it as a HAR file."
type: guide
prerequisites: [/guides/extension/install]
related: [/guides/extension/save-template, /concepts/redaction, /guides/web/endpoints]
---

# Capture traffic

The **Mocklet** tab in the developer tools records the requests of the inspected page as the browser's
**Network** panel sees them. You do not need to export a
[HAR file](/concepts/glossary#har) by hand.

## Before you record

- **Decide about secrets.** While you are signed in to a site, its requests carry your session
  cookies and tokens, and responses may carry personal data. The extension keeps them by default, so
  that flows which depend on them replay correctly. To replace them with `[REDACTED]`, open
  **Settings** in the Mocklet panel and turn on **Privacy → Redact secrets before upload**. Use a test
  account either way. See [Secret redaction](/concepts/redaction).
- **Start from a known state.** A mock answers with exactly what you record. Sign in, reset test
  data and pick the screen you want to start from before you start recording.

## Record

1. Open the page and its developer tools, and select the **Mocklet** tab.
2. Choose **Start Recording**. The button changes to **Recording... Stop**.
3. Use the page. Reload it if the requests you need happen while the page loads. **Captured: N**
   counts what was recorded so far.
4. Choose **Recording... Stop**.

![The Mocklet tab while recording: Recording... Stop, Captured: 7 requests · 5 endpoints](/screenshots/extension/recording.webp)

**Clear** empties the recording so you can start again.

The panel records only while the developer tools stay open on that tab. If nothing arrives within a
few seconds, the panel shows **No events detected?**: open the browser's **Network** panel once, then
go back to the **Mocklet** tab. Some browsers start collecting requests only after that.

## What is recorded

- Every request that finished, with its response: API calls, the page itself, scripts, styles,
  images and fonts. You can leave the noise out in the next step.
- Requests that failed at the network level are skipped. So are successful responses whose body the
  browser could not read.
- Text bodies (JSON, HTML, XML, JavaScript, plain text, forms) are kept whole. Other bodies larger
  than 512 KiB, such as big images, are stored empty, marked **Truncated: Body too large**.
- With redaction off, headers such as `Authorization` and `Cookie` are kept as sent.

::: tip Keep it short
Record one flow at a time: "sign in and open the order list", not a whole afternoon of browsing. A
short recording is easier to review, gives fewer unwanted [sequences](/concepts/sequences), and
makes a better [template](/concepts/templates) to replay.
:::

## Continue in the web app

Choose **Continue in Mocklet**. The recording opens in the web app on **Choose endpoints to mock**,
the same page you get after uploading a HAR. There you:

- leave out hosts and resource types you do not need, such as analytics and images;
- set ignore rules for fields that change on every call;
- choose **Create Mock** or **Save as Template**.

All of this is in [Choose endpoints and hosts](/guides/web/endpoints) and
[Create a mock from a HAR](/guides/web/create-mock).

## Save the recording as a file

**Download HAR** saves the recording as a HAR file. Use it to:

- keep the recording in a repository, for the [CLI](/integrations/cli) or a
  [drift check](/guides/testing/drift-ci);
- upload it later on the web app's **Upload HAR** page;
- add it to an existing template as a new revision; see
  [Save as template](/guides/extension/save-template#update-an-existing-template).

When the extension is connected to a server other than Mocklet Cloud, the button reads
**Open Mocklet** and the panel asks you to use **Download HAR** and import the file in that server's
web app.
