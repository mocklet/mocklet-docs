---
title: "Record traffic from any app"
description: "Use mocklet record to capture the HTTP(S) traffic of a CLI tool, test suite, backend service or any other client into a HAR file, and turn it into a mock."
type: guide
prerequisites: [/get-started/cli]
related: [/guides/cli/replay, /get-started/recording-har, /concepts/redaction, /reference/cli/, /guides/testing/frontend]
---

# Record traffic from any app

The browser and the [extension](/get-started/extension) record what a web page sends. For everything
else (a CLI tool, a test suite, a backend service, a mobile emulator) use `mocklet record`. It runs
a local recording proxy and writes every HTTP(S) exchange, for every host, into one
[HAR](/concepts/glossary#har) file. You can then create a [mock](/concepts/mocks) from it or serve it
locally.

`mocklet record` needs CLI v0.9.0 or later; `--transparent` and `--redact-secrets` need v0.10.0 or
later; `ca trust`, the system trust store in `--transparent` and `--pid` need v0.11.0 or later; `record android` needs v0.12.0 or later; `--redact-header` needs v0.14.0 or later. To install the CLI, see [Quick start: CLI](/get-started/cli).

::: warning Every request goes to the real server
The recorder forwards requests; it does not fake them. Record only your own applications, with a
test account and test data.
:::

## Choose a mode

| Mode | Command | Use it for |
| --- | --- | --- |
| Command | `mocklet record -o out.har -- <command>` | Programs that honour `HTTP_PROXY` and `HTTPS_PROXY`: most CLI tools, test runners, Node.js, Python, Go, curl |
| Transparent (Linux) | `mocklet record -o out.har --transparent -- <command>` | Programs that ignore proxy variables |
| Running process (Linux) | `mocklet record -o out.har --transparent --pid <pid>` | A process that already runs |
| Android emulator | `mocklet record android -o out.har --app <package>` | Android apps on an emulator |
| Proxy | `mocklet record -o out.har --listen 127.0.0.1:8888` | Clients you configure by hand: a browser, an emulator, another shell |
| Reverse proxy | `mocklet record -o out.har --upstream https://api.example.com --listen 127.0.0.1:8080` | Clients where you can only change the API base URL |

## Platform support {#platforms}

| Feature | Linux | macOS | Windows |
| --- | --- | --- | --- |
| Record a command (proxy variables) | Yes | Yes | Yes |
| Proxy and reverse proxy (`--listen`, `--upstream`) | Yes | Yes | Yes |
| [`mocklet replay`](/guides/cli/replay) | Yes | Yes | Yes |
| [Android emulator](#android) (`record android`) | Yes | Not tested yet | Not tested yet |
| [`ca trust`](#trust-the-ca) (system trust store) | Yes | By hand | By hand |
| [`--transparent`](#record-a-program-that-ignores-proxy-variables-linux) and [`--pid`](#record-a-running-process) | Yes | No | No |

The difference is intentional. Capturing a program's traffic without its cooperation needs a
different piece of each operating system: nftables or iptables and cgroups on Linux, a packet
filter or a signed network extension on macOS, a kernel driver on Windows. Each one has to be built,
tested on real systems and kept working through OS updates. We would rather ship one well-tested
implementation than three that work some of the time, so that part is Linux only. Everything that
works through a proxy setting is the same code on every platform. On macOS and Windows, run the
program with proxy variables, or record it on Linux (a virtual machine, a container or CI).

## Record a command

Put the command after `--`. The recorder starts a proxy on a free loopback port, runs the command with
proxy and CA variables set, and writes the HAR when the command exits. The exit code of the command
is kept, so `mocklet record` can wrap a step in CI.

```bash
mocklet record -o checkout.har -- ./my-tool sync
```

While it records, each request is printed to stderr, with query strings hidden (`?…`). `--quiet`
hides the log. When the command ends, a summary goes to stderr, since the command owns stdout:

```text
Saved 12 requests to 3 hosts in checkout.har (48.2 KB). Filtered: 5 (noise).
Next: mocklet mock create checkout.har
```

With `--output json` the summary is printed as JSON.

### Responses whose client closes early

Some clients close the connection as soon as they have the data they need, before the server has sent
the end of the response (for example its last empty chunk). Once a response has started, the recorder
goes on reading it from the server for up to 5 seconds after the client leaves and records it whole
(CLI v0.14.0 or later). A request whose client leaves before the response starts is canceled on the
server at once.

A response that still breaks off (the server stops sending, or takes longer than those 5 seconds) is
not written to the HAR. It is logged as `incomplete, not recorded` when it happens, and the summary
counts such responses:

```text
Saved 12 requests to 3 hosts in checkout.har (48.2 KB). Incomplete, not recorded: 1.
```

With `--output json` the count is `incomplete`. These requests are missing from the HAR and will be
misses when you replay it, so record again when the count is not zero.

### Record only some hosts

`--host` limits the recording to the hosts you need. Requests to other hosts still go through, but
are not recorded and not decrypted. A `*.` prefix matches subdomains:

```bash
mocklet record -o tests.har --host api.example.com --host '*.example.net' -- npm test
```

An empty `--host` value, such as an unset shell variable, is an error, not "every host".

Known telemetry and connectivity-check hosts are skipped and counted as noise in the summary.
`--no-noise-filter` records them too.

### Stop a recording

Ctrl+C gives the command 10 seconds to exit; a second Ctrl+C kills it at once. Responses still streaming
when the recording stops get the same 5 seconds to finish, so stopping can take up to 5 seconds longer. A termination signal (`SIGTERM`, as sent by
`kill` or a CI runner) sent to `mocklet` is passed on to the command. Processes that the command started and left running are not
stopped.

## Trust the recorder's certificate {#trust-the-ca}

To record HTTPS, the recorder decrypts it with a local certificate authority (CA). The CA is created
on first use in the `ca` folder of the [configuration folder](/integrations/cli#configuration-folder);
`mocklet record ca path` prints where. Its key never leaves that folder.

A recorded command gets the CA through environment variables: `NODE_EXTRA_CA_CERTS` and `DENO_CERT`,
and, on Linux and macOS, `SSL_CERT_FILE`, `REQUESTS_CA_BUNDLE`, `CURL_CA_BUNDLE`, `GIT_SSL_CAINFO` and
`AWS_CA_BUNDLE`. These point at a copy of the system CA bundle with the recorder's CA added, so the
command still trusts real servers.

Some clients use only the operating system's trust store and ignore these variables: Go programs on
macOS and Windows, most native Windows tools, and Python on Windows. Clients you configure yourself
(proxy and reverse proxy modes) do not get the variables either. For them, export the certificate and
add it to the trust store, or point the client at the file:

```bash
mocklet record ca export -o mocklet-record-ca.pem
# The same certificate in DER format:
mocklet record ca export --format der -o mocklet-record-ca.der
```

The export holds only the certificate, never the key. Remove it from the trust store when you no
longer record.

On macOS, add it to the System keychain, and remove it by its fingerprint when you are done:

```bash
sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain mocklet-record-ca.pem
sudo security delete-certificate -Z "$(openssl x509 -in mocklet-record-ca.pem -noout -fingerprint -sha1 | cut -d= -f2 | tr -d :)" /Library/Keychains/System.keychain
```

On Windows, add it to your user's trusted root store (Windows asks you to confirm), and remove it
by the SHA-1 hash of the DER file, which is the certificate's thumbprint:

```powershell
certutil -user -addstore Root mocklet-record-ca.der
certutil -hashfile mocklet-record-ca.der SHA1
certutil -user -delstore Root <the hash printed above>
```

On Linux, `mocklet record ca trust` does this for you, and `mocklet record ca untrust` undoes it:

```bash
mocklet record ca trust
mocklet record ca untrust
```

`ca trust` adds the CA to the system trust store through `sudo` (`update-ca-trust` on Arch and
Fedora, `update-ca-certificates` on Debian, Ubuntu and openSUSE) and, as your user, to the NSS
database `~/.pki/nssdb` that Chrome and Electron apps read, when that database exists and `certutil`
is installed. Firefox keeps its own store: import the certificate in its settings.

::: warning Who may run mocklet through sudo
The root helpers accept only a certificate that looks like a Mocklet CA, but anyone who may run
`mocklet` through `sudo` can install such a certificate and change firewall rules. Allow it only to
people who administer the machine anyway.
:::

A client that refuses the recorder's certificate (an untrusted CA, or certificate pinning: the app accepts only
the real server's certificate) cannot
connect: its requests fail, and the summary counts them as TLS (HTTPS handshake) failures. Leave such hosts out of
`--host`, so their traffic passes through without decryption.

## Record a program that ignores proxy variables (Linux)

Some programs open connections directly, without looking at `HTTPS_PROXY`. On Linux,
`--transparent` catches them:

```bash
mocklet record -o app.har --transparent -- ./my-app
```

The command runs in its own cgroup, and a firewall rule sends its TCP connections (except to
loopback) to the recorder, which reads the original destination from the socket. HTTP/3 (UDP port
443) is refused, so clients fall back to TCP. Other protocols pass through untouched.

What you need:

- **cgroup v2** (the unified Linux control-group hierarchy) mounted at `/sys/fs/cgroup`. Most
  systemd-based distributions use it; `stat -fc %T /sys/fs/cgroup` prints `cgroup2fs` when it is there.
- **sudo**. Only the setup runs as root: `mocklet` calls `sudo mocklet record __helper` to create the
  cgroup and the firewall rule (nftables, or iptables when the kernel has no nftables socket
  match), and asks for your password if sudo needs it.

Run `mocklet` itself as your user, not with `sudo`: the command then keeps your environment and runs
as you. The rule and the cgroup are removed when the recording ends, also when `mocklet` is killed.
Processes that the command left running are moved back out of the cgroup.

The command still has to trust the recorder's CA for HTTPS; it gets the same CA variables as in
command mode. For programs that ignore them, the CA is also added to the system trust store and the
NSS database for the time of the recording, as with [`ca trust`](#trust-the-ca), unless it is there
already. It is removed when the recording ends; after a crash, the next `--transparent` run removes
it.
`--no-system-trust` leaves both stores alone.

## Record a program that already runs (Linux) {#record-a-running-process}

To record a process you did not start with `mocklet`, give its process ID to `--pid`:

```bash
mocklet record -o app.har --transparent --pid "$(pgrep -n my-app)"
```

The process and its running children of the same user and cgroup move into the recording cgroup
until you press Ctrl+C or the process exits; then they move back where they were. Requirements are
the same as for `--transparent`, and:

- Only connections opened after the start are recorded. A connection the process keeps open (HTTP
  keep-alive, a long-lived stream) passes by until the process opens a new one.
- The process gets no CA variables. For HTTPS it must trust the CA through the system trust store,
  which `mocklet` fills for the recording, and read the store when it connects; a process that
  loaded its certificates at start needs a restart, or a [`ca trust`](#trust-the-ca) before it starts.
- The process must belong to you: a process of another user is refused (unless `mocklet` runs as
  root), and so are `mocklet`'s own shell and PID 1.

## Record an app on an Android emulator {#android}

`mocklet record android` records the apps you choose on an Android emulator:

```bash
mocklet record android -o app.har --app com.example.shop --launch
```

```text
Installed the recording CA on emulator-5554 until it reboots (Certificate Transparency checks off).
Installed the Mocklet Record companion app on emulator-5554.
mocklet record → app.har   (emulator-5554: com.example.shop)   Ctrl+C to stop
```

What you need:

- `adb` from the Android SDK platform-tools. `mocklet` looks in `ANDROID_HOME`, `ANDROID_SDK_ROOT`,
  `PATH` and the SDK's default location.
- A running emulator with a **Google APIs** system image, Android 10 (API 29) or later. "Google
  Play" images and physical devices do not give `adb root` and are refused.
- Exactly one emulator, or `--serial emulator-5554` to choose one.

What it does:

1. With `adb root` for the time of the setup, it adds the recording CA to the system CA store of
   the running emulator, also inside the Conscrypt module that Android 14 and later read it from,
   and turns off Certificate Transparency checks (Android 17 requires them for apps that target
   it, and the recorder's certificates cannot pass them). Then `adb` goes back to non-root. Both
   changes are in memory and end when the emulator reboots; nothing is written to the system image.
2. It installs **Mocklet Record**, a small companion app
   ([source](https://gitlab.com/keystr0ke/mocklet-android)), downloaded from its release and
   checked against the SHA-256 built into the CLI, and allows its VPN without a dialog.
3. The companion starts a VPN for the chosen apps only. It hands their TCP connections to the
   recorder on your computer (`10.0.2.2`, the emulator's address for the host) and relays DNS. Other
   apps and the emulator itself use the network as usual.

Without `--app` you choose from the installed apps (in a terminal), or get the list. Give `--app`
more than once, or comma-separated, to record several apps. `--launch` restarts the first app once the recording runs.
Press Ctrl+C to stop, or **Stop** in the companion's notification on the emulator.

The companion sends the traffic only to the recorder, which accepts it only with the token of the
current recording. Apps that pin their certificates, and Chrome, which keeps its own list of
CAs, cannot be recorded. QUIC (HTTP/3) is blocked so that apps fall back to HTTPS over TCP.

## Record a client you configure yourself

`--listen` starts a plain HTTP proxy and waits. Export the CA first (see
[Trust the recorder's certificate](#trust-the-ca)):

```bash
mocklet record ca export -o mocklet-record-ca.pem
```

Then start the recorder, set it as the HTTP and HTTPS proxy in the client (a browser, an emulator,
another terminal), add `mocklet-record-ca.pem` to the client's trust store, use the app, and stop the
recorder with Ctrl+C:

```bash
mocklet record -o out.har --listen 127.0.0.1:8888
```

In another shell:

```bash
export HTTPS_PROXY=http://127.0.0.1:8888 HTTP_PROXY=http://127.0.0.1:8888
curl --cacert mocklet-record-ca.pem https://api.example.com/v1/items
```

`--listen` accepts only loopback addresses, because anyone who can connect can send requests through
the recorder. To record a device on your network, such as a phone, add `--allow-remote` and listen on
your LAN address. `--listen` cannot be combined with a command: a recorded command always gets its
own proxy on a free port.

### Reverse proxy

When a client lets you change only its API base URL, use `--upstream`. Every request to the
`--listen` address is sent to the upstream URL:

```bash
mocklet record -o out.har --upstream https://api.example.com --listen 127.0.0.1:8080
```

Then point the client's base URL at `http://127.0.0.1:8080`. No CA is needed on the client side,
since it talks plain HTTP to the recorder.

For a staging server with a self-signed certificate, add `--insecure-upstream`: the recorder then does
not verify server certificates.

## Keep secrets out of the file

The HAR stores everything as sent: tokens, cookies, passwords and personal data. Add
`--redact-secrets` to write it with the same [secret redaction](/concepts/redaction) that uploads use:

```bash
mocklet record -o checkout.har --redact-secrets -- ./my-tool sync
```

Credential headers and cookies, passwords in URLs, and fields named like secrets or personal data
(`password`, `token`, `api_key`, `email`, `phone` and similar) get the value `[REDACTED]`. Fields are
found in query strings, redirect URLs, JSON bodies and form-encoded bodies. In JSON, numbers, booleans
and `null` are kept, so token counts such as `"max_tokens": 256` still replay. Values shaped like a JSON
Web Token are replaced under any name (CLI v0.14.0 or later), and so are further copies of a replaced credential
in the same body (v0.15.0 or later). Other bodies (multipart, plain text,
binary) and free text inside values stay as recorded. The rules are those of
[Secret redaction](/concepts/redaction#what-is-replaced).

If your API sends credentials or personal data in headers with ordinary names, name them with
`--redact-header` (repeatable or comma-separated, compared ignoring case). It turns on
`--redact-secrets` by itself:

```bash
mocklet record -o checkout.har --redact-header X-Tenant,X-User -- ./my-tool sync
```

Redaction changes values, so a request that is matched by a redacted query value or body no longer
matches its recorded entry. See [How redacted mocks still match](/concepts/redaction#how-redacted-mocks-still-match).

## Limit body size

`--max-body` caps each stored body (default `10MB`, at most `64MB`). Longer bodies are truncated and
marked in the entry. Bodies are stored decoded, without `Content-Encoding`, so mocks replay them as
is. Request bodies can also be `snappy` (CLI v0.17.0 or later), as Prometheus remote write sends them.

A request body that cannot be decoded is stored as sent, in base64, with a `comment` that begins with
`body kept as sent`. The same request matches it. [Redaction](/concepts/redaction) removes such a body,
because secrets inside it cannot be found. `mocklet mock create` and `--create-mock` redact by default, so a
mock made that way does not match the request; `mocklet mock serve` and `mocklet replay` with the unredacted
file do.

## Turn the recording into a mock

Create a mock when the recording ends:

```bash
mocklet record -o checkout.har --create-mock --ttl-seconds 3600 -- ./my-tool sync
```

Or add the recording to a [template](/concepts/templates) as a new cumulative revision:

```bash
mocklet record -o session.har --accumulate tpl_123 -- npm test
```

`--create-mock` works like `mocklet mock create` and accepts `--ttl-seconds`, `--workspace` and
`--cross-domain-main-domain`. `--accumulate` works like `mocklet template revisions accumulate`. Both
need a [token](/integrations/cli#sign-in-and-store-the-token), and the upload is redacted as with
those commands even without `--redact-secrets`; the local file stays as recorded.

Nothing is uploaded when the recording is empty or the run failed, including a command that exits
with a non-zero code. The HAR stays on disk, so you can upload it later:

```bash
mocklet mock create checkout.har
```

To replay the file locally, without Mocklet Cloud:

```bash
mocklet mock serve checkout.har --listen 127.0.0.1:8080
```

To run the same program again against the recording, without changing its base URLs, use
[`mocklet replay`](/guides/cli/replay).

## Recover an interrupted recording

While recording, entries are appended to a spool file, `<har-file>.partial`. If the recorder is killed before it
writes the HAR, turn the spool into a HAR file:

```bash
mocklet record recover checkout.har.partial
```

It writes `checkout.har` (or the file given with `-o`) and refuses a spool that a running recording
still holds. The `-o` name cannot end in `.partial`. The spool is never redacted: add `--redact-secrets` (and any `--redact-header`) to `record recover` as well.

## Limits

- Only HTTP and HTTPS are recorded. WebSocket and other protocols pass through.
- When nothing was recorded and the run failed (the command cannot start, the address is taken), no
  HAR is written and an existing file at `-o` is left unchanged.
- `--transparent` and `--pid` work only on Linux.
- `record android` works with emulators that have a Google APIs image, not with physical devices or
  Google Play images. Apps that pin certificates cannot be recorded.

All flags are listed under [`mocklet record`](/reference/cli/#mocklet-record) in the CLI reference.
