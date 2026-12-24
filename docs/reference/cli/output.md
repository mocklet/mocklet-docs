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
  `mocklet ... --output json | jq` never sees an error message. One exception: `mocklet record` and
  `mocklet replay` that run a command leave standard output to that command and print their summary to
  standard error, as one line. Look for the line that starts with `{"received":` or, with `--config`,
  `{"upstreams":`: an error message can follow it.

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
MOCK=$(mocklet mock create checkout.har --ttl-seconds 3600 --output json | jq -r .base_url)
```

## Exit codes

| Code | Meaning | HTTP status |
| --- | --- | --- |
| `0` | Success | |
| `1` | Any other failure | Statuses not listed here |
| `2` | Usage error: unknown flag, missing argument, flags that exclude each other, unsupported `--output` | |
| `3` | Drift detected, by `mocklet drift check` only; the report is on standard output | |
| `4` | A request was missed, by `mocklet replay --on-miss strict` only (the default); see [Replay a recording](/guides/cli/replay#on-miss) | |
| `5` | A fault rule never fired (or, with `--control`, none was set), by `--require-faults` of `mocklet replay` and `mocklet mock serve` only (CLI v0.15.0 or later) | |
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

`mocklet record` and `mocklet replay` that run a command return the command's exit code when they have
nothing to report themselves.

## Summary of `mocklet replay` {#replay-summary}

`mocklet replay --output json` ends with one JSON object:

```json
{
  "received": 4, "answered": 2, "missed": 1, "faulted": 1, "passed_through": 0,
  "not_in_har": 1, "miss_list": ["GET api.example.com/nope"], "misses": 1,
  "network": 0, "policy": "strict", "unused": 3, "added": 0,
  "fault_rules": [
    { "rule": 0, "action": "status", "phase": "on_response", "match": "GET /pay, nth 1", "calls": 2, "fired": 1 }
  ],
  "upstreams": [{ "name": "default", "received": 4, "answered": 2 }],
  "total": { "received": 4, "answered": 2 }
}
```

The objects in `upstreams` and `total` are shortened here: without `--config` they repeat the top level.

Every received request is counted once: `received` = `answered` + `missed` + `faulted` +
`passed_through` + `failed`.

| Field | Meaning |
| --- | --- |
| `received` | Requests that `replay` received |
| `answered` | Answered from the recording or the cloud mock |
| `missed` | Refused with `502`, because the recording has no answer and `--on-miss` is `strict`. **The exit code is `4` when this is not zero** |
| `faulted` | Hit by a [fault rule](/guides/testing/network-faults), whether the recording has the request or not |
| `passed_through` | Sent to the real server (`passthrough`, `record`) |
| `failed` | No answer could be had, for example from an unreachable cloud mock. Absent when zero |
| `not_in_har` | Requests that the recording could not answer, whatever happened to them next: missed, passed through or broken by an `on_response` fault |
| `miss_list` | Those requests by method, host and path, up to 100. Absent when empty |
| `misses` | Deprecated: the old name of `not_in_har`. It will be removed in a later release |
| `network` | Requests that the real server answered. A request that it left without an answer counts in `passed_through` only |
| `policy` | `--on-miss`: `strict`, `passthrough` or `record` |
| `unused` | Recorded requests that nothing asked for. Absent without a HAR file |
| `tls_faults` | TLS handshakes failed by `tls_handshake_fail` rules; they are not requests. Absent when zero |
| `added`, `file`, `backup` | With `--on-miss record`: the exchanges written, the file, and the copy of the previous one |
| `history`, `history_file` | With `--history-file`: the requests written, and the file |
| `fault_rules` | One object per fault rule: `rule` (zero-based index), `source` (its file and index, or `control[0]` for a rule set through `--control`; with `--config` only), `action`, `phase`, `match`, `calls` (requests that the rule selected) and `fired` (how many of them it broke). `rule_set` numbers the [change](/guides/testing/network-faults#change-rules-while-running) that brought the rule; absent for the rules at the start |
| `upstreams` | One object per upstream with `name`, `listen` and the fields above. Without `--config`: one object named `default`, without `listen` |
| `total` | The counters above, summed over the upstreams. `policy` is absent when the upstreams differ |

With `--config`, only `upstreams`, `total`, `history` and `history_file` are at the top level. `total` then
has no `miss_list`, `file` and `backup`: read them per upstream. Its `fault_rules` are summed by `source`
and have no `rule` and no `rule_set`, so rules of several changes with the same index are one line there.
A script that reads the counters in `total` works with and without `--config`.

`not_in_har`, and `upstreams` and `total` without `--config`, need CLI v0.15.0 or later. So does `fault_rules`.
Before v0.15.0 the exit code `4` followed `misses`: a request that a fault rule answered could fail a strict
run although `missed` was `0`.

## Secrets in output

Commands that create a secret print it only when you ask. `mocklet auth service-token issue` requires
`--show-token` to print the new token, and `--token-only` prints the token alone so you can pipe it
into a secret store. `mocklet auth token set --stdin` and `auth login` never print the token.
