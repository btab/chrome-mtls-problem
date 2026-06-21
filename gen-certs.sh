#!/bin/sh -

mkdir -p gen-certs.out
cd gen-certs.out

# 1. Create CA
openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout ca.key -out ca.crt -subj "/CN=Test CA"

# 2. Create Server Cert (with SANs for both domains)
openssl req -new -nodes -newkey rsa:2048 -keyout server.key -out server.csr -subj "/CN=example.com"
cat <<EOF > san.ext
subjectAltName = DNS:foo.example.com, DNS:bar.example.com
EOF
openssl x509 -req -days 365 -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial -out server.crt -extfile san.ext

# 3. Create Client Cert
openssl req -new -nodes -newkey rsa:2048 -keyout client.key -out client.csr -subj "/CN=TestClient"
openssl x509 -req -days 365 -in client.csr -CA ca.crt -CAkey ca.key -CAcreateserial -out client.crt

# 4. Package client cert for OS import (PKCS12)
openssl pkcs12 -export -out client.p12 -inkey client.key -in client.crt -passout pass:password
