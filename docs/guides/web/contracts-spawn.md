---
title: "Mock a contract"
description: "Start a mock from an API contract in the web app, choose what happens to requests that break it, and ask for other responses."
type: guide
prerequisites: [/concepts/contracts]
related: [/reference/contract-mocks, /guides/web/stats, /guides/testing/frontend]
---

# Mock a contract

A [contract](/concepts/contracts) can answer requests before the API exists. The mock returns the examples of the document,
or data made up from its schemas, and tells you when a request breaks the contract.

## Start the mock

1. Choose **Spawn Mock** in the header. On the page of a proposal or an earlier version, the mock is made from that one.
2. Check the **Version**: the agreed one, the open proposal or an earlier one.
3. Choose what happens to **Requests that break the contract**:
   - **Strict**: they get `422` with the list of differences. Use it for tests of a client.
   - **Lenient**: they get the usual answer, and the differences are counted. Use it for a demo, or while the contract is
     still moving.
4. Choose the **Lifetime** and **Spawn Mock**.

The dialog shows the address of the mock and commands to try it. They are for a Unix shell, not for PowerShell.

![The dialog Spawn a mock from this contract, with the version, Strict or Lenient, and the lifetime](/screenshots/web/contract-spawn.webp)

The mock is a snapshot: changes that are not saved are not in it, and later versions do not reach it.

## Use it

Put the address where your client has the base URL of the API. It takes the place of the whole server URL of the document,
its path included.

```sh
curl https://abc123.mocklet.io/orders/7
curl https://abc123.mocklet.io/orders/7 -H "Prefer: code=404"
```

The second request asks for the `404` that the contract describes. A strict mock answers a wrong request like this:

```json
{
  "error": "contract_violation",
  "violations": [
    {"at": "body.amount", "problem": "type", "expected": "integer", "got": "string"}
  ]
}
```

What is compared, and how a response is chosen, is in [Mocks from a contract](/reference/contract-mocks).

## See which requests break the contract

**Statistics of the mock** in the dialog opens its [stats](/guides/web/stats), with the number of requests that broke the
contract and the most frequent differences.

## Without an account

Anybody can start a mock of a public contract. Without an account it runs for 5 minutes, and you can have one at a time;
**Stop this mock** in the dialog ends it early. Sign in for a longer lifetime and for statistics.
