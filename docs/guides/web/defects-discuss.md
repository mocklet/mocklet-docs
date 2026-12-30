---
title: "Discuss a defect"
description: "Comment on a defect or one of its steps, answer and resolve, and see or restore earlier versions."
type: guide
prerequisites: [/guides/web/defects-create]
related: [/guides/web/defects-share, /guides/web/defects-reproduce]
---

# Discuss a defect

Comments belong to a whole [defect](/guides/web/defects-create) or to one of its steps. Everybody with a role in the defect can write
them, viewers included. People who can open the defect without a role, because it is public or they have the password, can read the
comments.

## Start a thread

Choose the speech bubble beside a step, or write under **Comments** at the end of the page for the whole defect. Send the comment with
**Send**. Comments are Markdown, like the description: links, lists and code with colours work. A number beside the bubble shows how many comments the open threads of the step have.

## Answer and resolve

- **Resolve** closes a thread; it stays under **All** and can be opened again.
- **Copy link** gives a link that opens the defect at this thread.
- You can change and delete your own comments. The creator of the defect and the owners of its workspace can delete any comment.

A thread stays when its step is removed. It then has the tag **outdated**.

## See what changed

Each saved change makes a new version; Mocklet keeps the last 100. While you have not
published a draft yet, what you save within about ten minutes becomes one version, so the numbers can have gaps.

**Show all versions** in the section **History** lists the versions with their authors, and **Show changes** compares a
version with the one before. People without a role do not see the history.

**Restore** makes a new version with the text and steps of an old one. Nothing is lost: the version that was current stays in
the list. Mocks of the restored steps use the revisions of their templates that the old version had.
If a mock of the old version was removed since, restoring needs its revision to exist still, and your right to share its template.

## Limits

A comment has up to 4,000 bytes; on a self-hosted server `CONTRACT_MAX_COMMENT_BYTES` changes this for contracts and defects. See [Limits](/reference/limits#defects).
