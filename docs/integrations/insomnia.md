---
title: "Insomnia"
description: "Check Insomnia responses for API drift against a recorded HAR file or a Mocklet template with the Mocklet Drift plugin."
type: integration
related: [/concepts/drift, /integrations/ci, /concepts/templates, /integrations/]
---

# Insomnia

The Mocklet Drift plugin for [Insomnia](https://insomnia.rest/) checks every response of the requests
you choose against a baseline and tells you when the API changed shape. The baseline is a
[HAR](/concepts/glossary#har) file recorded from the same API, or a Mocklet
[template](/concepts/templates). Responses that match stay silent; a [drift](/concepts/drift)
opens a dialog with the changed JSON paths:

```text
DRIFT DETECTED
endpoint: GET /users/1
- response.body.id: expected integer
+ response.body.id: actual string
+ response.body.email: missing
```

The plugin does not create mocks. To serve a recording, use the [CLI](/integrations/cli) or the
[web app](/get-started/web).

## Install

1. In Insomnia open **Preferences → Plugins**.
2. Enter `insomnia-plugin-mocklet` and click **Install Plugin**.

Nothing else is needed. On the first check the plugin downloads the Mocklet CLI release it was built
for into `~/.mocklet/insomnia/cli/<version>/` and verifies its SHA-256 checksum. Linux, macOS and
Windows on x64 and arm64 are supported. To use your own CLI build instead, start Insomnia with
`MOCKLET_CLI=/path/to/mocklet`.

## Check a request against a HAR file

1. Record the API: export a HAR from your browser's DevTools or the
   [Mocklet extension](/get-started/extension), or download one with
   `mocklet template export har <template-id> -o api.har`.
2. Right-click the request in the sidebar and choose **Mocklet: check drift against a HAR file**.
3. Enter the path to the HAR. `~` means your home folder.
4. Send the request. Nothing happens on a match; on drift a dialog shows the report.

A HAR may hold many endpoints. Each request is compared with the recordings of the same method,
path and query; the host is ignored, so a production recording can check a staging response. The
expected shape is inferred from every recording of the endpoint, so optional fields and values that
vary do not raise false alarms.

To stop, right-click the request and choose **Mocklet: stop drift check**.

## Check a whole folder

Right-click a folder and choose **Mocklet: check folder against a HAR file** or
**Mocklet: check folder against a template**. Every request in it uses that baseline.
**Mocklet: stop drift checks in folder** removes it.

## Check against a template

A template baseline uses the template's current [revision](/concepts/glossary#revision), so the team
checks against one shared recording that you update in one place.

1. Give the plugin your Mocklet credentials, in one of two ways:
   - sign in once with the [CLI](/integrations/cli), installed separately: `mocklet auth login`; or
   - open the collection menu, choose **Mocklet: settings**, and paste a
     [service token](/reference/api/auth#service-tokens). Leave the field empty to use the CLI
     sign-in.
2. Right-click the request and choose **Mocklet: check drift against a template**.
3. Enter the template ID. `mocklet template list` shows the IDs of your templates.

For a [self-hosted](/self-hosting/) server, set its API URL in **Mocklet: settings**. Left empty, the
plugin uses `https://api.mocklet.io`. Settings are kept in Insomnia's plugin storage on this computer.

## Configure with headers

A baseline can live in the request itself instead of the menu. Headers are kept with the request
(including Git Sync), work with environment variables, and override the menu setting. The plugin
removes them before the request is sent.

| Header | Value |
| --- | --- |
| `X-Mocklet-Baseline` | Path to a HAR file, for example `{{ mocklet_har }}`. |
| `X-Mocklet-Template` | A Mocklet template ID. |
| `X-Mocklet-Drift-Timeout-Ms` | Check timeout in ms, from 1 to 300000. Default `30000`. |

## How it works

After a response arrives, the plugin runs the CLI without a shell and passes the body on standard
input:

```text
mocklet drift check --baseline FILE | --template ID --actual - \
  --method METHOD --url URL --status STATUS
```

Exit code `0` is a match, `3` is drift, anything else is an error shown in a dialog. The command is
the same one you can run in a pipeline, so a drift found in Insomnia becomes a CI check unchanged.
See [CI/CD](/integrations/ci#check-for-drift).
