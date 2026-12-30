---
title: "Export a defect"
description: "Copy a defect as Markdown into an issue of GitHub, GitLab or another tracker."
type: guide
prerequisites: [/guides/web/defects-create]
related: [/guides/web/defects-reproduce, /guides/web/defects-share]
---

# Export a defect

An issue tracker cannot start mocks, but it can show the same steps. The export of a [defect](/guides/web/defects-create) is one
Markdown text with the details, the description, the steps with their curl commands, and the link to the defect.

Choose **Export** on the page of the defect, then **Copy Markdown** or **Download .md**, and paste the text into the issue.
Everybody who can read the defect can export it.

- The text has at most 60,000 characters, so that it fits into an issue. If the defect is longer, long bodies and texts are cut and the
  link leads to the rest.
- It never has the password of the defect. The mocks still need the access that is set under
  [Share](/guides/web/defects-share).
- It is a copy. Later changes of the defect do not reach the issue.

## From a terminal

`mocklet defect export` needs CLI v0.24.0 or later. `DEFECT_URL` is the link of the defect:

```bash
mocklet defect export "$DEFECT_URL" -o defect.md
```

Together with the CLI of GitHub or GitLab, this opens an issue:

```bash
gh issue create --title "Checkout charges twice" --body-file defect.md
glab issue create --title "Checkout charges twice" --description "$(cat defect.md)"
```
