---
title: "Drift checks in CI"
description: "Check live API responses against a recorded baseline in a scheduled pipeline, report or fail on drift, and update the baseline when a change is intended."
type: guide
prerequisites: [/concepts/drift]
related: [/integrations/ci, /reference/cli/output, /integrations/insomnia, /concepts/templates]
---

# Drift checks in CI

A mock keeps answering the way the API answered on the day you recorded it. A [drift check](/concepts/drift#drift-checks) tells you
when the real API stopped answering that way, before your tests pass against a mock that no longer
matches reality. This guide builds a pipeline that checks a list of endpoints every night.

How the check works is explained in [Contracts and drift](/concepts/drift#drift-checks). Installing
the CLI in a pipeline is covered in [CI/CD](/integrations/ci).

## 1. Choose the baseline

The *baseline* is the recording the live responses are compared with:

| Baseline | Flag | Good for |
| --- | --- | --- |
| A [HAR file](/concepts/glossary#har) in the repository | `--baseline path.har` | One team, changes reviewed in merge requests. No token needed. |
| A [template](/concepts/templates) | `--template <template-id>` | A recording shared by several repositories or teams; the current revision is used. Needs `MOCKLET_TOKEN`. |

Record every endpoint you want to check, ideally more than once and in different states: the
expected shape is inferred from all recordings of an endpoint, so a field recorded both as `null`
and with a value accepts either.

## 2. List the endpoints

Keep the requests to check in a file next to the pipeline:

```text
# drift-endpoints.txt: METHOD PATH
GET /products/1
GET /products?page=1
GET /orders/ord_1001
```

Each line must match a recorded request by method, path and query. The host does not matter, so a
production recording can check staging.

## 3. Write the check script

The script calls each endpoint on the live API, saves the body, and runs `mocklet drift check` on
it. It finishes with `1` if any check could not run, otherwise `3` if anything drifted, otherwise `0`:

```sh
#!/bin/sh
# drift-check.sh <baseline.har> <api-base-url> <endpoints-file>
set -u
baseline=$1 api=$2 list=$3
failed=0 drifted=0
while read -r method path; do
  case "$method" in ''|'#'*) continue ;; esac
  status=$(curl -s -o actual.json -w '%{http_code}' -X "$method" "$api$path")
  mocklet drift check --baseline "$baseline" --method "$method" --url "$path" \
    --status "$status" --actual actual.json --non-interactive --no-color
  rc=$?
  if [ "$rc" -eq 3 ]; then drifted=1; elif [ "$rc" -ne 0 ]; then failed=1; fi
done < "$list"
[ "$failed" -eq 1 ] && exit 1
[ "$drifted" -eq 1 ] && exit 3
exit 0
```

If the API needs authentication, add the header to `curl`, for example
`-H "Authorization: Bearer $STAGING_API_TOKEN"`, with the token in a masked CI variable. Use
`--template "$MOCKLET_TEMPLATE_ID"` instead of `--baseline` to check against a template.

Run it locally first:

```sh
./drift-check.sh har/shop.har https://staging.example.com drift-endpoints.txt
```

```text
No drift detected.
DRIFT DETECTED
endpoint: GET /products?page=1
- response.body.items[].price: expected number
+ response.body.items[].price: actual string
drift detected
No drift detected.
```

## 4. Run it on a schedule

::: code-group

```yaml [GitLab CI]
drift:
  image: alpine:3.23
  variables:
    MOCKLET_VERSION: "0.19.0"
  before_script:
    - apk add --no-cache curl
    - curl -fsSL "https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v${MOCKLET_VERSION}/downloads/mocklet_${MOCKLET_VERSION}_linux_amd64.tar.gz"
      | tar -xz -C /usr/local/bin mocklet
  script:
    - ./drift-check.sh har/shop.har https://staging.example.com drift-endpoints.txt
  rules:
    - if: $CI_PIPELINE_SOURCE == "schedule"
```

```yaml [GitHub Actions]
on:
  schedule:
    - cron: "17 3 * * *"
  workflow_dispatch:

jobs:
  drift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: |
          curl -fsSL "https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v0.19.0/downloads/mocklet_0.19.0_linux_amd64.tar.gz" \
            | sudo tar -xz -C /usr/local/bin mocklet
      - run: ./drift-check.sh har/shop.har https://staging.example.com drift-endpoints.txt
```

:::

In GitLab, create the schedule under **Build → Pipeline schedules**. A failed scheduled pipeline
notifies its owner. To report drift without failing, add `allow_failure: { exit_codes: [3] }` to the
GitLab job, or `continue-on-error: true` to the GitHub step.

## 5. Read the result

| Exit code of `drift check` | Meaning | What to do |
| --- | --- | --- |
| `0` | The response fits the recording. | Nothing. |
| `3` | Drift: the report lists each path that changed. | Decide whether the change is intended (see below). |
| `11` | The request is not in the recording, for example `No HAR entry matches GET /users/9`. | Fix the endpoint list, or record the endpoint. |
| `10`, `13`, `14` | Token, network or server problem when reading a template; see [exit codes](/reference/cli/output#exit-codes). | Check `MOCKLET_TOKEN` and retry. |

The report marks the baseline with `-` and the live response with `+`. Every difference counts,
including additions:

```text
- response.status: expected one of [200]
+ response.status: actual 500
- response.body.extra: not present in baseline
+ response.body.extra: unexpected string
```

A new field is reported because a mock built from the old recording will never return it, so tests
against the mock cannot cover it.

## 6. Update the baseline

When the change is intended, record the endpoint again and replace the baseline:

- **HAR in the repository:** commit the new recording in a merge request, so the team reviews the
  API change together with the code that handles it.
- **Template:** upload a new revision. Every pipeline checking that template uses it from the next
  run.

  ```sh
  mocklet template revisions upload <template-id> new-recording.har
  ```

When the change is a bug in the API, keep the baseline and report it to the API's owners: the check
keeps failing until it is fixed.

## Related tools

- See drift while you work, in [Insomnia](/integrations/insomnia).
- Catch drift inside tests with the [Playwright](/integrations/playwright) and
  [pytest](/integrations/pytest) plugins.
- Track API changes as reviewed OpenAPI updates with [contracts](/concepts/drift#contracts).
