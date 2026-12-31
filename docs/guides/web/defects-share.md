---
title: "Share a defect"
description: "Decide who can open a defect: invited people, anyone with a password, or everybody."
type: guide
prerequisites: [/guides/web/defects-create]
related: [/guides/web/defects-discuss, /guides/web/defects-reproduce, /guides/web/defects-export, /guides/teams/workspaces]
---

# Share a defect

**Share** on the page of a [defect](/guides/web/defects-create) decides who can open it. Its creator and the owners of its
workspace have this button. A draft can be opened only by its creator.

![The Share dialog with the four kinds of access and the people](/screenshots/web/defect-share.webp)

## Choose who can open it

Choose one of these, then **Publish**, or **Change access** when the defect is no longer a draft:

| Access | Who can read it |
| --- | --- |
| **Draft** | Only its creator, not even the workspace |
| **Invited people only** | Members of the workspace and people you invite, signed in |
| **Anyone with the password** | Everybody who has the link and the password, without an account |
| **Public** | Everybody, without an account. Search engines can index it |

Starting a mock of the defect needs an account in every case, in the cloud and on the machine of the reader.

Mocklet warns about recordings that were stored with their secrets, and about a public defect that is
[not known to be fixed](/guides/web/defects-create#follow-the-fix-on-github): a public page is meant for a bug that is already fixed.

## Show it in the public catalog

[app.mocklet.io/defects/catalog](https://app.mocklet.io/defects/catalog) lists public defects for everybody, by product, severity,
fix status and label. A defect is there only if you check **Show in the public catalog** below **Public**. The checkbox can be changed at any time.

## Use a password

Mocklet makes the password. Copy it at once: it is shown only then. Send it by another way than the link.

- A lost password cannot be read again. **New password** makes another one, and the old one stops working at once, also for people
  who have entered it already.
- After five wrong passwords from one network, the page says how long to wait before the next attempt.
- The browser of the reader is let in for 24 hours, then it asks again.
- Until then the page shows neither the title nor anything else of the defect.

## Invite a person

Write the email address, choose a role, and **Invite**. This works once the defect is no longer a draft.

| Role | Can do |
| --- | --- |
| **Viewer** | Read the defect, start its mocks and [comment](/guides/web/defects-discuss) |
| **Editor** | The same, and change the defect |

Mocklet sends an email and shows the link once. It works for 7 days, once, and only for an account with the invited address.
Members of the workspace need no invitation: owners and editors become editors, viewers become viewers.

::: warning Editors and viewers see earlier versions
The [history](/guides/web/defects-discuss) includes versions from before you published. If a draft contained a token or personal data,
removing it from the text is not enough: invalidate the token, or make a new defect before you invite people.
Readers without a role do not see the history.
:::

## Close it again

**Unpublish** above the comments leaves a public defect, or one with a password, to its own people: its creator, the people you
invited and the members of the workspace. In **Share** you can also choose **Draft** or **Invited people only**. A password stops working then. Mocks that readers have already started run until they expire.

## Reports

Readers can report a public defect or one with a password, for example because it shows a token or personal data. The administrators
of Mocklet look at reports. They can hide a defect from the catalog, make it open to its own people only, or delete it. Its creator gets an email with the
reason when it is closed or deleted.

After a report the administrators can read the defect whatever access it has now, also as a draft or without its password. They
cannot change it that way. Defects that nobody has reported stay closed to them.

## Leave a defect

If somebody invited you to a defect, choose **Leave defect** above the comments. You lose your role, and need a new invitation to come
back. You can still read a public defect. Members of the workspace have their access through the workspace, so they do not see this button.

## Delete a defect

Choose **Delete defect** above the comments. The creator of the defect and the owners of its workspace can do this. The defect
disappears for everybody, with its versions and comments, and cannot be restored. Its templates stay, and mocks started from it
run until they expire.
