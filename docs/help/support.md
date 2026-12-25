---
title: "Support"
description: "How to get help with Mocklet, report a bug or a vulnerability, and what to include so we can help quickly."
type: reference
related: [/help/troubleshooting, /help/faq, /help/changelog]
---

# Support

## Check the service status

If Mocklet Cloud does not respond, look at [status.mocklet.io](https://status.mocklet.io) first. It shows
whether the web app, the API, sign-in, mocks and the MCP server are up. The page is hosted separately from
Mocklet, so it stays available during an outage. It does not cover self-hosted servers.

## Before you write

Most questions are answered in these pages:

- [Troubleshooting](/help/troubleshooting): uploads, misses, the extension and the CLI.
- [FAQ](/help/faq): what Mocklet does and does not do.
- The mock's [stats](/guides/web/stats) explain every request that did not match a recording.

## Contact

| For | Write to |
| --- | --- |
| Questions, bugs and account requests, such as deleting your account | [support@mocklet.io](mailto:support@mocklet.io) |
| Privacy and data handling | [privacy@mocklet.io](mailto:privacy@mocklet.io) |
| Security vulnerabilities | [security@mocklet.io](mailto:security@mocklet.io); see [Report a vulnerability](/help/security#report-a-vulnerability) |
| Self-hosting licenses and partnerships | [contact@mocklet.io](mailto:contact@mocklet.io) |

## Report a bug

Include:

- what you did, what you expected and what happened;
- where: web app, extension (browser and version), CLI (`mocklet version`), MCP server or a plugin;
- the mock ID or template ID, if the problem is with one;
- the exact error message, or the `code` from the error response, such as `endpoint_not_found`.

Do not send tokens, passwords, session cookies or real personal data. If you attach a HAR file, use a
recording of test data, or one saved with [redaction](/concepts/redaction) on. Redaction is off by default in the web app and
the extension: turn it on before you record or upload.

## Open-source integrations

The CLI, the MCP server, the Playwright and pytest plugins, the Insomnia plugin, the API contract and
the self-hosting files are public on GitLab. Bugs in them can also be reported as issues in their
repositories; the links are on each [integration](/integrations/) page.

## Documentation

Found a mistake in these pages? Use **Edit this page** at the bottom of the page, or open an issue in
the [documentation repository](https://gitlab.com/keystr0ke/mocklet-docs).
