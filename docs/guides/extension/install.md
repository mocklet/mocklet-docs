---
title: "Install"
description: "Install the Mocklet DevTools extension in Chrome, Edge or Firefox, sign in, and see which permissions it asks for and why."
type: guide
related: [/get-started/extension, /guides/extension/capture, /guides/extension/replay]
---

# Install the extension

The **Mocklet DevTools** extension adds two things to your browser:

- a **Mocklet** tab in the developer tools, which records the requests a page makes;
- a toolbar button whose menu lists your active mocks and starts [replay](/guides/extension/replay)
  on the current tab.

## Install

| Browser | Store | Notes |
| --- | --- | --- |
| Chrome, and other Chromium browsers | [Chrome Web Store](https://chromewebstore.google.com/detail/mocklet-devtools/pibicfgebccefeabinonmjdnifggffno) | Tested in Chrome. Edge and other Chromium browsers can install it from the same store, but are not tested yet |
| Firefox | [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/mocklet) | Firefox 140 or later |

After installing, pin the extension to the toolbar so its button is always visible.

## Sign in

Sign in once; the developer tools panel and the toolbar menu share the session.

1. Open the developer tools on any page (<kbd>F12</kbd>, or <kbd>Cmd</kbd>+<kbd>Option</kbd>+<kbd>I</kbd>
   on macOS) and select the **Mocklet** tab. It may be under the `»` menu of the tab bar.
2. Choose **Sign in with email** or **Sign in with Google**. Use the same account as in the
   [web app](https://app.mocklet.io/).

The toolbar menu then shows your account and your active mocks:

![The toolbar menu of the extension, signed in, with three active mocks](/screenshots/extension/popup.webp)

**Sign out** in the toolbar menu signs the extension out.

## Permissions

The extension asks for only what recording and replay need. Access to the sites you test is asked for
when you first use **Replay on this tab**, not at install.

| Permission | Why |
| --- | --- |
| Storage | Keep your session, settings and [environment mappings](/guides/extension/environments) |
| Scripting, active tab | Show the replay panel on the tab you choose |
| Access to `mocklet.io` | Talk to the Mocklet API |
| Access to `*.mocklet.io` | Reach your mocks during replay. Chrome grants it at install; Firefox asks on the first replay |
| Debugger (Chrome and Chromium browsers) | Answer the page's requests from a mock during replay. It is attached only while replay runs, and the browser shows a bar saying so |
| Web requests (Firefox) | Block writes that have no recording during replay |
| Browsing data, optional | [Clean start](/guides/extension/replay#clean-start): clear a test site's cookies and storage before a scenario |
| Access to a site, optional | Replay on that site |

Recording does not need extra permissions: it reads the requests that the developer tools already
show for the tab. Nothing is recorded unless the developer tools are open on the tab and you choose
**Start Recording**.

## Update

Both stores update the extension automatically. The version is shown on the extension's page in
your browser's extension settings.

## Next

- Record a page: [Capture traffic](/guides/extension/capture).
- Play a recording back on a live site: [Replay on a live site](/guides/extension/replay).
