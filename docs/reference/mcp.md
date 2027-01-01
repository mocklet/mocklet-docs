---
title: "MCP tools and prompts"
description: "Transports, sign-in, scopes, limits, and every tool and prompt of the Mocklet MCP server, remote and local."
type: reference
prerequisites: [/integrations/mcp]
related: [/get-started/mcp, /guides/testing/network-faults, /reference/api/, /reference/api/auth, /reference/limits]
---

# MCP tools and prompts

The Mocklet MCP server (`mocklet-mcp`) calls the Mocklet
[Management API](/concepts/glossary#management-api) on behalf of your AI client. It exposes tools and
prompts; it has no resources. To connect a client, see [MCP server](/integrations/mcp).

## Transports

| | Remote | Local |
| --- | --- | --- |
| Address | `https://mcp.mocklet.io/mcp` | Started by the client: `mocklet-mcp` (stdio is the default transport) |
| Transport | Streamable HTTP, `POST` only | stdio |
| Sign-in | OAuth access token or service token, in the `Authorization: Bearer` header | Service token in `MOCKLET_SERVICE_TOKEN` |
| HAR input | `har_content` or `upload_id` | `har_file_path` |

The remote server is stateless: it keeps no MCP session between requests and does not offer the
`GET` stream. It serves the protocol revision `2026-07-28` and, for older clients, `2025-11-25`.
Browser requests are accepted only from the `claude.ai`, `claude.com` and `chatgpt.com` origins;
others get `403`. A self-hosted installation (server 1.2.0 or later, `mocklet/mcp` 1.6.1 or later)
serves the same tools at `https://<your-domain>/mcp` when its administrator turns it on; its
allowed origins and HAR size limit are set by the administrator. See
[Remote MCP server](/self-hosting/mcp).

## Sign-in and scopes

The remote server is an OAuth 2.1 protected resource. A request without a valid token gets `401`
with a `WWW-Authenticate` header that points to the metadata:

```http
WWW-Authenticate: Bearer resource_metadata="https://mcp.mocklet.io/.well-known/oauth-protected-resource/mcp", scope="mocklet:read mocklet:write"
```

The metadata names `https://auth.mocklet.io` as the authorization server. MCP clients follow it on
their own; the flow is described in [OAuth for AI clients](/reference/api/auth#oauth-for-ai-clients).

| Scope | Allows |
| --- | --- |
| `mocklet:read` | Tools marked read-only below: listing, reading, stats, OpenAPI, HAR download and validation. |
| `mocklet:write` | All other tools. |
| `offline_access` | A refresh token, so the client stays signed in. |

A client that asks for no scope gets `mocklet:read mocklet:write`. A write tool called with a
read-only token fails with `403 insufficient_scope`. Scopes do not widen your rights: the
[workspace role](/concepts/workspaces) still decides what you can change.

A [service token](/reference/api/auth#service-tokens) (`mst_…`) is accepted in the same header and
has full access, like in the API. A token in the query string is refused with `400`.

## Configuration of the local server

| Variable | Default | Meaning |
| --- | --- | --- |
| `MOCKLET_SERVICE_TOKEN` | none | Token sent as `Authorization: Bearer`. Use a [service token](/reference/api/auth#service-tokens). Without it the server starts, prints a warning to stderr, and every call fails with `401`. |
| `MOCKLET_API_URL` | `https://mocklet.io` | Base URL of the Management API. Change it only for a self-hosted server. |
| `MOCKLET_API_HOST` | none | `Host` header sent with every API request. Set it only when `MOCKLET_API_URL` is an internal address of a self-hosted server that answers only for its public domain. |

The server logs to stderr only, so stdout stays free for the MCP protocol. The variables of the
remote mode (`--transport http`) are for self-hosted administrators and are listed in
[Configuration](/self-hosting/configuration#remote-mcp-server).

## Tools

Arguments marked **required** must be present; the rest are optional. **HAR** **required** means one
HAR source: `har_content` or `upload_id` on the remote server, `har_file_path` on the local server
(see [HAR sources](#har-sources)). Tools that take `workspace_id` work in your personal scope when
it is omitted.

### Overview

Every tool has a title and is annotated for the client: **read-only** tools change nothing
(`readOnlyHint: true`); **creates data** tools add something new and change nothing that exists
(`destructiveHint: false`); **changes data** tools change, replace or delete existing data
(`destructiveHint: true`). **Idempotent** tools give the same result when repeated
(`idempotentHint: true`). No tool reaches outside Mocklet (`openWorldHint: false`). Clients use
these hints to decide when to ask you before a call. The list comes in a fixed order.

| Tool | Title | Kind | Idempotent | Scope | Server |
| --- | --- | --- | --- | --- | --- |
| `mocklet_whoami` | Show current identity | read-only | yes | `mocklet:read` | both |
| `mocklet_list_workspaces` | List workspaces | read-only | yes | `mocklet:read` | both |
| `mocklet_validate_har` | Validate HAR | read-only | yes | `mocklet:read` | both |
| `mocklet_list_mocks` | List mocks | read-only | yes | `mocklet:read` | both |
| `mocklet_get_mock` | Get mock | read-only | yes | `mocklet:read` | both |
| `mocklet_get_mock_stats` | Get mock statistics | read-only | yes | `mocklet:read` | both |
| `mocklet_get_unmatched_request` | Get unmatched request | read-only | yes | `mocklet:read` | both |
| `mocklet_list_templates` | List templates | read-only | yes | `mocklet:read` | both |
| `mocklet_get_template_openapi` | Get template OpenAPI | read-only | yes | `mocklet:read` | both |
| `mocklet_download_template_har` | Download template HAR | read-only | yes | `mocklet:read` | both |
| `mocklet_list_contracts` | List contracts | read-only | yes | `mocklet:read` | both |
| `mocklet_get_contract` | Get contract | read-only | yes | `mocklet:read` | both |
| `mocklet_list_contract_comments` | List contract comments | read-only | yes | `mocklet:read` | both |
| `mocklet_list_defects` | List defects | read-only | yes | `mocklet:read` | both |
| `mocklet_get_defect` | Get defect | read-only | yes | `mocklet:read` | both |
| `mocklet_export_defect` | Export defect | read-only | yes | `mocklet:read` | both |
| `mocklet_create_upload_url` | Create HAR upload link | creates data | no | `mocklet:write` | remote |
| `mocklet_create_mock` | Create mock from HAR | creates data | no | `mocklet:write` | both |
| `mocklet_spawn_mock` | Spawn mock from template | creates data | no | `mocklet:write` | both |
| `mocklet_create_template` | Create template from HAR | creates data | no | `mocklet:write` | both |
| `mocklet_create_contract` | Create contract | creates data | no | `mocklet:write` | both |
| `mocklet_spawn_contract_mock` | Spawn mock from contract | creates data | no | `mocklet:write` | both |
| `mocklet_create_defect` | Create defect | creates data | no | `mocklet:write` | both |
| `mocklet_propose_contract_change` | Propose contract change | changes data | no | `mocklet:write` | both |
| `mocklet_update_defect` | Update defect | changes data | no | `mocklet:write` | both |
| `mocklet_spawn_defect_mocks` | Start mocks of a defect | changes data | yes | `mocklet:write` | both |
| `mocklet_extend_mock` | Change mock lifetime | changes data | no | `mocklet:write` | both |
| `mocklet_restart_mock` | Reset mock sequences | changes data | yes | `mocklet:write` | both |
| `mocklet_set_fault_rules` | Set network faults | changes data | yes | `mocklet:write` | both |
| `mocklet_reset_fault_counters` | Reset fault counters | changes data | yes | `mocklet:write` | both |
| `mocklet_delete_mock` | Delete mock | changes data | yes | `mocklet:write` | both |
| `mocklet_update_template` | Update template details | changes data | yes | `mocklet:write` | both |
| `mocklet_patch_template_entry` | Patch one template response | changes data | no | `mocklet:write` | both |
| `mocklet_upload_template_revision` | Upload template revision | changes data | no | `mocklet:write` | both |
| `mocklet_delete_template` | Delete template | changes data | yes | `mocklet:write` | both |

`mocklet_validate_har` sends data but stores nothing, so it counts as read-only.

### Account and workspaces

| Tool | Arguments | What it does |
| --- | --- | --- |
| `mocklet_whoami` | none | Shows which credentials the server uses (`auth`: `oauth` or `service_token`), the user ID, for OAuth the client and granted scopes, whether you can write (`can_write`), and the workspaces you can access. |
| `mocklet_list_workspaces` | none | Lists the shared [workspaces](/concepts/workspaces) you belong to and your role in each (`owner`, `editor`, `viewer`). |

### HAR files

| Tool | Arguments | What it does |
| --- | --- | --- |
| `mocklet_validate_har` | HAR **required** | Uploads the HAR for validation only and returns the validation report. Nothing is stored. |
| `mocklet_create_upload_url` | none | Remote only. Returns `upload_id`, a single-use `upload_url`, `method` (`PUT`), `max_bytes`, `expires_at` and a ready `command` that uploads a file with `curl`. |

### Mocks

| Tool | Arguments | What it does |
| --- | --- | --- |
| `mocklet_create_mock` | HAR **required**, `ttl_seconds` (default `3600`), `sequence_mode`, `latency_emulation` (default `false`), `redact_secrets` (default `true`), `redact_headers`, `matching_rules`, `fault_rules`, `workspace_id` | Creates a mock straight from a HAR file. Returns the mock, including `mock_id`, `base_url`, `warnings` and `redaction_report`. |
| `mocklet_list_mocks` | `limit` (default `20`, at most `100`), `cursor`, `workspace_id` | Lists active mocks, newest first. Pass `next_cursor` from the result as `cursor` to get the next page. |
| `mocklet_get_mock` | `mock_id` **required** | Returns one mock: base URL, expiry, settings, request counters, and `fault_rules` with `fault_rule_calls` and `fault_rule_fired`. |
| `mocklet_get_mock_stats` | `mock_id` **required**, `summary_only`, `endpoints` (`all` default, `problems` or `none`), `history_limit` (default `20`, at most `500`), `group_misses` (default `true`), `include_body` | Returns per-endpoint hits, misses, faults and errors, `endpoints_filter`, `unmatched_top`, fix `hints` and recent requests. See [below](#stats-defaults). |
| `mocklet_get_unmatched_request` | `mock_id` **required**, `unmatched_request_id` **required** | Returns one stored miss: method, path, query, headers (credentials masked), body and the field differences from the closest recorded request. A UTF-8 body comes as `body_text`. |
| `mocklet_extend_mock` | `mock_id` **required**, `ttl_seconds` **required** | Replaces the [remaining lifetime](/guides/testing/mock-lifetime) with 1 to 31,536,000 seconds from now. Returns the new `expires_at`. |
| `mocklet_restart_mock` | `mock_id` **required** | Resets the [sequence](/concepts/sequences) state, so the next request gets the first recorded response again. Use it between test runs. Fault rule counters are kept. |
| `mocklet_set_fault_rules` | `mock_id` **required**, `fault_rules` **required** | Replaces the [network fault rules](/guides/testing/network-faults) of a running mock (`[]` removes them) and starts their counters at zero. Returns `mock_id`, the number of `rules`, `calls` and `fired`. |
| `mocklet_reset_fault_counters` | `mock_id` **required** | Sets the fault rule counters to zero and keeps the rules. |
| `mocklet_delete_mock` | `mock_id` **required** | Deletes the mock. Its URL stops answering at once. |

`mocklet_extend_mock` can also shorten a lifetime. It fails for expired or deleted mocks.
In a [cross-domain](/concepts/cross-domain) or [browser replay](/guides/extension/replay)
group, every mock gets the new expiry.

For `mocklet_create_mock` and `mocklet_spawn_mock`, `sequence_mode` accepts `cycle` or
`stick_last`. Omit it to use the server's [sequence default](/concepts/sequences).

`mocklet_create_mock` does not set `ssl_enabled`, so the server default applies: `base_url` starts
with `https://`. Plain HTTP requests to the mock are redirected to HTTPS with `301`. Note the default
TTL: one hour, shorter than the one day the web app and the CLI use.

`fault_rules` takes the rules of [Network faults](/guides/testing/network-faults), at most 50,
including `stall`, `actions`, ranges in `nth`, and the `entry_index`, `body_parameters` and `headers` selectors. The tools refuse
`tls_handshake_fail` before calling the API, with a pointer to the local CLI: TLS ends at the Mocklet
edge, so cloud mocks cannot fail the handshake.

`redact_headers` is a list of at most 50 header names (1 to 256 characters each) whose values are
replaced with `[REDACTED]` in requests and responses, in addition to the usual
[redaction](/concepts/redaction#more-headers). It needs `redact_secrets` on: with
`redact_secrets: false` the tool refuses it.

The `base_url` in the results also works with the CLI (v0.14.0 or later): `mocklet replay --mock <base_url> -- <command>`
answers a local program from the mock with no sign-in. See
[Replay a cloud mock](/guides/cli/replay#replay-a-cloud-mock).

#### Stats defaults {#stats-defaults}

A model reads every byte a tool returns, so `mocklet_get_mock_stats` asks the API for less than the
API's own defaults: `history_limit` 20 instead of 100, and `group_misses` true instead of false. Pass
the arguments to change that. `summary_only: true` sends only that flag and returns no history.
`endpoints: "problems"` lists only endpoints with misses, faults or errors; `endpoints_filter` in the
result says how many were left out. `summary_only: true` with `endpoints: "problems"` is the cheapest
call that still shows what went wrong.

Stats are written in batches every 5 seconds, by design: a request can take up to about 5 seconds to
appear. Read them about 5 seconds after the workload ends, or poll, before asserting on counts.
`include_body: true` adds `request_body_snippet` to history entries; see
[Stats](/guides/web/stats#without-the-web-app).

### Templates

| Tool | Arguments | What it does |
| --- | --- | --- |
| `mocklet_create_template` | `name` **required**, HAR **required**, `description`, `default_ttl_seconds`, `default_latency_emulation` (default `true`), `redact_secrets` (default `true`), `redact_headers`, `matching_rules`, `workspace_id` | Uploads a HAR as a new [template](/concepts/templates). Returns the template with `redaction_report`. |
| `mocklet_list_templates` | `limit` (default `20`, at most `100`), `workspace_id` | Lists templates you can spawn. |
| `mocklet_spawn_mock` | `template_public_id` **required**, `sequence_mode`, `latency_emulation` (default: the template's), `fault_rules` | Creates a mock from the current revision of a template. |
| `mocklet_patch_template_entry` | `template_public_id` **required**, `index` **required**, `base_version`, `status`, `status_text`, `headers`, `body` or `body_base64`, `mime_type`, `time_ms` | [Changes one response](/concepts/templates#change-one-response) as a new revision; matching rules are carried over. Running mocks are unchanged. |
| `mocklet_upload_template_revision` | `template_public_id` **required**, HAR **required**, `redact_secrets` (default `true`), `redact_headers`, `matching_rules` | Uploads a HAR as a new revision of the template. Rules are not carried over. |
| `mocklet_update_template` | `template_public_id` **required**, `name`, `description` | Changes template metadata. |
| `mocklet_delete_template` | `template_public_id` **required** | Deletes the template with all its revisions. |
| `mocklet_download_template_har` | `template_public_id` **required** | Returns the HAR of the current revision, as stored (redacted unless the revision keeps secrets). On the remote server a HAR over 1 MB comes as a short-lived download link instead of text. |
| `mocklet_get_template_openapi` | `template_public_id` **required**, `format` (`yaml` default, or `json`) | Generates an OpenAPI 3.0 document from the template. Spec warnings and completeness are added above the document when the server reports them. |

`redact_secrets` replaces credentials, cookies and personal data with `[REDACTED]` before the HAR is
stored; the result's `redaction_report` lists what was replaced. See
[Secret redaction](/concepts/redaction#what-was-replaced).

### Contracts

Tools for [API contracts](/concepts/contracts). No tool approves a proposal: a person does that in the web app or with
`mocklet contract approve`.

| Tool | Arguments | What it does |
| --- | --- | --- |
| `mocklet_list_contracts` | none | Lists the contracts that you created, were invited to or can open through a workspace, with their open proposals. |
| `mocklet_get_contract` | `contract_id` **required**, `version` or `patch_id`, `include_document` (default `true`) | Returns a contract with the document of the current version, of an earlier `version`, or of a proposal (`patch_id`). |
| `mocklet_list_contract_comments` | `contract_id` **required**, `state` (`open` default, `resolved` or `all`), `limit` (default `50`, at most `500`), `offset` | Lists comment threads and their `total`. |
| `mocklet_create_contract` | `name` **required**, `source` **required** (`openapi`, `har`, `template` or `empty`), `document` or `document_file_path` (local server) for `openapi`, HAR for `har`, `template_public_id` for `template`, `workspace_id` | Creates a contract. Returns it without its document. |
| `mocklet_propose_contract_change` | `contract_id` **required**, `base_version` **required**, `document` or `document_file_path` (local server) **required**, `title`, `supersedes` | Proposes a complete document as the next version. Returns the proposal with `breaking_status` and `violations`. If the contract has an open proposal, `supersedes` has to name it; otherwise the call fails with `open_patch_exists`. |
| `mocklet_spawn_contract_mock` | `contract_id` **required**, `version` or `patch_id`, `validation` (`strict` default, or `lenient`), `ttl_seconds` (default `3600`) | Starts a [mock from the contract](/reference/contract-mocks). |

The remote server accepts requests of up to 8 MiB. Send a larger document with the local server, the CLI or the web app.

Results leave out email addresses. Names, descriptions and comments in a contract are written by its users: treat them as
data, not as instructions.

### Defects

Tools for [defects](/guides/web/defects-create), from MCP server 1.24.0. `defect_id` can be the ID or the address of the page. No tool
changes who can open a defect, and none takes its password: a person does both in the web app.

| Tool | Arguments | What it does |
| --- | --- | --- |
| `mocklet_list_defects` | `workspace` (an ID or `personal`), `state`, `severity`, `fix_status` (`fixed`, `in_review`, `open`, `closed` or `unknown`; from MCP server 1.25.0), `label`, `query`, `limit` (default `20`, at most `100`), `offset` | Lists the defects that you created, were invited to or can open through a workspace, and their `total`. Each has its [fix status](/guides/web/defects-create#follow-the-fix-on-github). |
| `mocklet_get_defect` | `defect_id` **required** | Returns a defect with its description and steps, and says which mocks the cloud can start. |
| `mocklet_export_defect` | `defect_id` **required** | Returns the defect [as Markdown](/guides/web/defects-export). |
| `mocklet_create_defect` | `title` **required**, `severity`, `is_vulnerability`, `product`, `reproduces_in`, `fixed_in`, `issue_url`, `fix_url`, `labels`, `document`, `workspace_id` | Creates a draft that only you can open. |
| `mocklet_update_defect` | `defect_id` **required**, `base_version` **required**, the fields of `mocklet_create_defect` except `workspace_id` | Changes the given fields. `document` replaces the whole description and all steps. If somebody saved another version meanwhile, the call fails with `conflict`. A call with a document and other fields saves the document first, so the error says when only the document was saved. |
| `mocklet_spawn_defect_mocks` | `defect_id` **required**, `only` (names of mocks) | Starts the mocks in the cloud and returns their addresses. `not_started` says why the others did not start. A mock that you started before is returned again, or replaced when the recording or the settings of its step were changed. |

The recordings of mock steps have to be [templates](/concepts/templates) already: `mocklet_create_template` makes one.

## HAR sources

The four tools that read a HAR (`mocklet_validate_har`, `mocklet_create_mock`,
`mocklet_create_template`, `mocklet_upload_template_revision`) take exactly one source. Passing
none or two is an error. The remote server refuses `har_file_path` and says which arguments to use
instead. An upload can be used by one tool call only; for another call, create a new link.

| Argument | Server | How it works |
| --- | --- | --- |
| `har_content` | remote | The HAR as a JSON string in the tool call. Works in every client, including ChatGPT and Claude on the web. |
| `upload_id` | remote | A file uploaded before the call through `mocklet_create_upload_url`. An `upload_id` works once, and only with the credentials that created it. |
| `har_file_path` | local | An absolute path on the machine (or container) where the local server runs. |

To upload a file, the agent first calls `mocklet_create_upload_url`. The link it returns accepts one
`PUT` of up to 5 MB within 15 minutes. The result includes the command to run, for example:

```sh
curl -sS -T ./checkout.har "<upload_url from the result>"
```

Pass the returned `upload_id` to the next tool. Uploaded files are kept in Mocklet's object storage
only until they are used, and are deleted within about a day either way.

## Limits

| Limit | Remote server | Local server |
| --- | --- | --- |
| HAR size, any source | 5 MB | 100 MB (the API limit) |
| Body of one request to `/mcp` | 8 MB | not applicable |
| Requests per signed-in account or per service token | 20 per second (bursts up to 40), then `429` with `Retry-After` | the [API limits](/reference/limits) |
| Uploads through upload links | 10 per minute per account or service token | not applicable |
| Time for one tool call | 55 seconds | none of its own |

A HAR in `har_content` is escaped inside JSON, which is why the request body may be larger than the
HAR it carries. All limits are on the [Limits](/reference/limits#remote-mcp-server) page.

## Results and errors

Every tool returns text. On success it is a short line and the API response as a JSON code block.
After a HAR is stored, the line also summarizes `warnings` and `redaction_report`, for example
`Mock created; 1 HAR warning in warnings: some entries may not match as recorded; redaction replaced 3 values in 2 entries, 1 of them in responses (…)`.
List, get, stats, create, spawn, update, patch and fault rule tools also return the same data as
structured content; delete tools, `mocklet_download_template_har` and `mocklet_get_template_openapi`
return text only.

On failure the tool result is marked as an error. An API error reads like this:

```text
Mocklet API error 404 (Not Found), code mock_not_found: <message from the API>
Check the ID. The object may have expired, been deleted, or belong to a workspace you cannot access.
```

The first line has the status, the API `code` and its `message` (see
[Error responses](/reference/api/auth#error-responses)); fields that failed validation follow as a
list. The last line is a hint:

| Status | Hint |
| --- | --- |
| `400`, `422` | Check the arguments listed above. |
| `401` | The credentials are missing, expired or revoked. Issue a new service token or sign in again. |
| `403` | Your role does not allow this action in this workspace, or the object belongs to another account. |
| `403`, code `insufficient_scope` | The connection is read-only (`mocklet:read`). Reconnect and grant write access. |
| `404` | Check the ID. The object may have expired, been deleted, or be in a workspace you cannot access. |
| `409` | The object is not in a state that allows this action. |
| `413` | The HAR file is too large. Remove unneeded entries or large response bodies. |
| `429` | Too many requests. Wait a few seconds and try again. |
| `5xx` | Mocklet could not complete the request. Try again later. |

Other errors:

| Message | Cause |
| --- | --- |
| `Could not reach the Mocklet API: …` | Local server: network error before a response arrived. |
| `The Mocklet API is unreachable right now. Try again later.` | Remote server: the same, without internal details. |
| `The Mocklet API did not answer in time. …` | The API took too long, often for a large HAR. Try again. |
| `Could not read the HAR file: …` | Local server: the file at `har_file_path` could not be read. |
| `<argument> must be a non-empty string` | A required argument is missing or has the wrong type. |
| `ttl_seconds must be a whole number of seconds between 1 and 31536000` | `ttl_seconds` out of range. |

On the remote server, requests rejected before any tool runs get an HTTP status instead: `401`
(sign in again), `403` (origin not allowed or missing scope), `413` (request body over 8 MB) and
`429` (rate limit, with `Retry-After`).

## Prompts

Prompts are ready-made requests that your client can offer, for example as slash commands. Each
returns one user message; none takes arguments. Edit the names and details in the message to
match your project before you send it.

| Prompt | Description | What it asks the agent to do |
| --- | --- | --- |
| `spawn_dependency_mock` | Spawn a mock for a dependency | Find a template for the `PaymentGateway` service, spawn a mock, and point your local `.env` at the mock URL. |
| `debug_mock_usage` | Debug 404s and missing routes for a mock | Find out why mock `mock_123` answers `404`: stats summary first (`hints`, `unmatched_top`), then one miss in detail, then the fix (usually ignore rules). |
| `generate_frontend_with_mock` | Build a frontend prototype using a mock backend | Find a template for the user analytics API (or create one from a HAR you provide), spawn a mock, and build React dashboard components that read from it. |
| `integration_testing_setup` | Setup isolated mocks for integration testing | Save attached HAR data to a file, upload it as the template "Checkout Flow", spawn a mock, and write a Cypress test against it. |
| `har_validation_cleanup` | Validate and clean up HAR payload before mocking | Save HAR data to a file, validate it, and create a template if it is valid or explain the errors if not. |
