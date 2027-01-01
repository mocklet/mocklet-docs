---
title: "Create a defect"
description: "Describe a bug so that others can reproduce it: details, a description, mocks from your templates and HTTP calls from curl or a HAR file."
type: guide
prerequisites: [/concepts/templates]
related: [/guides/web/defects-share, /guides/web/defects-reproduce]
---

# Create a defect

A defect is a page with everything that somebody needs to reproduce a bug: a description, [mocks](/concepts/mocks) that
behave as the other services did, and the HTTP calls to send. Use it for bugs that depend on the answers of a third party, such
as a payment provider that drops the connection.

Open the tab **Defects** of the web app, or [app.mocklet.io/defects](https://app.mocklet.io/defects), and choose
**New defect**. You need an account, and a [template](/concepts/templates) for each service that you want to mock.

## 1. Fill in the details

Write a title that says what goes wrong, and when. Choose a **Severity**, and check **This is a vulnerability** if it is one.
**Product**, **Reproduces in**, **Fixed in**, the links to the issue and the fix, and labels are optional.

**Workspace** decides who gets access later: in a workspace, its members get access by their role once the defect is no longer
a draft. The workspace cannot be changed later.

The new defect is a draft that only you can open. From now on, changes to the draft are saved while you work.

## 2. Describe the bug

**Description** is Markdown, with tables, code blocks and task lists. Code gets colours when the fence names its
language, for example ` ```json `, ` ```python ` or ` ```fish `. Say what happens, why it matters, and what has to be
running. The preview shows it as readers see it.

## 3. Add the reproduction steps

![The reproduction steps of a draft with one mock step and the buttons to add others](/screenshots/web/defect-steps.webp)

Steps are shown in the order of the list. The arrows move one.

### Mock from template

Choose a template. The step keeps the [revision](/concepts/templates) that is current now: later revisions do not change
the defect until you choose one under **Pinned revision**.

| Setting | What it does |
| --- | --- |
| **Name in commands** | The name in the commands of the [CLI](/integrations/cli). Readers get the address of the mock `payments` as `$PAYMENTS_URL` |
| **Lifetime in the cloud** | How long the mock runs when a reader starts it |
| **HTTPS**, **Recorded latency** | As for [any mock](/guides/web/latency-failures) |
| **Edit fault rules** | [Network faults](/guides/testing/network-faults), such as a dropped connection on the first call |
| **What the reader has to do** | For example, which setting of the service has to point at this mock |

Mocks with a failing TLS handshake, or with [computed response fields](/guides/testing/computed-fields), are marked
**Runs locally only**: the cloud cannot start them, the CLI can.

::: warning Readers can download the recording
Everybody who can read the defect and has an account can start its mocks and download their recordings, even without access to the
template. Mocklet warns when a revision was stored without [removing secrets](/concepts/redaction).
:::

### HTTP call

This is the call to your own service that shows the bug. The address of the service becomes `$SERVICE_URL`, because it is
different for each reader.

![The dialog Add HTTP call with a pasted curl command and its preview without the token](/screenshots/web/defect-call.webp)

- **Paste curl**: paste the command. The preview shows what is kept.
- **Form**: enter the method, the path, headers and the body yourself.
- **From a HAR file**: choose one or more requests of a recording. The recorded answers become the actual results. The file stays in
  your browser.

Add the **Expected result** and the **Actual result**, so that a reader knows what to look for. For a call from a HAR file, add it
first, then choose **Edit** at its step.

Passwords and tokens in a pasted command or a HAR file are replaced with `[REDACTED]`. This goes by names and known formats, so
read the preview before you save. What you type into the form stays as it is, except the headers `Authorization`,
`Proxy-Authorization` and `Cookie`: their values are never stored.

### Text

A Markdown step for anything else, for example how to start the service.

## 4. Review

**Review** lists what is missing, for example a version in which the bug is present. **Open defect** shows the draft as its readers
will see it. When it is ready, [share it](/guides/web/defects-share).

## Follow the fix on GitHub

When the link to the issue is a public GitHub issue or pull request, Mocklet looks there what became of it and shows a badge
next to the severity. You do not have to come back to fill in **Fixed in**. If the link to the issue is empty or leads elsewhere, for example to Jira,
the link to the fix is used.

| Badge | What it means |
| --- | --- |
| **Reported** | The issue is open, and no pull request that closes it is open or merged |
| **Fix in review** | A pull request that closes the issue is open |
| **Fixed, not released** | The pull request is merged, but no release has it yet. Releases marked as prereleases do not count |
| **Fixed in v4.2.3** | The oldest release with the fix; releases marked as prereleases do not count. In a repository without releases it is the oldest tag, also one such as `v5.0.0-rc.1`. Without tags it is the branch |
| **Closed** | The issue was closed, but GitHub names no merged pull request |
| **Not planned** | The issue was closed as not planned or as a duplicate, or the linked pull request was closed without a merge |
| **Link unavailable** | GitHub does not find the issue, for example because the repository is private |

A merged pull request counts as the fix even when the issue is still open or was opened again. If it fixed only a part, say so in the
description.

What you write into **Fixed in** and the link to the fix always counts first. Mocklet does not change these fields, and a new status
makes no new version of the defect.

Mocklet reads only the state of the issue, its pull requests and the versions, never the text or the comments. If a pull request
does not say that it [closes the issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue),
Mocklet cannot find it: enter the fix yourself.

An open issue is checked daily, and less often after a while. The checks stop when a version with the fix is known, about half a year
after the merge when no release followed, and half a year after an issue was closed without a fix. The page says when the last check was.
Editors can choose **Check now** at any time, once in 10 minutes; the result takes a minute or two.

The link has to look like `https://github.com/acme/shop/issues/12` or `https://github.com/acme/shop/pull/12`, without anything after the
number.

**Fix status** above the list of defects and in the [public catalog](https://app.mocklet.io/defects/catalog) shows, for example,
only defects with a fix in review. **Not fixed** means an open issue without a pull request; defects without a GitHub link are under
**No upstream link**.

On a self-hosted server, from version 1.10.0, the administrator has to
[switch this on](/self-hosting/configuration#follow-the-fix-of-a-defect-on-github). Without it there are no such badges and no **Check now**.

## Change it later

**Edit** opens the same pages. Once a defect is no longer a draft, readers see a change as soon as you save it, so it is saved only
when you choose **Save**. If somebody saved another version meanwhile, Mocklet asks which one to keep. Earlier versions stay in the
[history](/guides/web/defects-discuss#see-what-changed).

When a template is deleted, its mocks in defects cannot be started any more. Mocklet says before that how many defects use it.
