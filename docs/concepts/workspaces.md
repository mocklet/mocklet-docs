---
title: "Workspaces and roles"
description: "Personal and shared resources, workspace roles, and what owners, editors and viewers can do."
type: concept
prerequisites: [/concepts/mocks]
related: [/guides/teams/workspaces, /guides/teams/service-tokens]
---

# Workspaces and roles

Everything you create in Mocklet belongs either to you or to a workspace. A workspace is shared space
for a team: its [mocks](/concepts/mocks), [templates](/concepts/templates) and
[contracts](/concepts/contracts) are visible to every member.

## Personal or shared

- **Personal** resources are visible only to you. They are the default: an API call without
  `workspace_id` creates and lists personal resources.
- **Workspace** resources are visible to all members of the workspace. Pass `workspace_id`, or
  `--workspace` in the CLI, to create or list them.

`$MOCKLET_TOKEN` in the examples is your API token: see [Service users and tokens](/guides/teams/service-tokens).

::: code-group

```sh [CLI]
mocklet mock create checkout.har --ttl-seconds 86400 --workspace 01hworkspaceid
```

```sh [curl]
curl -X POST "https://api.mocklet.io/api/v1/mocks?ttl_seconds=86400&workspace_id=01hworkspaceid" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @checkout.har
```

:::

A [contract](/concepts/contracts) can also be shared with single people, by an invitation to that contract, or be public.
They see this contract and nothing else of the workspace.

## Roles

Each member has one role. A workspace can have several owners.

| Action | Owner | Editor | Viewer |
| --- | :---: | :---: | :---: |
| See mocks, templates, contracts and stats | ✓ | ✓ | ✓ |
| Spawn mocks from workspace templates | ✓ | ✓ | ✓ |
| Extend, restart or delete mocks they created | ✓ | ✓ | ✓ |
| Extend, restart or delete any workspace mock | ✓ | ✓ | |
| Create mocks from a HAR, create and change templates | ✓ | ✓ | |
| Comment on contracts and start mocks from them | ✓ | ✓ | ✓ |
| Create contracts, propose and approve changes | ✓ | ✓ | |
| Set visibility, minimum of approvals and people of any workspace contract | ✓ | | |
| Create runner tokens for [hybrid runners](/self-hosting/hybrid-runner) | ✓ | ✓ | |
| Invite people, change roles, remove members | ✓ | | |
| Rename or delete the workspace | ✓ | | |

The viewer role suits people who use mocks without changing them: a tester who spawns a fresh mock
for each run, or a teammate who reads the stats.

In a contract, owners and editors are **approvers** and viewers are **viewers**. The creator of a contract manages it too,
whatever their role. See [Who can do what](/concepts/contracts#who-can-do-what).

## Invitations

An owner invites a person by email and picks their role. The invitation carries a join link that works
once. Its status is one of:

| Status | Meaning |
| --- | --- |
| `pending` | Can be accepted |
| `expired` | Passed its expiry date; an owner can send it again |
| `accepted`, `declined`, `revoked` | Final |

Mocklet keeps only a hash of the join token, so a lost link cannot be shown again: send the
invitation again instead. See [Workspaces and invitations](/guides/teams/workspaces) for the steps.

## Machines and scripts

CI jobs and scripts should not use a person's sign-in. Use a service token instead:

- **Service tokens** belong to a service user under your account and act with your permissions on
  mocks and templates, workspace resources included. They cannot manage service users. See
  [Service users and tokens](/guides/teams/service-tokens).
- **Runner tokens** are read-only, bound to one workspace, and let a
  [hybrid runner](/self-hosting/hybrid-runner) download that workspace's active mocks.

The raw value of either token is shown once, when it is created.
