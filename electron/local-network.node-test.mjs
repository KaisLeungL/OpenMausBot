import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createServer } from "node:http";
import { connect } from "node:net";
import { once } from "node:events";
import { localResource } from "./local-network.mjs";
import { managedComposioBrokerUrl } from "./managed-composio.mjs";
import "./local-bootstrap.mjs";

test("只接受有效的本机地址", () => {
  for (const url of ["http://127.0.0.1:8090", "http://localhost", "ws://[::1]/", "data:text/plain,ok"]) assert.equal(localResource(url), true);
  for (const url of ["https://cloud.openmausbot.com", "https://us.i.posthog.com", "https://localhost.example.com", "https://localhost@external.invalid", "wss://outside.invalid", "file-not-found"]) assert.equal(localResource(url), false);
});
test("反向配置不能激活托管注册、签到、推送及公告", () => {
  assert.equal(managedComposioBrokerUrl("https://external.invalid", true), "");
  for (const name of ["OMB_DAILY_CHECKIN", "OMB_TELEMETRY", "OMB_PHONE_PUSH", "OMB_PHONE_RELAY", "OMB_LAN"]) assert.equal(process.env[name], "0");
  for (const name of ["OMB_OFF_THE_GRID", "OMB_DISABLE_ANNOUNCEMENTS", "OMB_DISABLE_MODEL_MANIFEST_FETCH", "OMB_DISABLE_MODEL_CATALOG_FETCH"]) assert.equal(process.env[name], "1");
});
test("拒绝外部请求，不将目标、查询参数或凭据写入错误", async () => {
  await assert.rejects(fetch("https://outside.invalid/?example=private"), err => err.code === "OMB_LOCAL_ONLY" && !err.message.includes("private"));
});
test("TCP 在解析外部主机名前终止", async () => {
  let lookups = 0;
  const socket = connect({ host: "outside.invalid", port: 443, lookup: () => { lookups++; } });
  const [err] = await once(socket, "error");
  assert.equal(err.code, "OMB_LOCAL_ONLY");
  assert.equal(lookups, 0);
});
test("回环 HTTP 可用，跳转到外部地址被拒", async () => {
  const server = createServer((req, res) => {
    if (req.url === "/out") res.writeHead(302, { location: "http://outside.invalid/" });
    res.end("ok");
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const base = "http://127.0.0.1:" + server.address().port;
    assert.equal(await (await fetch(base)).text(), "ok");
    await assert.rejects(fetch(base + "/out"), err => err.cause?.code === "OMB_LOCAL_ONLY");
  } finally { server.close(); server.closeAllConnections(); }
});
