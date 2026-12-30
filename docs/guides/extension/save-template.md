---
title: "Save as template"
description: "Turn a recording from the extension into a template, or into a new revision of an existing template, so you can spawn mocks and replay it later."
type: guide
prerequisites: [/guides/extension/capture]
related: [/concepts/templates, /guides/web/templates, /guides/extension/replay]
---

# Save as template

A mock lives for a limited time. A [template](/concepts/templates) keeps the recording: you spawn
fresh mocks from it, share it with a [workspace](/concepts/workspaces), and replay it on a live site
as a scenario. This guide saves a recording from the extension as a template.

## Save a new template

1. [Record the flow](/guides/extension/capture) and choose **Recording... Stop**.
2. Choose **Continue in Mocklet**. The recording opens in the web app on
   **Choose endpoints**.
3. In the workspace switcher at the top, pick where the template goes: **Personal** or a team
   workspace. Scenarios in a workspace are available to every member for replay.
4. [Choose the endpoints](/guides/web/endpoints) the template keeps, and set ignore rules for fields
   that change on every call.
5. Choose **Continue with N entries**, then **Save a template only**. Give the template a **Name** that says what the flow is, such as
   `Checkout: card declined`, since the replay panel lists scenarios by name.
6. Choose **Save Template**.

![The Save as Template dialog with the name Checkout: card declined and default lifetime, SSL and latency](/screenshots/web/save-template.webp)

The form also sets the defaults of mocks spawned from the template: lifetime, HTTPS and latency.
See [Manage templates](/guides/web/templates#save-a-recording-as-a-template).

::: tip One flow per template
For replay, save each flow as its own template: "happy path", "card declined", "empty cart". You
switch between them in the replay panel, and each starts from its first response.
:::

## Update an existing template

When the site changes, record the flow again and add it to the template as its next
[revision](/concepts/glossary#revision). Mocks and scenarios started after that use the new revision.

1. Record the flow and choose **Download HAR** in the Mocklet panel.
2. In the web app, open **Templates** and choose **⋮ → Update HAR** next to the template.
3. Pick the downloaded file.

The file becomes the whole HAR of the new revision. To merge it into the current revision instead,
use the CLI:

```sh
mocklet template revisions accumulate <template-id> recording.har
```

Ignore rules are not carried over to a revision uploaded this way. Add them again in the template
editor if the flow needs them; see [Edit entries](/guides/web/templates#edit-entries).

## Secrets in templates

A template stores the recording as it was uploaded. Whether secrets were replaced is decided when
each revision is stored, by the **Redact secrets before upload** setting, and is shown as
**Secrets redacted** on the **Templates** page. A template that kept secrets has the real tokens of
the account you recorded with, and every member of its workspace can download them. Record with a
test account. See [Secret redaction](/concepts/redaction).
