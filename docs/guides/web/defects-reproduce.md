---
title: "Reproduce a defect"
description: "Start the mocks of a defect in the cloud or on your machine with the CLI, and send its HTTP calls to your service."
type: guide
prerequisites: [/get-started/cli]
related: [/guides/web/defects-create, /guides/web/defects-export, /guides/testing/network-faults, /reference/cli/]
---

# Reproduce a defect

A [defect](/guides/web/defects-create) that somebody shared with you has the mocks and the HTTP calls that show the bug. You
need the affected version of the service on your machine, and an account to start the mocks.

![The page of a defect with the description, a mock for the cloud and a mock that runs only locally](/screenshots/web/defect-page.webp)

## 1. Start the mocks

### In the cloud

Choose **Spawn Mock** in a step, or **Run all mocks**. The step shows the address of the mock and when it expires. The mock is yours: it
counts towards your limits, and **Stop** deletes it.

A mock marked **Runs locally only** cannot run in the cloud. Use the CLI for it.

### On your machine

`mocklet defect run` needs CLI v0.24.0 or later. Copy the command from the page, or pass the link of the
defect:

```bash
mocklet auth login
DEFECT_URL=https://app.mocklet.io/defects/YOUR-DEFECT-ID
mocklet defect run "$DEFECT_URL"
```

It starts all mocks of the defect with their matching and fault rules and prints their addresses:

```bash
export PAYMENTS_URL=http://127.0.0.1:8081
export KEYS_URL=https://127.0.0.1:8082
```

The mocks run until <kbd>Ctrl</kbd>+<kbd>C</kbd>.

| Flag | Effect |
| --- | --- |
| `--only payments` | Starts only this mock. Can be repeated |
| `--listen 127.0.0.1:9000` | The address of the first mock; the others get the next ports |
| `--env-file mocks.env` | Writes the `export` lines to a file, for `source mocks.env` in another terminal |
| `--tls` | Serves HTTPS |
| `--cloud` | Starts the mocks in Mocklet Cloud where that is possible, the others here |

A mock that fails the TLS handshake uses HTTPS without `--tls`. Its certificate comes from the local CA of
[`mocklet record`](/guides/cli/record); `mocklet record ca export` prints that CA, so that your service can trust it.

If the defect has a password, the CLI asks for it. In a script, set `MOCKLET_DEFECT_PASSWORD` or use `--password-stdin`.

## 2. Point your service at the mocks

The step says which setting it is. Start the service with the addresses, for example:

```bash
PAYMENTS_BASE_URL="$PAYMENTS_URL" docker run -e PAYMENTS_BASE_URL --network host acme/shop:4.2.0
```

## 3. Send the calls

Enter the address of your service in **Service address**. Every command on the page uses it; nothing is sent from the browser.
Choose **Copy curl**, run the command, and compare the answer with **Expected** and **Actual**. If the command reads its body from
`body.txt`, choose **Download body.txt** first and run the command in the folder of that file.

## Find a defect to try

[The public catalog](https://app.mocklet.io/defects/catalog) lists bugs that everybody can reproduce. You can read them without an
account.

If a page shows something that should not be public, choose **Report**. The report goes to the administrators of
Mocklet, not to the page of the defect. On a self-hosted server these are the administrators of that server, who can be the authors of
the defect too: do not repeat the secret in your report.

## Removed values

A value shown as `[REDACTED]` was removed before the defect was saved. Use one that is valid for your service.
