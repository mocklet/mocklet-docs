---
title: "MCP tools and prompts"
description: "Every tool and built-in prompt of the Mocklet MCP server, with arguments, defaults and the API call behind each."
type: reference
prerequisites: [/integrations/mcp]
related: [/get-started/mcp, /reference/api/, /reference/api/auth]
---

# MCP tools and prompts

The Mocklet MCP server (`mocklet-mcp`) talks to your AI client over stdio and calls the Mocklet
[Management API](/concepts/glossary#management-api) on its behalf. It exposes tools and prompts; it has no resources. To install and
configure it, see [MCP server](/integrations/mcp).

## Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `MOCKLET_SERVICE_TOKEN` | none | Token sent as `Authorization: Bearer`. Use a [service token](/reference/api/auth#service-tokens). Without it the server starts, prints a warning to stderr, and every call fails with `401`. |
| `MOCKLET_API_URL` | `https://mocklet.io` | Base URL of the Management API. Change it only for a self-hosted server. |

The server logs to stderr only, so stdout stays free for the MCP protocol.

## Tools

Arguments marked **required** must be present; the rest are optional. File paths are read by the
MCP server process, so they must be absolute paths on the machine (or container) where it runs.

### Workspaces

| Tool | Arguments | What it does |
| --- | --- | --- |
| `mocklet_list_workspaces` | none | Lists the shared [workspaces](/concepts/workspaces) you belong to and your role in each (`owner`, `editor`, `viewer`). |

Tools that take `workspace_id` work in your personal scope when it is omitted.

### HAR files

| Tool | Arguments | What it does |
| --- | --- | --- |
| `mocklet_validate_har` | `har_file_path` **required** | Uploads the HAR for validation only and returns the validation report. Nothing is stored. |

### Mocks

| Tool | Arguments | What it does |
| --- | --- | --- |
| `mocklet_create_mock` | `har_file_path` **required**, `ttl_seconds` (default `3600`), `sequence_mode`, `workspace_id` | Creates a mock straight from a HAR file. Returns the mock, including `mock_id` and `base_url`. |
| `mocklet_list_mocks` | `search_query`, `limit` (default `5`), `workspace_id` | Lists active mocks. |
| `mocklet_get_mock_stats` | `mock_id` **required** | Returns per-endpoint hits and misses, the top unmatched reasons and recent requests of a mock. See [Stats](/reference/runtime#stats). |
| `mocklet_extend_mock` | `mock_id` **required**, `ttl_seconds` **required** | Replaces the [remaining lifetime](/guides/testing/mock-lifetime) with 1 to 31,536,000 seconds from now. Returns the new `expires_at`. |
| `mocklet_restart_mock` | `mock_id` **required** | Resets the [sequence](/concepts/sequences) state, so the next request gets the first recorded response again. |
| `mocklet_delete_mock` | `mock_id` **required** | Deletes the mock. Its URL stops answering at once. |

`mocklet_extend_mock` can also shorten a lifetime. It fails for expired or deleted mocks.
In a [cross-domain](/concepts/cross-domain) or [browser replay](/guides/extension/replay)
group, every mock gets the new expiry.

For `mocklet_create_mock` and `mocklet_spawn_mock`, `sequence_mode` accepts `cycle` or
`stick_last`. Omit it to use the server's [sequence default](/concepts/sequences).

`mocklet_create_mock` does not set `ssl_enabled`, so the server default applies: `base_url` starts
with `http://`. The mock answers over HTTPS too, and plain HTTP requests are redirected to it with
`301`. Note the default TTL: one hour, shorter than the one day the web app and the CLI use.

### Templates

| Tool | Arguments | What it does |
| --- | --- | --- |
| `mocklet_create_template` | `name` **required**, `har_file_path` **required**, `description`, `default_ttl_seconds`, `workspace_id` | Uploads a HAR as a new [template](/concepts/templates). |
| `mocklet_list_templates` | `search_query`, `limit` (default `5`), `workspace_id` | Lists templates you can spawn. |
| `mocklet_spawn_mock` | `template_public_id` **required**, `sequence_mode` | Creates a mock from the current revision of a template. |
| `mocklet_upload_template_revision` | `template_public_id` **required**, `har_file_path` **required** | Uploads a HAR as a new revision of the template. |
| `mocklet_update_template` | `template_public_id` **required**, `name`, `description` | Changes template metadata. |
| `mocklet_download_template_har` | `template_public_id` **required** | Returns the HAR of the current revision, as stored (redacted unless the revision keeps secrets). |
| `mocklet_get_template_openapi` | `template_public_id` **required**, `format` (`yaml` default, or `json`) | Generates an OpenAPI 3.0 document from the template. Spec warnings and completeness are added above the document when the server reports them. |

### Results and errors

Every tool returns text. On success it is a short line and the API response as a JSON code block.
On failure the tool result is marked as an error, with one of these messages:

| Message | Cause |
| --- | --- |
| `API Error <status>: <body>` | The API answered with an error status. The body is the API error JSON. See [Error responses](/reference/api/auth#error-responses). |
| `Request failed: …` | Network error before a response arrived. |
| `Failed to prepare request: …` | The HAR file could not be read. |
| `<argument> must be a string` | A required argument is missing or has the wrong type. |

## Prompts

Prompts are ready-made requests that your client can offer, for example as slash commands. Each
returns one user message; none takes arguments. Edit the names and details in the message to
match your project before you send it.

| Prompt | Description | What it asks the agent to do |
| --- | --- | --- |
| `spawn_dependency_mock` | Spawn a mock for a dependency | Find a template for the `PaymentGateway` service, spawn a mock, and point your local `.env` at the mock URL. |
| `debug_mock_usage` | Debug 404s and missing routes for a mock | Fetch the stats of mock `mock_123` and explain why recent requests got `404` (missed routes, ignore rules). |
| `generate_frontend_with_mock` | Build a frontend prototype using a mock backend | Create a template with realistic analytics data, spawn a mock, and build React components that read from it. |
| `integration_testing_setup` | Setup isolated mocks for integration testing | Save attached HAR data to a file, upload it as the template "Checkout Flow", spawn a mock, and write a Cypress test against it. |
| `har_validation_cleanup` | Validate and clean up HAR payload before mocking | Save HAR data to a file, validate it, and create a template if it is valid or explain the errors if not. |
