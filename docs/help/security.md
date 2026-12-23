---
title: "Security and privacy"
description: "What Mocklet stores from your recordings, who can reach a mock, how long data is kept, and how to report a vulnerability."
type: concept
related: [/concepts/redaction, /concepts/workspaces, /self-hosting/security]
---

# Security and privacy

Mocklet stores what you record and serves it back to anyone who calls a mock URL. This page explains
what that means for your data. The legal text is the [privacy policy](https://mocklet.io/privacy).

## What Mocklet stores

| Data | Where it comes from | Kept until |
| --- | --- | --- |
| Account: email, optional display name, password hash or Google account ID | Sign-up | You ask us to delete the account |
| Recorded traffic: URLs, headers, bodies, status codes, timings | HAR files you upload or recordings you send from the extension | The mock expires or is deleted; for a template, until you delete it |
| Mock settings and ignore rules | You | As the mock or template |
| Stats and unmatched requests | Requests sent to your mocks | As the mock |

The extension also keeps your session, settings and [environment mappings](/guides/extension/environments)
in the browser until you sign out or remove it.

## Secrets in recordings

A recording made while signed in contains session cookies, tokens and often personal data. By
default the web app and the extension keep them, because many flows only replay correctly with the
original values. Turn on **Settings → Privacy → Redact secrets before upload** to replace them with
`[REDACTED]` before anything is stored. The [Management API](/reference/api/) redacts by default.
[Secret redaction](/concepts/redaction) lists what is replaced and what is not.

Whatever the setting, record with test accounts and test data, not production sessions.

## Who can reach a mock

- **The mock URL** has no access control: anyone who knows it can call the mock and read the recorded
  responses. Mock IDs are random, but treat the URL like a secret link if the recording holds anything
  sensitive.
- **Managing** a mock, a template or its stats, except mocks started from a share link (below), needs a signed-in user or a
  [service token](/guides/teams/service-tokens), and a role in the workspace that owns it. See
  [Workspaces and roles](/concepts/workspaces).
- **Template exports** need the same. The one exception: when a template's
  [public docs](/guides/web/export) are turned on, anyone with the template ID can read its generated
  OpenAPI document, Postman collection and docs page. A HAR download always needs access.
- **Share links.** When you [share a template](/guides/web/share-template), anyone with the link can start
  a temporary mock of it and see the recording. You see how many mocks were started, never what was sent
  to them. Whoever starts such a mock gets a token that reads its stats, resets and deletes it, without
  an account. Links always expire and can be revoked.
- **What exports contain.** The OpenAPI document and the Postman collection hide the values of sensitive
  query parameters, such as tokens; other recorded values can appear in them. A HAR download contains
  what the revision stored, including any cookies and tokens that were not redacted.

## Requests sent to your mocks

Unmatched requests are stored so the [stats](/guides/web/stats) can show why they missed: up to 500 per
mock, with up to 64 KB of each body. Credentials in their headers are masked. Mocklet does not store the
caller's IP address or CDN headers (`X-Forwarded-For`, `X-Real-Ip`, `Forwarded`, `Cf-Connecting-Ip`,
`True-Client-Ip`, `Cf-Ipcountry` and the other `Cf-` headers, `Cdn-Loop`, `X-Forwarded-Host`, `Via` and
similar). Other headers and bodies are stored as sent. They are deleted with the mock.

## Service tokens

A service token is shown once when it is created and is stored only as a hash. Revoke a token as soon
as it is no longer needed or may have leaked; it stops working at once. Give each CI system its own
service user so you can revoke one without the others.

## Self-hosted installations

On a [self-hosted](/self-hosting/) server your data stays in your installation. The server makes two
optional requests to mocklet.io: an update check, on by default, and telemetry, off by default. See
[Telemetry and update checks](/self-hosting/telemetry) and [Security](/self-hosting/security).

## Report a vulnerability

Write to [security@mocklet.io](mailto:security@mocklet.io); the contact is also published at
[mocklet.io/.well-known/security.txt](https://mocklet.io/.well-known/security.txt). Include the affected component and
version, steps to reproduce and the impact. Use synthetic data, and leave tokens, passwords and
personal data out of logs and screenshots. We will answer privately and coordinate a fix and its
disclosure with you; please give us time to release the fix before publishing details.

For the self-hosted server you can also open a
[confidential issue](https://gitlab.com/keystr0ke/mocklet-self-hosted/-/issues/new?issue[confidential]=true)
in the self-hosting repository.
