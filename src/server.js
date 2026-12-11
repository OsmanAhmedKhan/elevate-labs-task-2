const http = require("node:http");

const PORT = Number(process.env.PORT) || 3000;
const APP_VERSION = process.env.APP_VERSION || "1.0.0";

function createServer() {
  return http.createServer((req, res) => {
    const url = req.url || "/";

    if (url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "ok",
          service: "jenkins-cicd-demo-app",
          version: APP_VERSION,
          timestamp: new Date().toISOString(),
        })
      );
      return;
    }

    if (url === "/") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          message: "Hello from Elevate Labs DevOps Task 2 Jenkins Pipeline!",
          version: APP_VERSION,
        })
      );
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not Found" }));
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

module.exports = { createServer };
