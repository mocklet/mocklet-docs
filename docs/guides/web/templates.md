---
title: "Manage templates"
description: "Save a recording as a template, spawn mocks from it, edit entries, publish and compare revisions, update the HAR and delete templates in the web app."
type: guide
prerequisites: [/guides/web/create-mock]
related: [/concepts/templates, /guides/web/share-template, /guides/web/export, /guides/testing/export-import]
---

# Manage templates

A [template](/concepts/templates) keeps a recording so you can create mocks from it again and again,
and tracks how the recording changes in numbered revisions. This guide covers the **Templates** page of
the web app.

## Save a recording as a template

On **Choose endpoints to mock**, after you [choose endpoints](/guides/web/endpoints), choose
**Save as Template (N)**. The form asks for:

| Field | Default | Meaning |
| --- | --- | --- |
| **Name** | — | Required |
| **Description** | empty | Shown when you hover over the name in the list |
| **Default TTL (seconds)** | 3600 | Lifetime of mocks spawned without one |
| **SSL enabled by default** | on | Spawned mocks get an `https://` URL |
| **Latency emulation by default** | on | Spawned mocks wait as long as the recording did |

The form says how many entries will be saved: the selected ones, the same set **Create Mock** uses.
Choose **Save Template**. The template is created in the workspace selected at the top, with its first
revision, `v1`. Ignore rules you set on the endpoints page are saved with it.

## The Templates page

![Templates page with the revisions of Coffee shop expanded](/screenshots/web/template-revisions.webp)

Each row shows the name, the current revision (`v2 · 5 endpoints`), the tag **Secrets redacted** if
secrets were replaced in it, and the creation date. The actions:

| Action | What it does |
| --- | --- |
| **Spawn Mock** | Creates a mock from the current revision with the template's defaults. It appears in **My Mocks** |
| **Edit** | Opens the template editor |
| **Revisions** | Lists all revisions below the row |
| **Update HAR** | Uploads a HAR file as the next revision |
| **Delete** | Deletes the template |
| **⋮** | **Share**, see [Share a template](/guides/web/share-template); **Download HAR**, **Postman**, **OpenAPI**, see [Export to HAR, Postman, OpenAPI](/guides/web/export) |

In a [workspace](/concepts/workspaces), viewers see only **Spawn Mock**, **Revisions** and **⋮** without **Share**.

To spawn with another lifetime or options, use the CLI:
`mocklet template spawn <template-id> --ttl-seconds 604800`. See
[Spawning a mock](/concepts/templates#spawning-a-mock).

## Edit entries

**Edit** opens the editor with every entry of the current revision. Filter the list by URL, then choose
an entry. Its tabs are:

- **Request** and **Response**: the recorded request and response as JSON. A JSON body is shown
  parsed, so you edit it as JSON rather than as a string.
- **Raw**: the whole HAR entry.
- **Match**: what a request needs to get this response, with **Compare** / **Ignore** per field, as on
  the [endpoints page](/guides/web/endpoints#make-the-mock-ignore-volatile-fields).

![The template editor with the response of GET /products/1, status changed to 503](/screenshots/web/template-editor.webp)

Change what you need, for example the `status` of a response. **Format** reindents the JSON,
**Reset entry draft** drops your changes to this entry, and **Modified** shows only the entries you
changed. Switching an entry off excludes it from the new revision.

Then choose one of:

- **Save** publishes your changes as the next revision. The app asks
  `Publish revision v2? 1 entries modified` first. New mocks use the new revision.
- **Save as copy** creates a new template instead, with the name `<name> copy` and the same form as
  **Save as Template**. To copy only some entries, tick **Select this entry for copy** on each of them first; the form then
  offers **Use only selected (N of M)**.
- **Discard** closes the editor without saving.

Saving is refused with a message when the JSON is invalid, when no entry is left, or when nothing
changed.

::: tip Make one endpoint fail
To test how your app handles an error, edit the `status` of one response, for example to `503`, and
save. A mock spawned from the new revision returns `503` with the recorded body for that request, and
the recorded answers for the rest. More ways are in
[Latency, SSL and failures](/guides/web/latency-failures#simulate-failures).
:::

## Revisions

**Revisions** expands a list below the template:

```text
v1 · 5 endpoints · 7 entries · 12/18/2026, 3:06:14 AM · <author>
v2 · 5 endpoints · 7 entries · 12/18/2026, 3:16:20 AM · <author>
```

The latest is the current revision. **OpenAPI** next to a revision downloads the OpenAPI document
generated from that revision, which lets you compare two revisions with any diff tool. Choose
**Revisions** again to close the list.

Mocks already running keep the revision they were spawned from. Old revisions are kept, but new mocks
are always spawned from the current one in the web app.

## Update the HAR

When the real API changes, record it again and choose **Update HAR**. Pick the new `.har` file; it
becomes the whole HAR of the next revision. To merge a new recording into the existing one instead of
replacing it, use the CLI:

```sh
mocklet template revisions accumulate <template-id> new-session.har
```

## Rename or change defaults

The web app has no rename form. Use the CLI:

```sh
mocklet template update <template-id> --name "Coffee shop v2" --default-ttl 86400
```

`--description`, `--default-ssl` and `--default-latency` work the same way; HTTPS and latency
emulation are on unless you pass `--default-ssl=false` or `--default-latency=false`. See the
[CLI reference](/reference/cli/#mocklet-template-update).

## Delete a template

**Delete** removes the template and all its revisions at once.

::: warning No confirmation
**Delete** acts immediately and cannot be undone. Mocks already spawned from the template keep running
until they expire. [Share links](/guides/web/share-template) of the template and the mocks started from
them stop working.
:::

## Find every endpoint you have recorded

**Shadow API Inventory** at the top of the page lists every endpoint across the templates of the
workspace: method, path, environments, the templates it appears in, and the authentication schemes seen
in the recordings. Use it to find endpoints nobody documented.
