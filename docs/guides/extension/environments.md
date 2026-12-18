---
title: "Environment profiles"
description: "Replay a scenario recorded on one environment on another one: how the extension maps recorded addresses to the tab's environment and remembers the mapping."
type: guide
prerequisites: [/guides/extension/replay]
related: [/guides/extension/capture, /concepts/cross-domain]
---

# Environment profiles

A scenario is recorded on one environment, but you often want it on another: recorded on `stage-1`,
replayed on `stage-2`, on a review app, or on `localhost`. The recording names its hosts, such as
`https://shop.stage-1.example.test` and `https://api.stage-1.example.test`. Before replay, the
extension needs to know which hosts of the current environment stand for them. That mapping is an
environment profile.

## When the extension asks

When you start a scenario with **Replay on this tab**, the extension compares the hosts in the
recording with the tab's address:

- **Same environment.** The tab's address is one of the recorded ones: the scenario starts at once.
- **Saved mapping.** You confirmed a mapping for every recorded address on this environment before:
  the scenario starts at once.
- **Another environment.** The panel shows:

  > This scenario was recorded on another environment. Check where its addresses should point.

  It lists each recorded address with **Live address for** it.

## Check the suggestions

The extension suggests a live address for each recorded one, from the tab's address: it takes the
one part of the host name that differs. On `https://shop.stage-2.example.test`, a recording from
`stage-1` gets:

| Recorded address | Suggested live address |
| --- | --- |
| `https://shop.stage-1.example.test` | `https://shop.stage-2.example.test` |
| `https://api.stage-1.example.test` | `https://api.stage-2.example.test` |

![The replay panel asking where the stage-1 addresses should point on stage-2, with Cancel, Edit and Save and start](/screenshots/extension/environment-mapping.webp)

A suggestion is marked **Suggested from the tab address**. When the extension cannot suggest one, the
row says **not found — choose**. Choose **Edit** and enter the address, such as
`https://api.example.test`, scheme included and without a path.

Then choose **Save and start**. The scenario starts, and the mapping is saved for this environment.

## Where profiles are kept

- A profile belongs to the address of the tab you start from: `https://shop.stage-2.example.test`
  has one, `http://localhost:3000` another.
- It is saved in the extension's storage on this browser only. It is not synced to your account or
  shared with your workspace.
- Later scenarios started on the same environment use it without asking. A scenario with a host the
  profile does not cover asks again, with the saved addresses already filled in.
- There is no list of profiles to edit. Removing the extension removes them.

## Tips

- Record on the environment whose host names follow your naming pattern most closely, so the
  suggestions are right on the others.
- Every host in the template needs a live address before the scenario can start. For a host that is
  the same on every environment, such as a CDN or a payment provider, enter the recorded address
  itself. Hosts you left out of the template are not mapped: their requests go to the real backend.
- Profiles affect only replay. A mock created in the web app or with the CLI keeps answering at its
  own `*.mocklet.io` URL.
