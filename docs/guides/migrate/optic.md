---
title: "From Optic"
description: "Move from Optic to Mocklet: keep your OpenAPI file as the source of truth, replace traffic capture with HAR recordings, and use drift checks and contract patches for changes."
type: guide
related: [/concepts/drift, /guides/testing/drift-ci, /guides/web/contract-proposals]
---

# From Optic

[Optic](https://github.com/opticdev/optic) compared an [OpenAPI](https://www.openapis.org/) document with captured traffic and
with earlier versions of itself, and suggested updates to the document. Mocklet covers the same
ground with different pieces. This guide maps them and moves one service at a time, with Optic still
running until the last step.

## How the pieces map

| In Optic | In Mocklet |
| --- | --- |
| Captured traffic | A [HAR](/concepts/glossary#har) recording, kept as a file or a [template](/concepts/templates) |
| Checking live traffic against the spec | [Drift checks](/concepts/drift#drift-checks): live responses against a recording, in CI |
| Updating the spec from traffic | [Propose and approve changes](/guides/web/contract-proposals): a proposed change from one recorded request, reviewed and approved |
| Breaking-change detection between spec versions | The breaking-change analysis of a proposal, using the [oasdiff](https://github.com/oasdiff/oasdiff) rules |
| Mocks | A [mock](/concepts/mocks) built from the recording |

Two differences matter:

- A drift check compares live responses with a **recording**, not with the OpenAPI document. The
  recording is the baseline.
- A proposal from traffic is made from **one** request at a time, and people approve it. Nothing updates
  the document on its own.

## Before you start

Keep these until the migration is done:

- the last reviewed OpenAPI file and its history;
- the Optic configuration and CI jobs, which document what you checked;
- the list of services, environments and authentication modes Optic saw.

Keep your OpenAPI linter and any spec-to-spec breaking-change check in CI. Mocklet does not lint
OpenAPI documents.

## 1. Record a baseline

Start with one service and one representative flow, on a development or sandbox environment with
test accounts. Record it with the [browser extension](/guides/extension/capture), or save HAR from
your client or a proxy ([Recording a good HAR](/get-started/recording-har)). Record success and error
cases.

Remove secrets before the file goes anywhere: turn on **Redact secrets before upload**, or remove
tokens from the file yourself. A token committed to a repository stays in its history. See [Secret redaction](/concepts/redaction).

## 2. Run drift checks in CI

Commit the HAR to the repository, or save it as a template, and add a scheduled job that calls the
live API and compares each response with the recording. The full setup is in
[Drift checks in CI](/guides/testing/drift-ci). This replaces Optic's traffic checks: the job fails
when a field disappears, changes type, or appears unannounced.

## 3. Move the contract

Create a [contract](/guides/web/contracts-create) from your OpenAPI file, in a
[workspace](/concepts/workspaces) or as a personal one. When a
drift check reports an intended new field or status, record the request and propose the change from it. Reviewers
see the marked changes and what breaks clients, comment, and approve the proposal. See
[Propose and approve changes](/guides/web/contract-proposals).

A recording only adds what is missing. It keeps your descriptions and required fields, and it does not change types that are
described already or shared models (`$ref`). When the drift check reports a changed type or a field that is gone, edit the
contract [by hand](/guides/web/contracts-edit) and propose that.

## 4. Use the recording as a mock

The same recording gives the service's consumers a mock to test against; see
[Create a mock from a HAR](/guides/web/create-mock).

## 5. Retire Optic

Turn off the Optic job for the service once the drift check runs, the contract is in Mocklet or still
checked in your repository, and the team knows which job now fails on breaking changes. Then repeat
for the next service.

## Checklist

- The original OpenAPI file and Optic configuration are still in version control.
- Each migrated service has a recording without live credentials and a scheduled drift check.
- CI still lints the OpenAPI file and checks it for breaking changes.
- Someone owns reviewing proposals.
