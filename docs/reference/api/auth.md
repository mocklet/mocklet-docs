---
title: "Authentication"
description: "How Management API requests authenticate: user JWTs, service tokens, OAuth for AI clients, runner tokens for hybrid runners, and the error format."
type: reference
related: [/reference/api/, /guides/teams/service-tokens, /guides/teams/connected-apps, /reference/mcp, /reference/cli/, /reference/limits]
---

# Authentication

Every [Management API](/concepts/glossary#management-api) call except sign-in, sign-up and `GET /api/v1/auth/config` needs a token in
the `Authorization` header:

```http
Authorization: Bearer <token>
```

The scheme must be exactly `Bearer`, followed by one space and the token. Mock URLs (the
[runtime](/reference/runtime)) need no token.

## Token types

| Token | Looks like | Lifetime | Use it for |
| --- | --- | --- | --- |
| User JWT | `eyJ…` | 24 hours | The web app, the extension, the CLI after `mocklet auth login`, quick scripts. |
| Service token | `mst_<id>_<secret>` | 1 second to 1 year, chosen at creation | CI, the MCP server, test plugins: anything that runs without a person. |
| Runner token | `mrt_…` | 1 hour to 2 years, or no expiry | A self-hosted [hybrid runner](/self-hosting/hybrid-runner) that serves a workspace's cloud mocks. Nothing else. |
| OAuth access token | `eyJ…` | 1 hour, renewed with a refresh token | An AI client connected to the [remote MCP server](/integrations/mcp#remote-server-recommended). Only the MCP server accepts it. |

The server tells them apart by their form: a token that starts with `mst_` is checked as a service
token, any other token as a JWT. Runner tokens work only on the `/api/v1/runner/` endpoints.

## User JWT

### Email and password

```bash
curl -s https://api.mocklet.io/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email": "you@example.com", "password": "<password>"}'
```

```json
{
  "token": "eyJ…",
  "user_id": 42,
  "email": "you@example.com",
  "expires_at": 1797800000
}
```

`expires_at` is a Unix timestamp in seconds, not an RFC 3339 string. Wrong credentials return
`401 invalid_credentials`. Sign-in attempts are rate limited; see [Limits](/reference/limits).

To check a token, call `GET /api/v1/auth/me`. It returns `user_id`, `email` and `is_admin`, and
accepts only user JWTs.

### Google

The web app and the extension sign in with Google through `GET /api/v1/auth/google`, which
redirects to Google and back to the callback. The callback page hands the JWT to the window that
opened it.

The CLI uses a one-time code instead, so it never runs a local web server:

1. `POST /api/v1/auth/cli/google/start` returns `one_time_code`, `authorization_url`,
   `expires_at` and `interval_seconds`.
2. The user opens `authorization_url` in a browser and signs in.
3. The CLI polls `POST /api/v1/auth/cli/google/exchange` with `{"one_time_code": "…"}` every
   `interval_seconds`. It gets `202` with `retry_after_seconds` while the browser step is pending,
   then `200` with the same body as a password login.

The code is consumed by the first final answer (`200`, `401` or `403`). Use
`mocklet auth login --google` rather than calling these endpoints yourself.

`GET /api/v1/auth/config` tells clients which sign-in methods the server offers. A server without
Google sign-in configured answers the Google endpoints with `404 google_login_disabled`.

### Session revocation

Completing a password reset ends every session of the account. JWTs issued before the reset get
`401 session_revoked`; sign in again.

## Service tokens

A service token belongs to a *service user*, a named identity under your account. It acts on behalf
of your account: it sees your personal resources and the [workspaces](/concepts/workspaces) you belong to, with your role.
Create service users and tokens in the web app under **Settings → Service users**, or with the API:

```bash
# A user JWT from the login call above.
JWT='<token from /api/v1/auth/login>'

# Returns {"service_user_id": 101, "name": "ci", ...}.
curl -s https://api.mocklet.io/api/v1/service-users \
  -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d '{"name": "ci", "description": "GitLab CI"}'

# Use the service_user_id from the previous response.
curl -s https://api.mocklet.io/api/v1/service-users/101/tokens \
  -H "Authorization: Bearer $JWT" -H 'Content-Type: application/json' \
  -d '{"name": "main-pipeline", "expires_in_seconds": 7776000}'
```

The second call returns the raw `token` once. The server keeps only a hash, so a lost token cannot
be shown again: create a new one.

| Rule | Detail |
| --- | --- |
| Expiry | `expires_in_seconds` is required, from 1 to 31 536 000 (one year). |
| Status | `active`, `expired` or `revoked`, computed when you read the list. |
| Revoke | `DELETE /api/v1/service-users/{service_user_id}/tokens/{token_id}`. Revoked and expired tokens stay in the list for audit. |
| Last use | `last_used_at` shows the latest successful request. |
| Not allowed | Creating or listing service users and service tokens, `GET /api/v1/auth/me`, installation admin endpoints. These need a user JWT. |

Clients read the token from these places:

| Client | Where the token goes |
| --- | --- |
| CLI | `MOCKLET_TOKEN`, see [CLI configuration](/reference/cli/) |
| Local MCP server | `MOCKLET_SERVICE_TOKEN`, see [MCP tools](/reference/mcp) |
| Remote MCP server | `Authorization: Bearer` header, see [MCP server](/integrations/mcp#service-token-for-ci-and-headless-agents) |
| Plugins and CI | A masked CI variable, passed to the plugin as described in [Integrations](/integrations/) |

Never commit a token to a repository or paste it into a HAR you share.

## OAuth for AI clients

AI clients such as Claude, ChatGPT, Claude Code and Codex sign in to the
[remote MCP server](/integrations/mcp#remote-server-recommended) with OAuth 2.1. You never handle
these tokens yourself: the client runs the flow, you sign in and approve it in the browser. This
section is for client developers and for reviewing what a client gets.

### Endpoints

The authorization server is `https://auth.mocklet.io`. It publishes its metadata (RFC 8414):

```bash
curl -s https://auth.mocklet.io/.well-known/oauth-authorization-server
```

| Endpoint | Purpose |
| --- | --- |
| `https://auth.mocklet.io/oauth/authorize` | Starts the authorization. Sends the browser to the consent page. |
| `https://auth.mocklet.io/oauth/token` | Exchanges the code, and refreshes tokens. Form-encoded, as in RFC 6749. |
| `https://auth.mocklet.io/oauth/register` | Dynamic client registration (RFC 7591), public clients only. |
| `https://auth.mocklet.io/oauth/revoke` | Token revocation (RFC 7009). |
| `https://auth.mocklet.io/.well-known/jwks.json` | Public keys of the access tokens. |

The MCP server publishes its protected resource metadata (RFC 9728) at
`https://mcp.mocklet.io/.well-known/oauth-protected-resource/mcp`. Its `resource` is
`https://mcp.mocklet.io/mcp`, the value clients send as the `resource` parameter.

### The flow

1. The client identifies itself with a client ID metadata document (an HTTPS URL as `client_id`) or
   registers through `/oauth/register`. Only public clients are supported: no client secret.
2. It opens `/oauth/authorize` with PKCE (`S256`), `state`, the `redirect_uri` and
   `resource=https://mcp.mocklet.io/mcp`. The redirect URI must match exactly; for a loopback
   address (`http://localhost` or `http://127.0.0.1`) the port may differ.
3. The browser goes to the consent page at `app.mocklet.io/oauth/consent`. The user signs in if
   needed and sees the client name, the host the browser will return to, and the scopes. A client
   that returns to `localhost` gets a warning: it runs on a computer, not as a known web service.
4. **Allow** returns the browser to the client with `code`, `state` and `iss`
   (`https://auth.mocklet.io`, RFC 9207). **Deny** returns `error=access_denied`. The consent page
   expires after 10 minutes.
5. The client exchanges the code at `/oauth/token` within 60 seconds. The code works once.

### Tokens and scopes

| Item | Value |
| --- | --- |
| Access token | JWT signed with ES256, `aud` = `https://mcp.mocklet.io/mcp`. Lives 1 hour. |
| Refresh token | Opaque, starts with `mor_`, issued with the `offline_access` scope. Valid for 30 days after its last use. Every refresh returns a new one. Presenting an old one again within 30 seconds (a retry) is tolerated; later reuse revokes the grant. |
| Scopes | `mocklet:read` (read-only tools), `mocklet:write` (everything else), `offline_access`. Without a scope parameter, the client gets `mocklet:read mocklet:write`. Unknown scopes are ignored. |

An access token works only with the MCP server, not with the Management API. Scopes narrow what
the client can do, never widen it: the client acts as you, with your
[workspace roles](/concepts/workspaces).

### Connected apps and revocation

Each approved client is a *grant*, listed in the web app under **Settings → Connected apps**, where **Disconnect** revokes it. See
[Connected apps](/guides/teams/connected-apps). The same list is in the API, called with your web
sign-in (tokens of AI clients are refused with `403 oauth_token_not_allowed`):

```bash
# $JWT is a user JWT from /api/v1/auth/login, see above.
curl -s https://api.mocklet.io/api/v1/auth/oauth/grants -H "Authorization: Bearer $JWT"
curl -s -X DELETE https://api.mocklet.io/api/v1/auth/oauth/grants/42 -H "Authorization: Bearer $JWT"
```

Revoking a grant ends its refresh tokens at once. Calls with an access token already issued for it
stop working within 5 minutes.

### Service tokens instead

A client without a browser, such as a CI job, can send a [service token](#service-tokens) to the
MCP server in the `Authorization` header. It has full access and lives until it expires or you
revoke it, so prefer OAuth wherever a person is present.

## Runner tokens

Owners and editors of a workspace create runner tokens with
`POST /api/v1/workspaces/{workspace_id}/runner-tokens`. A runner token is read-only: it can list
the workspace's active mocks and download their snapshots, nothing else. The raw token is returned
once. When a token is revoked, the runner gets `401 runner_token_revoked` on its next sync, deletes
its local cache and stops serving mocks.

## Error responses

Every Management API error uses the same envelope:

```json
{
  "code": "<machine-readable code>",
  "message": "<human-readable message>",
  "details": [{"path": "<field>", "issue": "<what is wrong>"}]
}
```

`code` is stable and meant for programs; `message` is for people and can change. `details` is
optional and lists the fields that failed validation. Authentication failures:

| Status | `code` | Cause |
| --- | --- | --- |
| `401` | `unauthorized` | No `Authorization` header, or not in the `Bearer <token>` form. |
| `401` | `token_expired` | The JWT is older than its lifetime. Sign in again. |
| `401` | `invalid_token` | The token is malformed, unknown, expired or revoked. |
| `401` | `session_revoked` | The JWT was issued before a password reset. |
| `403` | depends on the endpoint | The token is valid but your role does not allow the action, for example a workspace viewer deleting someone else's mock. |
| `429` | `rate_limit_exceeded` | Too many requests from your account (service tokens count toward the account that owns them) or, without a valid token, from your IP. Wait for the time in `Retry-After`. |
| `429` | `too_many_requests` | Too many large files are processed at the moment. Wait for the time in `Retry-After`. |
| `413` | `request_too_complex` | The file has too many values to process, or the template is too large to export. See [Limits](/reference/limits#uploads). |
