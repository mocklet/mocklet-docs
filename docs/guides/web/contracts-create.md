---
title: "Create a contract"
description: "Start an API contract in the web app: empty, from OpenAPI or Postman, from recorded traffic, or from a template."
type: guide
prerequisites: [/concepts/contracts]
related: [/guides/web/contracts-edit, /guides/web/contracts-share, /get-started/recording-har]
---

# Create a contract

A [contract](/concepts/contracts) is an OpenAPI document that you edit, agree on and mock. This guide creates its first
version.

Open [app.mocklet.io/contracts](https://app.mocklet.io/contracts) and choose **New contract**. The section
**Contracts** in the main window of Mocklet has the same button.

![The New contract page with four things to start from, the workspace and the name](/screenshots/web/contract-create.webp)

## 1. Choose what to start from

| Start from | You need |
| --- | --- |
| **OpenAPI or Postman** | An OpenAPI 3 document in YAML or JSON, or a Postman collection. Mocklet recognises which one it is |
| **Recorded traffic** | A HAR file with any number of requests, see [Recording a good HAR](/get-started/recording-har) |
| **Template** | A [template](/concepts/templates) in the same place, **Personal** or a workspace |
| **Empty** | Nothing. You add endpoints by hand |

From a recording, every method and path becomes an endpoint, and fields and types are inferred from the bodies. Secrets
are removed in your browser before the file is sent, and Mocklet does not keep the recording.

## 2. Choose where it belongs

**Workspace** decides who sees the contract:

- **Personal**: only you, and the people whom you [invite](/guides/web/contracts-share);
- a workspace: all its members. Owners and editors can change the contract, viewers can read and comment.

You can link a personal contract to a workspace later.

## 3. Name it and create

Mocklet suggests a **Name** from the file or the template. Choose **Create contract**. The contract opens as version 1.

## 4. Describe what a recording cannot know

A recording shows that a field was a number, not that it is an amount in cents. For a contract from a recording or
a template, the list on the left shows **Described fields**, for example `12 of 40`, and **Only without descriptions** leaves
just the endpoints and models with something to add. This filter is on when the new contract opens.

Check these by hand, because they are guesses from the recorded examples:

- which fields are required: a field counts as required only when there are at least two recorded objects and
  all of them have it;
- numbers in paths: `/products/1` becomes `/products/{id}` only when at least two different numbers were recorded;
- fields that were `null` or missing in the recording;
- error responses that nobody recorded.

Next: [Edit a contract](/guides/web/contracts-edit).

::: tip From a terminal
`mocklet contract create --name "Orders API" --from-har session.har` does the same. See the
[CLI reference](/reference/cli/).
:::
