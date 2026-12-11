const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { createServer } = require("../src/server");

function requestJson(port, path) {
  return new Promise((resolve, reject) => {
    http
      .get({ hostname: "127.0.0.1", port, path }, (res) => {
        let raw = "";
        res.on("data", (chunk) => {
          raw += chunk;
        });
        res.on("end", () => {
          try {
            resolve({
              statusCode: res.statusCode,
              body: JSON.parse(raw),
            });
          } catch (err) {
            reject(err);
          }
        });
      })
      .on("error", reject);
  });
}

test("GET /health returns 200 and status ok", async (t) => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());

  const address = server.address();
  const res = await requestJson(address.port, "/health");

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, "ok");
  assert.equal(res.body.service, "jenkins-cicd-demo-app");
});

test("GET / returns 200 and welcome message", async (t) => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());

  const address = server.address();
  const res = await requestJson(address.port, "/");

  assert.equal(res.statusCode, 200);
  assert.match(res.body.message, /Elevate Labs DevOps Task 2/i);
});
