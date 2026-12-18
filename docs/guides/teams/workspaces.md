---
title: "Workspaces and invitations"
description: "Create a team workspace, invite people by email or link, change roles, remove members, and leave or delete a workspace."
type: guide
prerequisites: [/concepts/workspaces]
related: [/concepts/workspaces, /guides/teams/service-tokens, /self-hosting/hybrid-runner]
---

# Workspaces and invitations

A [workspace](/concepts/workspaces) shares [mocks](/concepts/mocks), [templates](/concepts/templates)
and [contracts](/concepts/drift#contracts) with a team. This guide
covers the owner's tasks. What each role can do is in [Workspaces and roles](/concepts/workspaces#roles).

## Create a workspace

1. In the web app, open **Settings** and find **Workspaces**.
2. Click **New workspace**.
3. Enter a **Name**. Under **Invite people** you can add email addresses now, separated by commas,
   and pick their role: **editor** (the default), **viewer** or **owner**.
4. Click **Create workspace**. You become its owner.

![The New workspace dialog](/screenshots/teams/new-workspace.webp)

To work in the workspace, pick it in the switcher at the top of the app, which shows **Personal**
until you change it.

With the CLI:

```sh
mocklet workspace create --name "Payments team"
mocklet workspace list
```

`workspace list` shows each workspace's ID, which other commands take, for example
`mocklet mock create checkout.har --workspace <workspace-id>`.

## Invite people

Select the workspace in the switcher, open **Settings**, and use **Invite Member**: enter the
**Email**, pick a **Role** and click **Send Invitation**.

![The Invite Member form with the viewer role selected](/screenshots/teams/invite-member.webp)

- The person gets an email with a join link. They do not need a Mocklet account yet: they can sign
  up with that address, with any sign-in method, and then accept.
- The invitation can only be accepted while signed in with the invited email address.
- An invitation is valid for 7 days.

```sh
mocklet workspace invitation create <workspace-id> --email dana@example.com --role editor
```

If the email cannot be delivered, the app says so and shows the join link, and the invitation is
listed as **Pending · link only**. Send the link to the person yourself through a channel you trust:
anyone who has it and signs in with the invited address can join.

## Manage invitations

The **Invitations** table lists open invitations with their role, status and expiry:

| Action | Effect |
| --- | --- |
| **Copy link** | Copies a join link to send yourself. |
| **Resend** | Emails a new link and restarts the 7 days. The previous link stops working. |
| **Revoke** | Cancels the invitation at once, without a confirmation. Its link stops working. |

Mocklet keeps only a hash of each link, so an old link cannot be shown again; resending creates a
new one. Expired invitations stay in the list until you resend or revoke them. The CLI has the same
actions: `mocklet workspace invitation list | link | resend | revoke`.

## Accept an invitation

Open the link from the email and sign in with the invited address. Invitations sent to your address
also appear in **Settings → Workspaces → Invitations for you**, where you can accept or decline them,
and in the CLI:

```sh
mocklet workspace invitation list --mine
mocklet workspace invitation accept <invitation-id-or-link>
```

Signing in with another address gives the error `invitation_wrong_account`. An expired or revoked
invitation cannot be accepted; ask an owner to resend it.

## Change roles and remove members

Owners manage members in the workspace's **Settings**, in **Members**, or with the CLI:

```sh
mocklet workspace member list <workspace-id>
mocklet workspace member set-role <workspace-id> <user-id> --role viewer
mocklet workspace member remove <workspace-id> <user-id> --yes
```

An owner can give any role to any member, including making them an owner, and can remove other
owners. A workspace always keeps at least one owner: demoting or removing the last owner fails with
`409 last_owner`.

## Leave or delete a workspace

Both are in the **Danger zone** of the workspace's settings.

- **Leave** removes you from the workspace. The mocks and templates you created stay there. If you
  are the only owner, make another member an owner first.
- **Delete workspace** stops all its mocks and deletes its templates, contracts and invitations.
  Type the workspace name to confirm. This cannot be undone.

```sh
mocklet workspace leave <workspace-id>
mocklet workspace delete <workspace-id> --yes
```

## Runners and automation

- The workspace's **Runners** section creates runner tokens for
  [hybrid runners](/self-hosting/hybrid-runner) that serve the workspace's mocks inside your network.
- For CI jobs and scripts that work in the workspace, use a
  [service token](/guides/teams/service-tokens) of a member and pass the workspace ID, for example
  `--workspace <workspace-id>` to `mocklet mock create`.
