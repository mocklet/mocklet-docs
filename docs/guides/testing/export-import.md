---
title: "Move templates between servers"
description: "Copy templates between Mocklet Cloud, self-hosted servers and workspaces with mocklet export and import: choose what to copy, preview, resolve name conflicts."
type: guide
prerequisites: [/integrations/cli]
related: [/guides/web/export, /self-hosting/migrate-from-cloud, /concepts/templates, /concepts/workspaces]
---

# Move templates between servers

`mocklet export` writes your [templates](/concepts/templates) to a portable `.tar.gz` bundle, and
`mocklet import` creates them on another server or in another
[workspace](/concepts/workspaces). Use it to move from Mocklet Cloud to a
[self-hosted](/self-hosting/) server and back, to copy templates between installations, or to move
templates into a team workspace.

To download a single template as HAR, Postman or OpenAPI instead, see
[Export a template](/guides/web/export).

## What a bundle contains

For each template: the [HAR](/concepts/glossary#har) of the **current** [revision](/concepts/glossary#revision), its
[matching rules](/concepts/matching), its description and its
defaults (TTL, HTTPS, latency). It also records which workspace each template came from.

Not included: older revisions, running mocks, members, invitations, service tokens and settings.

::: warning Keep the bundle private
The bundle holds the stored HAR data. A template uploaded with redaction off keeps real tokens and
personal data, and import sends it to the destination as it is, without redacting it again. Write
the bundle only to places you would store those secrets, and import only bundles you trust.
:::

## 1. Set up a profile for each server

Each server gets a [CLI profile](/reference/cli/#profiles) and a sign-in. Copying workspaces needs
your own sign-in; a service token can copy personal templates only.

```sh
mocklet --profile cloud auth login --google
mocklet --profile selfhost --api-base-url https://mocklet.example.com \
  --auth-base-url https://mocklet.example.com auth login --google
```

## 2. Export

```sh
mocklet --profile cloud export -o mocklet-export.tar.gz
```

```text
exported 1 workspaces and 3 templates to mocklet-export.tar.gz
```

By default this exports every workspace you can see and your personal templates. Narrow it down:

| Flag | Effect |
| --- | --- |
| `--workspace <id>` | Only this workspace. Repeat for several. |
| `--no-personal` | Skip personal templates. |
| `--template <id>` | Only this template. Repeat for several. |
| `--force` | Overwrite an existing file. |

The file is created readable only by you. `-o -` writes the bundle to standard output for piping;
the CLI refuses to print it to a terminal.

## 3. Preview the import

`--dry-run` reads the destination and prints the plan without changing anything:

```sh
mocklet --profile selfhost import mocklet-export.tar.gz --dry-run
```

```text
Dry run
existing workspace "Payments team"
would create template "Checkout" in "Payments team"
skipped (exists) template "Coffee shop" in "personal"
templates created=1 skipped=1 renamed=0 failed=0
```

## 4. Import

```sh
mocklet --profile selfhost import mocklet-export.tar.gz
```

Where templates go:

- Workspaces are matched **by name**. A workspace missing on the destination is created, with you as
  its owner. Members are not copied: invite them again.
- Personal templates stay personal.
- `--workspace <id>` puts **every** template into that existing workspace; `--personal` puts every
  template into your personal space.

What happens when a template with the same name already exists, set with `--on-conflict`:

| Value | Effect |
| --- | --- |
| `skip` (default) | Leave the existing template; do not import this one. |
| `rename` | Import it as `Name (imported)`, then `Name (imported 2)` and so on. |
| `fail` | Count the conflict as a failure. |

Import continues after a failed template and exits with a non-zero code if any failed; the
templates already created stay. `--json` prints the report as JSON for scripts.

## Move templates into a team workspace

The same commands work within one server. To copy your personal templates into a workspace:

```sh
mocklet export --no-personal --workspace <source-workspace-id> -o team.tar.gz   # from a workspace
mocklet export --template <template-id> -o one.tar.gz                           # or chosen templates
mocklet import one.tar.gz --workspace <target-workspace-id> --on-conflict rename
```

Export and import copy; they do not move. Delete the originals afterwards if you no longer need
them.

## Limits

A bundle holds up to 10,000 entries and 20 GiB uncompressed, with at most 256 MiB per HAR. The
destination's own upload limit also applies: 100 MB per HAR by default; see [Limits](/reference/limits).
Export needs temporary disk space for the uncompressed data.

If a workspace or your personal space has 200 templates or more, export stops, because it cannot
list past the first 200: select that scope's templates with `--template`.
