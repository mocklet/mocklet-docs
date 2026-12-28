---
title: "Share a contract"
description: "Decide who can read, discuss and approve an API contract: workspaces, invitations by email, a public link, and the number of approvals."
type: guide
prerequisites: [/concepts/contracts]
related: [/guides/teams/workspaces, /guides/web/contract-proposals, /concepts/workspaces]
---

# Share a contract

**Share** in the header of a [contract](/concepts/contracts) decides who can do what. Only the creator and the owners of its
workspace have this button. Changes apply at once, except the number of approvals, which needs **Set**.

![The Share dialog with the visibility, the number of approvals, the people and the workspace](/screenshots/web/contract-share.webp)

## Invite a person

People do not need to be members of your workspace, and do not need an account yet.

1. Write the email address, and choose a role: a **Viewer** reads and comments, an **Approver** also changes and approves.
2. Choose **Invite**.

Mocklet sends an email and shows the link of the invitation. Copy it now if you want to send it yourself: it is shown only
once. If the email could not be sent, the dialog says so: send the link yourself. The link works for 7 days, once, and only for an account with the invited address, so forwarding it gives nobody else
access.

The person opens the link, signs in or creates an account, and chooses **Join**.

The dialog lists the members and the open invitations. Change a role, remove a person or cancel an invitation there.

## Link a workspace

Under **Workspace**, choose one and **Link**. It gives all members of the [workspace](/concepts/workspaces) access: owners and editors become approvers,
viewers can read and comment. Owners of the workspace can also change who has access, and delete the contract. You need to be
an owner or editor of that workspace.

**Unlink** takes this access away again: the contract becomes a personal one of its creator. If you are not the creator and
were not invited, you lose access too.

## Make it public

| Visibility | Who can read it |
| --- | --- |
| **Internal** | People with a role |
| **Public** | Anybody with the link, without an account |

Readers of a public contract see the document, its versions, all proposals, also the withdrawn ones, and the comments with the
names of the authors, but no email addresses. They can download the document and start a mock of it. They cannot change or comment on
anything.

::: warning
A public contract shows its comments and all earlier proposals too. Read them before you make it public.
:::

## Set how many approvals a version needs

**Approvals needed to agree on a version** is 1 for a new contract: an approver's change is saved at once. With 2 or more, a
change becomes a [proposal](/guides/web/contract-proposals). Enter a number from 1 to 20 and choose **Set**.
If you lower the number and an open proposal has enough
approvals then, it becomes the next version immediately.
