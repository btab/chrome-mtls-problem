const https = require("https");
const fs = require("fs");
const WebSocket = require("ws");

const options = {
  key: fs.readFileSync("gen-certs.out/server.key"),
  cert: fs.readFileSync("gen-certs.out/server.crt"),
  ca: fs.readFileSync("gen-certs.out/ca.crt"),
  requestCert: true, // Crucial: Enforces mTLS
  rejectUnauthorized: true,
};

// 1. Create HTTPS Server
const server = https.createServer(options, (req, res) => {
  // Check hostname to simulate different subdomains
  const host = req.headers.host;

  if (host.startsWith("foo.example.com")) {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(fs.readFileSync("index.html"));
  } else {
    res.writeHead(403);
    res.end("Access denied");
  }
});

// 2. Create WebSocket Server bound to the same HTTPS instance
const wss = new WebSocket.Server({ noServer: true });

wss.on("connection", (ws, req) => {
  console.log("Successfully connected via mTLS WebSocket!");
  ws.send("hello from mTLS secure websocket");
});

// Handle the upgrade manually to intercept host/certs if needed
server.on("upgrade", (request, socket, head) => {
  const host = request.headers.host || "";

  if (host.startsWith("bar.example.com")) {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  } else {
    socket.destroy();
  }
});

server.listen(443, () => {
  console.log("mTLS Test Server running on port 443");
});
