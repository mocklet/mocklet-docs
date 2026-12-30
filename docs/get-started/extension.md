---
title: "Quick start: browser extension"
description: "Install the browser extension, capture traffic and turn it into a mock without exporting files."
type: tutorial
related: [/guides/extension/capture, /guides/extension/replay]
---

# Quick start: browser extension

The Mocklet extension records the requests a web page makes, right in your browser's developer tools.
You do not need to export a [HAR](/concepts/glossary#har) file. In this tutorial you install it, record a
page and turn the recording into a [mock](/concepts/mocks).

## 1. Install

| Browser | Get it from |
| --- | --- |
| Firefox | [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/mocklet) |
| Chrome and other Chromium browsers | [Chrome Web Store](https://chromewebstore.google.com/detail/mocklet-devtools/pibicfgebccefeabinonmjdnifggffno) |

The extension is called **Mocklet DevTools**. See [Install](/guides/extension/install) for details on
permissions.

## 2. Open the Mocklet panel

1. Open the page whose API you want to mock.
2. Open the developer tools (<kbd>F12</kbd>, or <kbd>Cmd</kbd>+<kbd>Option</kbd>+<kbd>I</kbd> on macOS).
3. Select the **Mocklet** tab. If you do not see it, look under the `»` menu of the tab bar.
4. Sign in with email or Google, as in the [web app](/get-started/web#_2-sign-in).

## 3. Record

Recording a page where you are signed in with a real account? Read
[Secrets in recordings](#secrets-in-recordings) first.

1. Choose **Start Recording**. The button changes to **Recording... Stop**.
2. Use the page: click through the screens whose requests you need. Reload the page if the requests
   happen on load.
3. Choose **Recording... Stop**.

**Captured: N** counts the recorded requests as you go.

::: tip Record only what you need
The recording can include analytics, fonts and images along with the API calls. You can leave them out in
the next step, but a short, focused recording is easier to work with. See
[Capture traffic](/guides/extension/capture).
:::

## 4. Choose endpoints and create the mock

1. Choose **Continue in Mocklet**. The recording opens in the [web app](https://app.mocklet.io/) on
   **Choose endpoints**.

   ![The step Choose endpoints](/screenshots/web/choose-endpoints.webp)

2. Clear the endpoints you do not want, for example third-party analytics.
3. Choose **Continue with N entries**.
4. Pick a **Lifetime** and choose **Create mock**.

The page of the new mock opens, with its URL at the top. Call it like any API:

```sh
curl https://<mock-id>.mocklet.io/<recorded-path>   # your mock URL and a path from the recording
```

The mock answers recorded requests with the recorded responses. Anything else gets
`404 endpoint_not_found`.

To keep the recording as a file instead, choose **Download HAR** in the Mocklet panel.

## Secrets in recordings

A recording made while you are signed in to a site contains your session cookies and tokens. By
default the extension keeps them. Before you record a real account, turn on
**Settings → Privacy → Redact secrets before upload** in the panel. See
[Secret redaction](/concepts/redaction).

## Next steps

- Keep the recording as a template, to spawn mocks and replay it later: [Save as template](/guides/extension/save-template).
- Play a recording back on the live site, without changing its code:
  [Replay on a live site](/guides/extension/replay).
- Learn the recording options: [Capture traffic](/guides/extension/capture).
