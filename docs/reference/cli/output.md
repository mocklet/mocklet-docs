---
title: "CLI output and exit codes"
description: "CLI output formats and exit codes for scripts and CI."
type: reference
prerequisites: [/reference/cli/]
related: [/integrations/ci]
---

# CLI output and exit codes

The `mocklet` CLI is built to be scripted. Its output streams, formats and exit codes are stable: a
script that relies on them keeps working across releases.

## Streams

- Results go to standard output.
- Diagnostics and errors go to standard error.
- Machine-readable output (`--output json`) is printed only to standard output, so
  `mocklet ... --output json | jq` never sees an error message.

## Output formats

Choose a format with `--output` or `MOCKLET_OUTPUT`:

| Format | Use it for |
| --- | --- |
| `human` (default) | Reading in a terminal: one summary line or a short report |
| `json` | Scripts: one JSON object on standard output |
| `table` | Lists such as `mock list` and `template list` |

Not every command supports every format. Asking for an unsupported one, such as `--output table` with
`auth login`, is a usage error (exit code `2`).

`--quiet` hides successful `human` and `table` output; errors still go to standard error. It does not
hide `json` output.

With [jq](https://jqlang.org/) you can pick fields from `json` output:

```sh
MOCK=$(mocklet mock create checkout.har --ttl-seconds 3600 --ssl-enabled --output json | jq -r .base_url)
```

## Exit codes

| Code | Meaning | HTTP status |
| --- | --- | --- |
| `0` | Success | |
| `1` | Any other failure | Statuses not listed here |
| `2` | Usage error: unknown flag, missing argument, flags that exclude each other, unsupported `--output` | |
| `3` | Drift detected, by `mocklet drift check` only; the report is on standard output | |
| `10` | Authentication error: no token, invalid or expired token, missing permission | `401`, `403` |
| `11` | Invalid input, including an empty `--stdin` or `--password-stdin` | `400`, `409`, `413`, `422` |
| `12` | Not found | `404` |
| `13` | Network failure: timeout, DNS, connection refused or reset | `408` |
| `14` | Server error or rate limit | `429`, `5xx` |

A pipeline step can react to each case. Here `response.json` is a live response body saved by an
earlier step, `TEMPLATE_ID` holds a template ID, and `MOCKLET_TOKEN` a service token, because
`--template` reads the template from your account:

```sh
mocklet drift check --template "$TEMPLATE_ID" --method GET --url /users/1 --actual response.json
case $? in
  0) echo "no drift" ;;
  3) echo "the API changed"; exit 1 ;;
  10) echo "check MOCKLET_TOKEN"; exit 1 ;;
  13|14) echo "Mocklet unreachable, retry later"; exit 1 ;;
  *) exit 1 ;;
esac
```

## Secrets in output

Commands that create a secret print it only when you ask. `mocklet auth service-token issue` requires
`--show-token` to print the new token, and `--token-only` prints the token alone so you can pipe it
into a secret store. `mocklet auth token set --stdin` and `auth login` never print the token.
