import { strict as assert } from "node:assert";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const forbidden = /us\.i\.posthog\.com|phc_[a-zA-Z0-9_]{28,}|\/api\/bug-reports\b|posthog-js|\/i\/v0\/e\//;
for (const dir of ["dist", "dist-server", "electron"]) {
  let count = 0;
  for (const name of readdirSync(dir, { recursive: true })) {
    if (!/\.(?:c?js|mjs|html)$/.test(name) || /[.-]test\./.test(name)) continue;
    const path = join(dir, name);
    const source = readFileSync(path, "utf8");
    assert(!forbidden.test(source), "产物中发现上游统计或报告发送标识 " + path);
    count++;
  }
  assert(count > 0);
  console.log(dir, count, "份脚本和页面通过检查");
}
for (const page of ["index", "rail", "point"]) {
  assert(readFileSync("dist/" + page + ".html", "utf8").includes("connect-src 'self' wss: https:;"));
}
for (const entry of ["enterprise", "prepare-cloudflared.js", "tunnel-guardian.js", "network-connector.js", "cloud-home-start.js",
  "cloud-backup-db-snapshot.js", "cloud-sync-walk.worker.js", "meetings/meetbot.js"]) {
  assert(!existsSync(join("dist-server", entry)), "本机构建中含有托管入口 " + entry);
}
assert(!JSON.parse(readFileSync("package.json", "utf8")).dependencies["posthog-js"]);
