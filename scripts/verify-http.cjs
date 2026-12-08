// Drive the real production Next request handler using Node's standard HTTP parser.
// This uses an in-memory socket pair so sandboxed hosts need no listening port.
const http = require("node:http");
const { Duplex, PassThrough } = require("node:stream");

function memoryTransport(handler) {
  const server = http.createServer(handler);
  function request(path, { method = "GET", headers = {}, body } = {}) {
    const outgoing = new PassThrough();
    const incoming = new PassThrough();
    const client = Duplex.from({ writable: outgoing, readable: incoming });
    const peer = Duplex.from({ writable: incoming, readable: outgoing });
    for (const socket of [client, peer]) {
      socket.setTimeout = () => socket;
      socket.setNoDelay = () => socket;
      socket.setKeepAlive = () => socket;
      Object.defineProperty(socket, "remoteAddress", { value: "127.0.0.1" });
      Object.defineProperty(socket, "remotePort", { value: 3017 });
      socket.on("error", () => {});
    }
    const agent = new http.Agent({ keepAlive: false });
    agent.createConnection = () => {
      server.emit("connection", peer);
      return client;
    };
    const payload = body == null ? null : Buffer.from(body);
    return new Promise((resolve, reject) => {
      const req = http.request({
        host: "localhost", port: 3017, path, method, agent,
        headers: { ...headers, ...(payload ? { "content-length": payload.length } : {}) },
      }, res => {
        const chunks = [];
        res.on("data", chunk => chunks.push(chunk));
        res.on("error", reject);
        res.on("end", () => {
          clearTimeout(timer);
          resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") });
        });
      });
      const timer = setTimeout(() => req.destroy(new Error("HTTP handler timed out for " + path)), 45000);
      req.on("error", err => { clearTimeout(timer); reject(err); });
      req.end(payload);
    });
  }
  return { request, close: () => server.closeAllConnections() };
}

module.exports = { memoryTransport };
