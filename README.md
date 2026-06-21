## Context

A minimal reproduction case for https://issues.chromium.org/issues/512896805.

In Chrome versions since 147 or 148 (not sure which) loading a page at `https://foo.example.com` that then uses JS to connect to `wss://bar.example.com` will fail on that second connection when the connection is secured using mTLS and self-signed certs installed using the system keychain (at least on MacOS).

By contrast, this failure did not happen in Chrome 146 and does not happen in Safari (26.5 at time of writing).

Examining the Chrome net log in the failure case reveals a useful signal:
`-SOCKET_POOL --> net_error = -110 (ERR_SSL_CLIENT_AUTH_CERT_NEEDED)` in the relevant `HTTP_STREAM_JOB` event.

The operating theory is that Chrome's recent efforts to tighten up things like Network Service sandboxing have stripped out code that would have once transparently allowed mTLS connections to peer domains from within the page. Instead, the guess would be that, rather than prompting the user via the OS's cert selection mechanism (supporting increased sandboxing), the connection code is just giving up.

## Contents

1. `gen-certs.sh`: a shell script to generate a minimal, appropriate cert chain
2. `index.html`: a minimal client page that attempts to open a `wss` connection to a peer domain (`bar.example.com`) and reports the result
3. `server`: a minimal node app to serve the index page over `https` and to support the subsequent `wss` connection

## Usage

### Generate & Install Certs

1. Run `./gen-certs.sh`
2. Import `gen-certs.out/ca.crt` into your system keychain as a trusted root cert
   - **MacOS**: double-click the file, add to `login` keychain, double click on resulting keychain entry, open `Trust` section, `When using this certificate` as `Always Trust`
3. Import `gen-certs.out/client.p12` into your system keychain
   - **MacOS**: double-click the file, add to `login` keychain

### Run Server

1. Install the 1 npm dependency: `cd server && npm install && cd ..`
2. Run the server: `node server/server.js`

### Override DNS

1. Configure local DNS overrides so that `foo.example.com` and `bar.example.com` point to `127.0.0.1`
   - **MacOS**: add both entries to `/etc/hosts`, nudge DNS service with `sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder`

### Open Client In Browser

1. Navigate to `https://foo.example.com`
2. You should be presented with a client cert selection screen, allowing you to choose the one matching client cert
3. The page should load and then rapidly show `SUCCEEDED` or `FAILED` based on whether this problem exists in your browser

#### Chrome (Failing)

![Chrome Failing](./chrome.png)

#### Safari (Succeeding)

![Safari Succeeding](./safari.png)

### Cleanup

1. Remove both test certs from your system keychain
2. Remove the overrides from your local DNS configuration
