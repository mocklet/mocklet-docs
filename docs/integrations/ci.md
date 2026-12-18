---
title: "CI/CD"
description: "Create a mock for each pipeline, run tests against it, delete it, and fail or warn on API drift in GitLab CI and GitHub Actions."
type: integration
prerequisites: [/guides/teams/service-tokens]
related: [/guides/testing/drift-ci, /reference/cli/output, /integrations/docker, /integrations/cli]
---

# CI/CD

A pipeline uses Mocklet in two ways:

- **Mock a dependency.** Create a [mock](/concepts/mocks) from a [HAR](/concepts/glossary#har)
  file or spawn one from a [template](/concepts/templates), point the tests at its URL, delete it
  at the end.
- **Check for drift.** Compare a live response of the real API with the recording and fail the job
  when its shape changed. See [Drift](/concepts/drift).

Both use the [CLI](/integrations/cli). The examples install it with `curl` into the job image; the
CLI's own Docker image has no shell and cannot be a job image (see [Docker](/integrations/docker)).

## Before you start

1. Create a [service token](/reference/api/auth#service-tokens) for the pipeline, as described in
   [Service users and tokens](/guides/teams/service-tokens). Give it an expiry you will remember to
   renew.
2. Store it as a secret variable named `MOCKLET_TOKEN`:
   - GitLab: **Settings → CI/CD → Variables**, with **Masked** and **Protected** on.
   - GitHub: **Settings → Secrets and variables → Actions → New repository secret**.
3. Commit the HAR file the tests use, or create a template and store its ID in a variable.
   Check the HAR for secrets before you commit it; see [Redaction](/concepts/redaction).

The CLI reads `MOCKLET_TOKEN` itself. Never pass the token with `--token`: the flag shows up in job
logs that print commands.

## Mock a dependency

The job creates a mock, saves the CLI's JSON output to `mock.json`, exports the URL for the tests,
and deletes the mock whatever the result. The [TTL](/concepts/glossary#ttl) (`--ttl-seconds`)
removes the mock anyway if the delete step never runs, so keep it a little longer than the job.

::: code-group

```yaml [GitLab CI]
variables:
  MOCKLET_VERSION: "0.7.0"

e2e:
  image: node:22
  before_script:
    - curl -fsSL "https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v${MOCKLET_VERSION}/downloads/mocklet_${MOCKLET_VERSION}_linux_amd64.tar.gz"
      | tar -xz -C /usr/local/bin mocklet
  script:
    - mocklet mock create har/checkout.har --ttl-seconds 3600 --ssl-enabled --non-interactive --output json > mock.json
    - export API_URL="$(node -p "require('./mock.json').base_url")"
    - npm ci
    - npm test
  after_script:
    - test -f mock.json && mocklet mock delete "$(node -p "require('./mock.json').mock_id")" --yes --non-interactive
```

```yaml [GitHub Actions]
jobs:
  e2e:
    runs-on: ubuntu-latest
    env:
      MOCKLET_VERSION: "0.7.0"
      MOCKLET_TOKEN: ${{ secrets.MOCKLET_TOKEN }}
    steps:
      - uses: actions/checkout@v4
      - name: Install mocklet
        run: |
          curl -fsSL "https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v${MOCKLET_VERSION}/downloads/mocklet_${MOCKLET_VERSION}_linux_amd64.tar.gz" \
            | sudo tar -xz -C /usr/local/bin mocklet
      - name: Create mock
        id: mock
        run: |
          mocklet mock create har/checkout.har --ttl-seconds 3600 --ssl-enabled --non-interactive --output json > mock.json
          echo "url=$(jq -r .base_url mock.json)" >> "$GITHUB_OUTPUT"
      - run: npm ci && npm test
        env:
          API_URL: ${{ steps.mock.outputs.url }}
      - name: Delete mock
        if: always() && steps.mock.outcome == 'success'
        run: mocklet mock delete "$(jq -r .mock_id mock.json)" --yes --non-interactive
```

:::

`mock.json` holds `mock_id`, `base_url`, `expires_at` and the settings used. The tests read the mock
URL from `API_URL`; use whatever variable your app reads.

To start from a template instead of a file, replace the create command:

```sh
mocklet template spawn "$MOCKLET_TEMPLATE_ID" --ttl-seconds 3600 --ssl-enabled --non-interactive --output json > mock.json
```

The output has the same `mock_id` and `base_url` fields. Add `--workspace <id>` to `mock create` to
create the mock in a team [workspace](/concepts/workspaces).

::: tip Tests without an account
If the tests run on the same machine, `mocklet mock serve` replays a HAR locally with no token and
no network: `mocklet mock serve har/checkout.har --listen 127.0.0.1:8080 &`. The
[Playwright](/integrations/playwright) and [pytest](/integrations/pytest) plugins do this for each
test.
:::

## Check for drift

`mocklet drift check` compares a response body with the recording of the same endpoint. It exits
`0` when the shape matches and `3` when it drifted, printing a report:

```text
DRIFT DETECTED
endpoint: GET /products/1
- response.body.id: expected integer
+ response.body.id: actual string
```

Fetch the live response first, then check it against a HAR in the repository or a template:

::: code-group

```yaml [GitLab CI]
variables:
  MOCKLET_VERSION: "0.7.0"

drift:
  image: alpine:3.23
  before_script:
    - apk add --no-cache curl
    - curl -fsSL "https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v${MOCKLET_VERSION}/downloads/mocklet_${MOCKLET_VERSION}_linux_amd64.tar.gz"
      | tar -xz -C /usr/local/bin mocklet
  script:
    - curl -fsS https://staging.example.com/products/1 -o actual.json
    - mocklet drift check --baseline har/checkout.har
      --method GET --url /products/1 --status 200 --actual actual.json --non-interactive --no-color
  allow_failure:
    exit_codes: [3]   # report drift as a warning; remove to fail the pipeline
```

```yaml [GitHub Actions]
      # A step in the job above, after "Install mocklet".
      - name: Check drift
        run: |
          curl -fsS https://staging.example.com/products/1 -o actual.json
          mocklet drift check --template "${{ vars.MOCKLET_TEMPLATE_ID }}" \
            --method GET --url /products/1 --status 200 --actual actual.json --non-interactive --no-color
```

:::

`--baseline` reads a local HAR and needs no token. `--template` uses the current revision of a
template, so the whole team checks against one recording; it needs `MOCKLET_TOKEN`. The host in
`--url` is ignored: a production recording can check a staging response.

Other exit codes mean the check could not run, for example `10` for a token problem or `13` for a
network error. See [Exit codes](/reference/cli/output#exit-codes), and
[Drift checks in CI](/guides/testing/drift-ci) for a complete setup.

## Pin the version

Keep `MOCKLET_VERSION` fixed and raise it on purpose, so a new CLI release cannot change a pipeline
on its own. To verify the download, fetch `checksums.txt` from the same release and run
`sha256sum --ignore-missing -c checksums.txt`; see [CLI](/integrations/cli#verify-the-download).
