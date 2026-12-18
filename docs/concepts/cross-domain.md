---
title: "Cross-domain mocks"
description: "Mock an app that calls several hosts: one mock per host, grouped under a parent, with links rewritten."
type: concept
prerequisites: [/concepts/mocks]
related: [/guides/web/endpoints, /guides/extension/replay]
---

# Cross-domain mocks

Real apps rarely talk to one host. A page on `app.example.com` may call `api.example.com`,
`auth.example.com` and a CDN. A [HAR](/concepts/glossary#har) recorded from it holds requests to all of them.

## One mock or one per host

By default Mocklet builds **one mock** from the whole HAR. The host is not part of the
[request key](/concepts/matching#the-request-key), so requests recorded from different hosts are served
from the same mock URL by path. This works while the hosts do not use the same paths.

In **cross-domain mode** Mocklet builds **one mock per host** instead:

- the host you choose becomes the parent mock;
- every other host becomes a child mock linked to the parent by `parent_mock_id`;
- each mock serves only the requests recorded for its host.

```mermaid
flowchart TB
    har["checkout.har<br/>app.example.com, api.example.com, auth.example.com"]
    har --> p["Parent mock<br/>api.example.com → https://k3x9.mocklet.io"]
    p --> c1["Child mock<br/>app.example.com → https://m2q7.mocklet.io"]
    p --> c2["Child mock<br/>auth.example.com → https://t8w1.mocklet.io"]
```

## Turning it on

Pass the parent host as `cross_domain_main_domain`. It must be one of the hosts in the HAR; otherwise
the request fails with `400` and lists the hosts it found.

`$MOCKLET_TOKEN` in the examples is your API token: see [Service users and tokens](/guides/teams/service-tokens).

::: code-group

```sh [CLI]
mocklet mock create checkout.har --ttl-seconds 86400 \
  --cross-domain-main-domain api.example.com --replace-links
```

```sh [curl]
curl -X POST "https://api.mocklet.io/api/v1/mocks?ttl_seconds=86400&cross_domain_main_domain=api.example.com&replace_links=true" \
  -H "Authorization: Bearer $MOCKLET_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @checkout.har
```

:::

The response lists every mock of the group in `domain_map`:

```json
{
  "mock_id": "k3x9",
  "base_url": "https://k3x9.mocklet.io",
  "domain_map": [
    { "original_domain": "https://api.example.com", "mock_id": "k3x9", "base_url": "https://k3x9.mocklet.io", "is_main": true },
    { "original_domain": "https://app.example.com", "mock_id": "m2q7", "base_url": "https://m2q7.mocklet.io", "is_main": false },
    { "original_domain": "https://auth.example.com", "mock_id": "t8w1", "base_url": "https://t8w1.mocklet.io", "is_main": false }
  ]
}
```

The IDs above are shortened for reading. Point each client at the `base_url` of its host.

## Rewriting links

Recorded responses still name the real hosts: a login redirect to `https://auth.example.com/...`, an
`"avatar_url"` on the CDN. Follow one and you leave the mock.

With `replace_links=true` Mocklet rewrites these links in response headers and text bodies. In
cross-domain mode each original host is replaced by the URL of its own mock, one to one. Without
cross-domain mode, every recorded host is replaced by the URL of the one mock. The option is off by
default.

## The group acts as one

- Changing the lifetime of any mock of the group changes it for all of them.
- Restarting any mock of the group resets the [sequences](/concepts/sequences) of the whole group.
- Deleting the parent deletes the children.

## Browser replay uses the same groups

When the [browser extension replays](/guides/extension/replay) a template on a live site, Mocklet
spawns a cross-domain group in the same way: one mock per recorded host. The extension then sends
each page request to the mock of its host.
