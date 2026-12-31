// A server that a test starts is no install: it must not check in as one, nor register with the connected-apps service.
// Both ask whether they run from the sources, so CI's shards, whose servers are bundled (server-bundle.ts), test the answer.
import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, expect, it } from "vitest";

import { removeTempDir, waitForExit } from "./cleanup.ts";
import { freePortBlock } from "./ports.ts";

const DAILY_CHECKIN_FILE = "daily-checkin.json";
const packed = process.env.OMB_VERIFY_PACKED === "1";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SERVERS: Array<[string, Record<string, string>]> = [
  ["默认", {}],
  ["旧环境反向开启", { OMB_TELEMETRY: "1", OMB_OFF_THE_GRID: "0", OMB_DAILY_CHECKIN: "1", OMB_PHONE_PUSH: "1",
    OMB_DISABLE_ANNOUNCEMENTS: "0", OMB_DISABLE_MODEL_MANIFEST_FETCH: "0", OMB_COMPOSIO_BROKER: "on" }],
];

let child: ChildProcess | undefined;
let home = "";
afterEach(async () => {
  if (child) await waitForExit(child, { signal: "SIGTERM" });
  await removeTempDir(home);
});

it.each(SERVERS)("%s 配置下空闲启动不发送统计或请求托管服务", async (_name, env) => {
  home = mkdtempSync(join(tmpdir(), "omb-test-server-contacts-"));
  const asked = join(home, "asked.txt");
  const port = await freePortBlock([0, 1]);
  const url = `http://127.0.0.1:${port}`;
  // Refuses every request that would leave this machine, and writes down its address.
  const offline = `data:text/javascript,${encodeURIComponent(`import { appendFileSync } from "node:fs";
    const real = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
      const url = String(input?.url ?? input);
      if (url.startsWith("http://127.0.0.1:")) return real(input, init);
      appendFileSync(${JSON.stringify(asked)}, url + "\\n");
      return new Response("offline fixture", { status: 503 });
    };`)}`;
  child = spawn(process.execPath, ["--import", offline, packed ? join(ROOT, "dist-server", "index.js") : join(ROOT, "server", "index.ts")], {
    cwd: ROOT, stdio: "ignore",
    env: { PATH: process.env.PATH, HOME: home, USERPROFILE: home, OMB_DATA_DIR: home, OMB_PORT: String(port), OMB_WEBHOOK_PORT: String(port + 1), ...env },
  });
  await expect.poll(async () => (await fetch(`${url}/api/health`).catch(() => null))?.ok, { timeout: 30_000 }).toBe(true);
  const get = (path: string) => fetch(url + "/api/" + path);
  const privacy = { offTheGrid: false, usageData: true, dailyCheckin: true };
  const change = await fetch(url + "/api/config", {
    method: "PATCH", headers: { "content-type": "application/json", origin: url }, body: JSON.stringify({ privacy }),
  });
  expect(change.status).toBe(200);
  for (let i = 0; i < 2; i++) {
    const config = await (await get("config")).json() as { privacy: object };
    expect(config.privacy).toMatchObject({ offTheGrid: true, usageData: false, dailyCheckin: false });
  }
  expect((await get("announcements")).ok).toBe(true);
  const updates = await (await get("updates/check?fresh=1")).json();
  expect(updates).toMatchObject({ available: false });
  expect(updates).not.toHaveProperty("command");
  expect(await (await get("connectors/composio-users")).json()).toMatchObject({ available: false });
  expect((await get("published-apps")).status).toBe(200);
  for (const path of ["cloud/plan", "sync", "published-pages", "internal/devs/report", "bug-reports", "updates/server", "app-triggers", "phone-push"]) {
    expect((await get(path)).status).toBe(403);
  }
  // 覆盖打包服务第一次延迟刷新所处的时间窗口。
  if (packed) await new Promise(resolve => setTimeout(resolve, 65_000));
  expect(existsSync(asked) ? readFileSync(asked, "utf8") : "").toBe("");
  expect(existsSync(join(home, DAILY_CHECKIN_FILE))).toBe(false);
}, packed ? 120_000 : 60_000);
