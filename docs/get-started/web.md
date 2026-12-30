---
title: "Quick start: web app"
description: "Upload a HAR file in the web app and call your first mock in five minutes."
type: tutorial
prerequisites: [/get-started/recording-har]
related: [/guides/web/create-mock, /concepts/mocks]
---

# Quick start: web app

In this tutorial you upload a recording of a small coffee-shop API, turn it into a
[mock](/concepts/mocks) and call it. It takes about five minutes and needs only a browser and a
terminal with `curl`.

## 1. Get a HAR file

Download [coffee-shop.har](https://docs.mocklet.io/examples/coffee-shop.har). It is a [HAR](/concepts/glossary#har) file: a recording of seven requests to a made-up
API at `https://api.example.com`:

| Request | Recorded answer |
| --- | --- |
| `GET /products?page=1` | A list of two products |
| `GET /products/1` | One product |
| `GET /products/3` | `404`, product not found |
| `POST /orders` | `201`, a new order |
| `GET /orders/ord_1001`, three times | The order as `pending`, then `paid`, then `shipped` |

You can use your own recording instead: see [Recording a good HAR](/get-started/recording-har).

## 2. Sign in

Open [app.mocklet.io](https://app.mocklet.io/) and choose **Sign in with email** or
**Sign in with Google**. To create an account with email, choose **Register** in the sign-in dialog.

![The sign-in dialog of the web app](/screenshots/web/sign-in.webp)

## 3. Upload the HAR

On the **Mocks** page, choose **Create new mock**. Drop `coffee-shop.har` on the page or choose **Choose file**.

![The first step of the wizard, Upload, with the HAR drop zone](/screenshots/web/upload-har.webp)

Mocklet checks the file and shows how many entries are ready. **Secrets: kept** means the file is stored as it is. The example
has no secrets. For real recordings, read [Secret redaction](/concepts/redaction) first.

Choose **Continue**.

## 4. Choose endpoints

The second step lists what Mocklet found. Every endpoint is selected. The three calls to
`/orders/ord_1001` are grouped as one endpoint with three [variants](/concepts/glossary#response-variant): three recorded answers to the same request.

![The step Choose endpoints, with all seven recorded requests selected](/screenshots/web/choose-endpoints.webp)

Leave everything selected and choose **Continue with 7 entries**.

## 5. Create the mock

The last step asks for a **Lifetime**: 1 hour, 1 day, 7 days or 30 days. Keep **1 day**. Below it you can turn off the
HTTPS URL or the recorded latency, or have links in responses rewritten to the mock. Keep the defaults and choose
**Create mock**.

![The page of the new mock, with its URL and the message Mock created](/screenshots/web/create-mock-done.webp)

The page of your mock opens. At the top is its URL, such as `https://3ycezysiekij4hst.mocklet.io`. Choose **Copy URL**.

## 6. Call the mock

Put your URL in a variable and send the recorded requests:

```sh
MOCK=https://3ycezysiekij4hst.mocklet.io   # your URL here

curl "$MOCK/products/1"
```

```json
{"id": 1, "name": "Espresso cup", "price": 12.5, "in_stock": true}
```

The order was recorded three times, so the mock answers the same request three ways, in order:

```sh
curl "$MOCK/orders/ord_1001"   # {"id": "ord_1001", "status": "pending"}
curl "$MOCK/orders/ord_1001"   # {"id": "ord_1001", "status": "paid"}
curl "$MOCK/orders/ord_1001"   # {"id": "ord_1001", "status": "shipped"}
curl "$MOCK/orders/ord_1001"   # back to "pending"
```

[Response sequences](/concepts/sequences) explains the order and how to keep the last answer instead.

Now ask for something that was not recorded:

```sh
curl "$MOCK/products?page=2"
```

```json
{"code":"endpoint_not_found","message":"No matching endpoint found"}
```

The mock answers only what was recorded. `page=2` was never requested, so there is nothing to return.

## 7. See what happened

Go back to the page of the mock, tab **Stats**, and choose **Refresh**. You see hits and misses per endpoint and the
latest requests. The miss on `page=2` is listed with its reason, **Query parameter values differ**,
and **Inspect miss** shows the difference.

![The Stats tab of a mock with hits and a miss](/screenshots/web/mock-stats.webp)

Stats appear a few seconds after the requests.

## Next steps

- Point your app at the mock URL instead of the real API: [Frontend development against a mock](/guides/testing/frontend).
- Keep the recording for reuse as a template: [Templates and revisions](/concepts/templates).
- Learn the rest of the web app, starting with [Create a mock from a HAR](/guides/web/create-mock).
- Record your own traffic with the [browser extension](/get-started/extension).
