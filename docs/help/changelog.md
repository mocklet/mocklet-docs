---
title: "Changelog"
description: "Notable changes to Mocklet Cloud, the CLI, the extension and integrations."
type: reference
related: [/help/support]
---

# Changelog

Where each part of Mocklet publishes its releases, and the notable recent changes.

## Release pages

Mocklet Cloud and the web app are updated continuously and have no version numbers. Everything you
install has its own releases:

| Product | Releases | Install |
| --- | --- | --- |
| CLI | [GitLab releases](https://gitlab.com/keystr0ke/mocklet_cli/-/releases) | [CLI](/integrations/cli) |
| MCP server | [GitLab releases](https://gitlab.com/keystr0ke/mocklet-mcp/-/releases) | [MCP](/integrations/mcp) |
| Browser extension | [Firefox Add-ons version history](https://addons.mozilla.org/en-US/firefox/addon/mocklet/versions/) | [Install the extension](/guides/extension/install) |
| Playwright plugin | [npm](https://www.npmjs.com/package/mocklet-playwright?activeTab=versions) | [Playwright](/integrations/playwright) |
| pytest plugin | [PyPI](https://pypi.org/project/mocklet-pytest/#history) | [pytest](/integrations/pytest) |
| Insomnia plugin | [npm](https://www.npmjs.com/package/insomnia-plugin-mocklet?activeTab=versions) | [Insomnia](/integrations/insomnia) |
| Self-hosted deployment files | [GitLab releases](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases) | [Self-hosting](/self-hosting/) |

The Chrome Web Store publishes the same extension versions as Firefox Add-ons.

## January 2027

### Fix status of defects

- **January 1**: Mocklet [follows the fix of a defect on GitHub](/guides/web/defects-create#follow-the-fix-on-github): a badge says
  whether the issue is open, a fix is in review, or which version has it. The lists and the public catalog have a filter for it, and
  so has `mocklet_list_defects` in MCP server **1.25.0**.

### Self-hosting

- **1.10.1** (January 2): **security fix, update every installation**. In 1.0.0 to 1.9.1 and in 1.10.0, anybody who could reach the server could
  create a user record for any email address, without signing in, and so block the address from signing up or learn whether it had
  an account. It gave no access to an account or to data. No database migration. The
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.10.1) have a query that finds such records.
- **1.9.2** (January 2): the security fix of 1.10.1 for installations that stay on 1.9. No database migration. If you can, upgrade
  to 1.10.1 instead. See the [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.9.2).
- **1.10.0** (January 1): the [fix status of defects](/guides/web/defects-create#follow-the-fix-on-github), off until you
  [turn it on](/self-hosting/configuration#follow-the-fix-of-a-defect-on-github) with a GitHub token. It has one database
  migration. See the [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.10.0).

## December 2026

### One header in the web app

- **December 31**: contracts and defects open without loading the page again, with the same header as the other tabs. A reload
  no longer shows the sign-in screen for a moment, and the lists and their counters refresh about once a minute.

### One-command install and upgrade of the CLI

- **December 30**: CLI **0.25.0** [upgrades itself](/integrations/cli#upgrade) with `mocklet upgrade`, and
  [installs with one command](/integrations/cli#install) on Linux and macOS.

### Defects

- **December 30**: [defects](/guides/web/defects-create) at [app.mocklet.io/defects](https://app.mocklet.io/defects). Describe a
  bug with the mocks and the HTTP calls that show it, and [share the page](/guides/web/defects-share) with invited people, by a
  password, or with everybody.
- **December 30**: `mocklet defect run` in CLI **0.24.0** [starts the mocks of a defect](/guides/web/defects-reproduce) on your
  machine, also those that the cloud cannot run. `mocklet defect export` [writes the page as Markdown](/guides/web/defects-export) for
  an issue.
- **December 30**: [comments, history](/guides/web/defects-discuss) and a
  [public catalog](https://app.mocklet.io/defects/catalog) of defects.
- **December 30**: [tools for defects](/reference/mcp#defects) in MCP server **1.24.0**, and defects on self-hosted servers from
  version **1.9.0**, where an administrator [turns them on](/self-hosting/configuration).

### New design of the web app

- **December 30**: the web app has a new design. **Mocks**, **Templates**, **Contracts** and **Settings** are tabs at the top,
  and each mock has [its own page](/guides/web/create-mock#manage-mocks) with its stats and settings.
- **Create new mock** is a wizard: upload, [choose endpoints](/guides/web/endpoints), create. It points out fields that change in
  every recorded request, so that the mock can ignore them.
- The [template editor](/guides/web/templates#edit-entries), the [editor of a contract](/guides/web/contracts-edit) and
  [proposals](/guides/web/contract-proposals) are pages of their own.
- Deleting a mock or a template now needs a confirmation. **Automation** in the settings is now called
  [**Service users**](/guides/teams/service-tokens).

### API contracts

- **December 28**: [API contracts](/concepts/contracts) at [app.mocklet.io/contracts](https://app.mocklet.io/contracts).
  Start one from OpenAPI, Postman, a HAR file or a template, [edit it](/guides/web/contracts-edit) as a form or as code,
  and [agree on changes](/guides/web/contract-proposals): Mocklet marks what breaks clients, people
  [comment](/guides/web/contracts-comments) on fields and approve the next version. Contracts are also in CLI **0.23.0**
  and MCP server **1.23.0**.
- **December 28**: [mocks from a contract](/guides/web/contracts-spawn). A strict mock answers requests that
  break the contract with `422` and the list of differences, and `Prefer: code=404` asks for another response.
- **December 28**: [public contracts](/guides/web/contracts-share#make-it-public). Anybody with the link can read one and
  start a 5-minute mock of it without an account.

### Webhooks, compressed requests and outages

- **December 26**: [computed response fields](/guides/testing/computed-fields). With the rule `set`, the CLI fills fields
  of a recorded response from the request: each `Idempotency-Key` gets its own id, and the same key the same id. In CLI
  **0.22.0**; `mocklet mock serve --template` serves a stored template with such rules.
- **December 26**: [responses by condition](/guides/testing/conditions). With the rule `when`, an entry answers only
  requests for which a condition such as `request.json.amount > 1000` is true. In the API, the web app, CLI **0.21.0**
  and MCP server **1.21.1**.
- **December 25**: [mocks that keep state](/guides/testing/state). With the rule `after`, an entry answers only after
  another one has answered in the same session: an order shows `paid` after `POST /pay`.
- **December 25**: [compare only chosen fields](/concepts/matching#chosen-fields) with `match_on`, such as
  `json.order.country`, whatever else a request contains. Both rules are in the API, the web app, CLI **0.20.0** and MCP
  server **1.20.0**.
- **December 25**: [JSON bodies are compared by their meaning](/concepts/matching#json-bodies). White space, the order
  of names and the spelling of numbers no longer cause a miss. `exact_body` compares the bytes as before. Mocks that
  were already running keep comparing bytes.
- **December 25**: [ignore nested JSON fields](/concepts/matching#nested-json-fields) with `body_paths`, such as
  `alerts[].startsAt`, also in lists. Both are in the API, the web app, CLI **0.19.0** and MCP server **1.18.0**.
- **December 25**: [path patterns](/concepts/matching#path-patterns). One recorded request such as `/orders/17`
  answers `/orders/*`, so ids that change on every run no longer miss. In the API, the web app, CLI **0.18.0** and
  MCP server **1.17.0**.
- **December 25**: mocks answer `413` to JSON with too many values and `429` with `Retry-After` when too many
  [large bodies](/concepts/matching#large-bodies) arrive at once.
- **December 25**: uploads, contracts and [exports](/guides/web/export#very-large-templates) of files with extremely
  many values answer `413`, and `429` with `Retry-After` when too many large files are processed at once.
- **December 24**: [set network faults in the web app](/guides/testing/network-faults#web-app), see which of them
  fired and reset the counters: the **Settings** of a mock.
- **December 24**: fault rules can start [from the Nth call on](/guides/testing/network-faults#choose-the-calls),
  list [different faults for successive calls](/guides/testing/network-faults#different-faults-in-turn) and
  [select by a request header](/guides/testing/network-faults#select-by-a-header).
- **December 24**: an entry can [accept any body](/concepts/matching#accept-any-body), so one recorded webhook
  answers all of them. Unknown fields in `matching_rules` are refused; before, they had no effect.
- **December 24**: [compressed request bodies](/concepts/matching#compressed-bodies) are decoded before they are
  matched, so a compressed request matches a readable recording.
- CLI **0.17.0**: all of this in `mocklet mock serve` and `mocklet replay`. `mocklet record` decodes `snappy`, and
  keeps a request body that it cannot decode instead of leaving it out.
- MCP server **1.16.0**: the new fields in `fault_rules` and `matching_rules`.

### Easier local replays

- CLI **0.16.0**: a request that is not in the recording
  [names the nearest recorded one and what differs](/guides/cli/replay#miss-reason).
  [`--control`](/guides/testing/network-faults#change-rules-while-running) changes fault rules during a run,
  and `mocklet mock faults` does it for cloud mocks. The [request history](/guides/cli/replay#history) has the
  body after a reset, the client's `Host`, and with `--history-pending` a line as soon as a request arrives.
  `--preserve-host` and `--upstream-host` choose [the `Host` header](/guides/cli/replay#host-header) for the real
  server. [`--transparent` in a container](/integrations/docker#transparent) says what the container lacks.

### Clear results from fault tests

- **December 24**: [network faults](/guides/testing/network-faults) report `fired` next to `calls`, so a test
  can [check that its fault happened](/guides/testing/network-faults#check-that-the-faults-fired). The action
  `status` takes `phase: before_match`, a refusal before the service did any work. A rule path without a
  leading `/` is rejected; it was accepted and never matched.
- **December 24**: [redaction](/concepts/redaction) replaces further copies of a replaced credential in the
  same body, the `code` of an OAuth token request and names ending in `authorization`, and keeps attribute
  names (`key` next to `value`) such as `service.name`. Stored mocks keep matching.
- CLI **0.15.0**: a WebSocket during a replay is a miss, and
  [`--on-miss strict` refuses it](/guides/cli/replay#websocket); requests that offer `h2c` are answered from the
  recording and no longer reach the real server. The summary lists every fault rule, and `--require-faults` fails a run
  whose fault never fired (exit code `5`). The JSON summary has `not_in_har` (`misses` is deprecated) and the same
  shape with and without `--config`; the exit code `4` follows `missed`. See
  [the summary](/reference/cli/output#replay-summary).
- MCP server **1.15.0**: `fired` in the results of the fault rule tools.

### Share links

- **December 23**: [share a template](/guides/web/share-template). Anyone with the link starts their own
  temporary mock with one `curl` command and without an account, for example to reproduce a bug.

### Fixes and features from the resilience lab

- **December 22**: a `stall` [network fault](/guides/testing/network-faults) sends the status, the
  headers and the first bytes of the body, then goes silent. Fault rules can select one recorded
  entry (`entry_index`) or requests with given top-level JSON or form fields (`body_parameters`),
  for example one GraphQL operation on a shared path.
- **December 22**: [redaction](/concepts/redaction) keeps JSON numbers, booleans and `null` under
  sensitive names, keeps token counts and prices (`max_tokens`, `x-ratelimit-remaining-tokens`) and
  the CORS headers, and replaces values shaped like a JSON Web Token under any name. `redact_headers`
  names more headers to redact on mock creation and template uploads.
- **December 22**: [stats](/guides/web/stats) take `endpoints=none|problems|all` and report
  `endpoints_filter`; endpoints count `faults` and `errors`, and per-endpoint `misses` are counted.
- MCP server **1.14.0** (changes since 1.11.0): `stall`, `entry_index` and `body_parameters` in fault rules,
  `redact_headers`, `endpoints` on `mocklet_get_mock_stats`, and corrected tool descriptions (form
  bodies and `body_parameters`, latency defaults, the stats delay). See [MCP server](/integrations/mcp).
- CLI **0.14.0**: `stall`, `entry_index` and `body_parameters` in `--fault-rules-file`;
  `replay --config` runs several upstreams in one process; `replay --history-file` writes every
  received request as JSON Lines; `replay` without a HAR puts faults in front of a live service;
  `replay --mock` takes a mock's base URL and needs no sign-in; a new `replay` log and summary format
  (`Received N requests: …`); `record --redact-header`; `record` keeps a response whose client
  closed early; `mock stats --endpoints`; the Docker image runs `record` and `replay`. See
  [Replay a recording](/guides/cli/replay) and the
  [CLI release notes](https://gitlab.com/keystr0ke/mocklet_cli/-/releases/v0.14.0).

### Testing features from the Bitcart audit

- **December 22**: [network faults](/guides/testing/network-faults). A mock can reset or close the
  connection, hang, cut or slow down a body, delay an answer or return another status, on the calls
  you choose (`nth`, `every`), before or after the request is processed. Set them on creation or spawn
  (`fault_rules`) or on a running mock (`PUT /api/v1/mocks/{mock_id}/fault_rules`).
  `tls_handshake_fail` is not available on cloud mocks.
- **December 22**: [change one template response](/concepts/templates#change-one-response) in one call:
  `PATCH /api/v1/templates/{template_id}/entries/{index}`. Matching rules are carried over.
- **December 22**: redaction reports what it replaced (`redaction_report`) and keeps on-chain
  addresses in response `address` and `token` fields. See [Secret redaction](/concepts/redaction#what-was-replaced).
- **December 22**: `body_parameters` ignore rules apply to JSON bodies sent without a JSON
  `Content-Type`; mock responses echo the JSON-RPC request `id`; HAR warnings flag a `request.url`
  query that disagrees with `queryString`. See [Request matching](/concepts/matching#json-rpc).
- **December 22**: stats return fix `hints`, and take `summary_only`, `group_misses` and `include_body`.
  See [Stats](/guides/web/stats#hints).
- MCP server **1.11.0**: tools by task in the server instructions, `mocklet_patch_template_entry`,
  `mocklet_get_unmatched_request`, `mocklet_set_fault_rules`, `mocklet_reset_fault_counters`, and
  `redact_secrets`, `latency_emulation` and `fault_rules` arguments. `mocklet_get_mock_stats` returns 20
  grouped history entries by default. See [MCP server](/integrations/mcp#tools-by-task).
- CLI **0.13.0**: `mock serve` and `replay` match bodies like a cloud mock and take
  `--matching-rules-file`, `--sequence-mode` and `--latency-emulation`; `replay --upstream` reverse
  proxy; the CLI reads `MOCKLET_SERVICE_TOKEN`, the token of the local MCP server. `--fault-rules-file` on `mock serve` and `replay`, with `tls_handshake_fail` and `mock serve --tls`; see [Network faults](/guides/testing/network-faults#local-cli). See
  [Replay a recording](/guides/cli/replay).

### Remote MCP server

- **December 19**: MCP server **1.6.0**. The [MCP server](/integrations/mcp) runs remotely at `https://mcp.mocklet.io/mcp`.
  Add the URL to Claude, ChatGPT, Claude Code, Codex, Cursor or VS Code and sign in with your Mocklet
  account; nothing to install. Approved clients are listed under
  [Connected apps](/guides/teams/connected-apps). Agents without a browser can send a
  [service token](/guides/teams/service-tokens) instead. HAR files up to 5 MB go in the message or
  through a one-time upload link. New tools: `mocklet_whoami`, `mocklet_get_mock`,
  `mocklet_create_upload_url`. Every tool is now annotated as read-only or changing data. See
  [MCP tools](/reference/mcp).
- The Docker image of the MCP server moved to `mocklet/mcp` (`mocklet/mcp:1.6.0`).

### Mocklet Cloud

- **December 18**: HTTPS is on by default. A mock or template created through the API, the CLI or the
  MCP server without `ssl_enabled` gets an `https://` URL; opt out with `ssl_enabled=false`. Template
  creation through the API also turns latency emulation on by default, as the web app does.
- **December 18**: a recorded `GET` or `HEAD /health` is replayed on the mock host. The built-in
  `{"status":"ok"}` answer is only the fallback. See [Runtime behaviour](/reference/runtime#reserved-path).
- **December 18**: unmatched requests no longer store the client's IP address or CDN headers, and the
  ones already stored were removed. See [Security](/help/security).
- **December 18**: [contract patches](/guides/web/contract-proposals) work from text (**Propose patch from
  text**), and a patch from traffic maps `/products/1` to `/products/{id}` and merges into the existing
  operation instead of replacing it.
- **December 18**: [mocklet.io/.well-known/security.txt](https://mocklet.io/.well-known/security.txt)
  is published.

### CLI

- **0.13.0** (December 22): `mock serve` and `mocklet replay` take `--fault-rules-file` with the
  `fault_rules` of a cloud mock, plus `tls_handshake_fail` and `match.host`, which only the CLI
  can apply; `mock serve --tls` serves HTTPS. A HAR replays locally like a cloud mock: requests
  match by body too, JSON-RPC ids are echoed, and `--matching-rules-file`, `--sequence-mode` and
  `--latency-emulation` work. `mocklet replay --upstream` serves as a reverse proxy, and the CLI
  reads `MOCKLET_SERVICE_TOKEN`, so one service token serves scripts and agents. See
  [Network faults](/guides/testing/network-faults#local-cli) and
  [Replay a recording to a program](/guides/cli/replay).
- **0.12.0** (December 21): `mocklet record android` records the apps you choose on an Android
  emulator (Google APIs image) through the Mocklet Record companion app. See
  [Record traffic from any app](/guides/cli/record#android).
- **0.11.1** (December 21): `mocklet replay` passes WebSocket connections through to the network
  instead of refusing them as misses.
- **0.11.0** (December 21): `mocklet replay` runs a program against a HAR file or cloud mocks
  without changing its base URLs; requests the recording cannot answer fail, go to the real server,
  or are added to the recording. On Linux, `mocklet record ca trust` adds the recording CA to the
  system trust store and the NSS database of Chrome and Electron, `--transparent` does that for the
  time of a recording, and `--transparent --pid` records a process that already runs. See
  [Replay a recording to a program](/guides/cli/replay) and
  [Record traffic from any app](/guides/cli/record).
- **0.10.1** (December 21): `sudo mocklet record --transparent` works when `mocklet` itself runs as
  root.
- **0.10.0** (December 21): `mocklet record --redact-secrets` writes the local HAR with secrets
  replaced by `[REDACTED]`, and `--transparent` (Linux) records programs that ignore proxy variables.
  Redaction before upload also covers form-encoded bodies, cut-off JSON bodies, passwords in URLs and
  tokens in redirect URLs. See [Record traffic from any app](/guides/cli/record).
- **0.9.0** (December 21): `mocklet record` writes the HTTP(S) traffic of any program into one HAR
  file, as a command wrapper, a proxy or a reverse proxy, and can create a mock from it. Local
  `mock serve` no longer replays the recorded `Content-Encoding` header with a decoded body.
- **0.8.0** (December 20): local `mock serve` answers a request it cannot match the same way a cloud
  mock does: `404` with `{"code":"endpoint_not_found","message":"No matching endpoint found"}`
  (it was `{"error":"no matching HAR entry"}`). See [Runtime behaviour](/reference/runtime).
- **0.7.2** (December 18): `mocklet --help` links to the [CLI reference](/reference/cli/), and
  authentication, network and server errors end with a link to
  [Troubleshooting](/help/troubleshooting#cli).
- **0.7.1** (December 18): HTTPS is on by default for `mock create`, `template create`, `template spawn`
  and bundle import. Pass `--ssl-enabled=false` or `--default-ssl=false` to opt out. Local `mock serve`
  stays on HTTP.
- **0.7.0** (December 18): `mocklet mock extend` resets an active mock's [lifetime](/guides/testing/mock-lifetime).
  `mock create` and `template spawn` accept `--sequence-mode`. Local `mock serve` honors `X-Mocklet-Session`.
- **0.6.0** (December 16): `mocklet export` and `mocklet import` copy templates and their workspaces
  between Mocklet servers, for example from Mocklet Cloud to a self-hosted installation. See
  [Export and import templates](/guides/testing/export-import).
- **0.5.0** (December 14): `mocklet workspace show`, `rename`, `delete` and `leave`.
- **0.4.0** (December 14): `mocklet workspace invitation` commands to invite, resend, revoke, accept and
  decline.
- **0.3.0** (December 5): `mocklet mock serve --output json` reports when the local runtime is ready, so
  scripts and test plugins can wait for it.

### Browser extension

- **0.14.0** (December 25): submitted to Firefox Add-ons; the Chrome Web Store update follows. It has what the web
  app got since 0.13.1: [share links](/guides/web/share-template), the matching rules on the **Match** tab
  ([path patterns](/concepts/matching#path-patterns), [any body](/concepts/matching#accept-any-body),
  [nested JSON fields](/concepts/matching#nested-json-fields)), [network faults](/guides/testing/network-faults#web-app)
  and stricter [redaction](/concepts/redaction). A self-hosted server needs version 1.4.0 for all of these. With
  **Redact secrets** on, update the server first: older servers do not match some of the redacted requests.
  Save older redacted templates again before you replay them in the browser.
- **0.13.1** (December 21): released to Firefox Add-ons and submitted to the Chrome Web Store, so
  the Chrome extension catches up with 0.12.0 and 0.13.0. Secondary text on selected rows keeps a
  readable contrast, and the store screenshots show the current UI.
- **0.12.0** (December 18): a workspace menu with invitations, workspaces with several owners,
  **Extend** for active mocks, and links to this documentation. Published on Firefox Add-ons; the
  Chrome Web Store update follows.
- **0.11.0**: **Continue in Mocklet** hands a recording to the web app, where you choose
  the endpoints and create a mock or a template. See
  [Capture traffic](/guides/extension/capture).
- **0.9.0**: [replay on a live site](/guides/extension/replay) works in Firefox.
- **0.8.0**: secret redaction is optional and off by default, so flows that depend on
  session cookies and tokens replay correctly. See [Secret redaction](/concepts/redaction).

### MCP server

- **1.10.0** (December 20): tools that create or update data return structured output
  (`structuredContent` with an output schema), so AI clients read results without parsing text.
- **1.5.1** (December 18): the server sends instructions with links to this documentation when a
  client connects, and its MCP Registry entry links here.
- **1.5.0** (December 18): `mocklet_extend_mock` changes an active mock's lifetime.
  `mocklet_create_mock` and `mocklet_spawn_mock` accept `sequence_mode`. See [MCP tools](/reference/mcp).
- **1.3.0** (December 5): listed in the official MCP Registry as `io.mocklet/mcp`.

### Test plugins

- [Playwright](/integrations/playwright) **0.2.1** and [pytest](/integrations/pytest) **0.2.1**
  (December 18): the npm and PyPI pages link to this documentation.
- [Playwright](/integrations/playwright) **0.2.0** (December 18): `mockletSessionHeaders(testInfo)`
  gives each test and retry its own response sequence on a shared mock.
- [pytest](/integrations/pytest) **0.2.0** (December 18): the `mocklet_session` fixture supplies
  a session ID and headers for each test attempt.
- The [Playwright](/integrations/playwright) plugin (0.1.0, npm) and the [pytest](/integrations/pytest)
  plugin (0.1.0, PyPI) were published on December 5. Both run mocks through the Mocklet CLI.
- The [Insomnia](/integrations/insomnia) plugin 0.2.0 (npm, December 5) checks responses for drift
  with the Mocklet CLI.

### Self-hosting

- **1.9.1** (December 31): contracts and defects have the same header as the rest of the web app, and lists refresh in the
  background. Administrators can delete a public defect or one with a password, and images from other sites in defects load
  wherever the visit began. No database migration and no new settings. See the
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.9.1).
- **1.9.0** (December 30): [defects](/guides/web/defects-create), off until you
  [turn them on](/self-hosting/configuration). It has one database migration. See the
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.9.0).
- **1.8.0** (December 30): the [new design of the web app](#new-design-of-the-web-app). It has one database migration and no
  configuration changes. See the
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.8.0).
- **1.7.1** and **1.6.3** (December 29): a security fix, recommended to every installation. JSON Web Tokens in the paths of
  URLs are now removed from the OpenAPI and Postman exports of templates, and tokens in responses that are not JSON and
  in request bodies that do not parse from the Postman exports. Contract proposals from a HAR file no longer take tokens
  from paths. Revoke tokens that were in a public export or in a contract. No database migration and no configuration
  changes. See the release notes of [1.7.1](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.7.1) and
  [1.6.3](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.6.3).
- **1.7.0** (December 29): a security fix, recommended to every installation. Secrets in JSON that was recorded with
  another content type are now redacted in the OpenAPI and Postman exports of templates. Also
  [API contracts](/concepts/contracts) at `/contracts` of your server, with mocks, public contracts, audit events and
  metrics; mocks without an account are [off by default](/self-hosting/security#access-control). It adds the matching rule
  [`query`](/concepts/matching#accept-any-query) and uses the `mocklet/mcp` image 1.23.0 by default. Three database
  migrations run at startup: back up before you upgrade. Update [hybrid runners](/self-hosting/hybrid-runner) too. See
  the [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.7.0).
- **1.6.2** (December 29): the security fix of 1.7.0 for installations that stay on 1.6. Secrets in JSON that was
  recorded with another content type are now redacted in the OpenAPI and Postman exports of templates: change
  credentials that were in a public export. No database migration and no configuration changes. See the
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.6.2).
- **1.6.1** (December 26): the server stores templates with [computed response fields](/guides/testing/computed-fields)
  (`set`), which only the CLI can serve. Includes the web UI 0.17.0 and the `mocklet/mcp` image 1.22.0 by default. No
  database migration. See the [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.6.1).
- **1.6.0** (December 26): [responses by condition](/guides/testing/conditions) with the rule `when`. Includes the web
  UI 0.16.0 and the `mocklet/mcp` image 1.21.1 by default. No database migration. Update
  [hybrid runners](/self-hosting/hybrid-runner) too. See the
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.6.0).
- **1.5.1** (December 26): [mocks that keep state](/guides/testing/state) with `after`, and
  [comparing only chosen fields](/concepts/matching#chosen-fields) with `match_on`. The limit of sessions per mock now
  counts only sessions with a request in the last hour. Includes the web UI 0.15.0 and the `mocklet/mcp` image 1.20.0 by
  default. One database migration runs at startup: back up before you upgrade. Update
  [hybrid runners](/self-hosting/hybrid-runner) too. There is no 1.5.0. See the
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.5.1).
- **1.4.0** (December 25): [share links](/guides/web/share-template), JSON bodies compared
  [by their meaning](/concepts/matching#json-bodies), [path patterns](/concepts/matching#path-patterns), the new
  matching rules and network faults, limits for the memory and disk space that large files take, the web UI 0.14.0 and
  the `mocklet/mcp` image 1.18.0 by default. Four database migrations run at startup: back up before you upgrade.
  Update [hybrid runners](/self-hosting/hybrid-runner) too. If people upload recordings of tens of MiB, see
  [Sizing](/self-hosting/sizing#memory-for-large-recordings). See the
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.4.0).
- **1.3.0** (December 23): [network faults](/guides/testing/network-faults) on replay mocks,
  including `stall`, the `entry_index` and `body_parameters` selectors, the redaction changes and
  `redact_headers`, the stats `endpoints` filter, and the `mocklet/mcp` image 1.14.0 by default. Four
  database migrations run at startup: back up before you upgrade. A reverse proxy in front of mock
  traffic should allow reads of about 310 seconds and must not retry failed requests. See the
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.3.0).
- **1.2.2** (December 21): the web UI 0.13.1 and the `mocklet/mcp` image 1.10.0 by default. No
  database migrations and no configuration changes. See the
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.2.2).
- **1.2.1** (December 20): the stable web UI 0.13.0 (consent page, **Connected apps**, **Connect an
  AI agent**), ChatGPT can sign in to the remote MCP server, correct template timestamps, and the
  `mocklet/mcp` image 1.9.2 by default. No database migrations. See the
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.2.1).
- **1.2.0** (December 19): the optional [remote MCP server](/self-hosting/mcp) at
  `https://<your-domain>/mcp`, off by default, with an OAuth server for AI clients and
  **Settings → Connected apps** in the web UI. Uses the `mocklet/mcp` image 1.6.1. One database
  migration (the OAuth tables), applied by `MOCKLET_AUTO_MIGRATE` or the Helm migration job; back
  up before you upgrade. See the [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.2.0).
- **1.1.0** (December 18): mock lifetime extension, response sequences per test session, HTTPS by
  default, recorded `/health` replay, unmatched requests without client IPs, and the web UI 0.12.0.
  Includes three database migrations; back up before you upgrade. See the
  [release notes](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/releases/v1.1.0).
- The deployment files for Docker Compose, Kubernetes and Nomad, and the guides, are published in
  [mocklet-self-hosted](https://gitlab.com/keystr0ke/mocklet-self-hosted). The server image is
  released as `mocklet/mocklet` (Docker Hub and `ghcr.io/mocklet/mocklet`), current version 1.10.1. See
  [Overview and license](/self-hosting/).
