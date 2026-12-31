import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createServer } from "node:http";
import { connect } from "node:net";
import { once } from "node:events";
import { blockedServiceHost, blockedServiceUrl } from "./local-network.mjs";
import { managedComposioBrokerUrl } from "./managed-composio.mjs";
import "./local-bootstrap.mjs";

test("只拦截指定的托管和统计站点", () => {
  for (const url of [
    "https://Cloud.OpenMausBot.COM.:443/account", "https://mausbot.com", "https://mcp.mausbot.com",
    "http://us.i.posthog.com/", "wss://a.mausbot.cloud", "https://app.mausbot.si",
    "https://openmausbot-composio.milindsoni201.workers.dev", "https://omb-u-1.fly.dev/",
    "https://example.org@admin.openmausbot.com",
  ]) assert.equal(blockedServiceUrl(url), true, url);
  for (const url of [
    "https://api.openai.com/v1", "https://api.anthropic.com", "wss://maps.example/stream", "https://mcp.example/mcp",
    "http://192.168.0.25:11434", "https://example.workers.dev/", "https://example.fly.dev",
    "https://example.org/?q=openmausbot.com", "https://openmausbot.com.example.org", "https://notmausbot.com",
    "http://127.0.0.1:8799", "http://[::1]", "file:///local.html",
  ]) assert.equal(blockedServiceUrl(url), false, url);
  assert.equal(blockedServiceHost("CLOUD.OPENMAUSBOT.COM."), true);
});
test("反向配置不能激活托管注册、签到、推送及公告", () => {
  assert.equal(managedComposioBrokerUrl("https://external.invalid", true), "");
  for (const name of ["OMB_DAILY_CHECKIN", "OMB_TELEMETRY", "OMB_PHONE_PUSH", "OMB_PHONE_RELAY", "OMB_LAN"]) assert.equal(process.env[name], "0");
  for (const name of ["OMB_OFF_THE_GRID", "OMB_DISABLE_ANNOUNCEMENTS", "OMB_DISABLE_MODEL_MANIFEST_FETCH", "OMB_DISABLE_MODEL_CATALOG_FETCH"]) assert.equal(process.env[name], "1");
});
test("拒绝托管请求，不将目标、查询参数或凭据写入错误", async () => {
  await assert.rejects(fetch("https://cloud.openmausbot.com/?example=private"), err => err.code === "OMB_SERVICE_DISABLED" && !err.message.includes("private"));
});
test("TCP 在解析官方主机名前终止", async () => {
  let lookups = 0;
  const socket = connect({ host: "admin.openmausbot.com", port: 443, lookup: () => { lookups++; } });
  const [err] = await once(socket, "error");
  assert.equal(err.code, "OMB_SERVICE_DISABLED");
  assert.equal(lookups, 0);
});
test("回环 HTTP 可用，跳转到官方托管地址被拒", async () => {
  const server = createServer((req, res) => {
    if (req.url === "/out") res.writeHead(302, { location: "http://cloud.openmausbot.com/" });
    res.end("ok");
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const base = "http://127.0.0.1:" + server.address().port;
    assert.equal(await (await fetch(base)).text(), "ok");
    await assert.rejects(fetch(base + "/out"), err => err.cause?.code === "OMB_SERVICE_DISABLED");
  } finally { server.close(); server.closeAllConnections(); }
});

test("第三方模型和 MCP 域名可经正常 DNS 解析发出 HTTP 请求", async t => {
  const { default: dns } = await import("node:dns");
  const requests = [];
  const server = createServer((req, res) => {
    requests.push([req.headers.host.split(":")[0], req.url]);
    if (req.url === "/search") res.writeHead(302, { location: "http://results.example:" + server.address().port + "/page" });
    res.end("ok");
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  t.mock.method(dns, "lookup", (host, opts, cb) => {
    assert.match(host, /^(?:model|mcp|search|results)\.example$/);
    process.nextTick(() => opts.all ? cb(null, [{ address: "127.0.0.1", family: 4 }]) : cb(null, "127.0.0.1", 4));
  });
  const call = (host, path, init) => fetch(new Request("http://" + host + ".example:" + server.address().port + path, init));
  for (const [host, path] of [["model", "/v1/chat/completions"], ["mcp", "/mcp"]]) {
    assert.equal(await (await call(host, path, { method: "POST", body: "{}" })).text(), "ok");
  }
  assert.equal(await (await call("search", "/search")).text(), "ok");
  assert.deepEqual(requests, [
    ["model.example", "/v1/chat/completions"], ["mcp.example", "/mcp"],
    ["search.example", "/search"], ["results.example", "/page"],
  ]);
});
