import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(new URL("../../" + file, import.meta.url), "utf8");

describe("本机版数据边界", () => {
  it("不重新引入统计 SDK 或发送器", () => {
    expect(read("package.json")).not.toContain("posthog-js");
    expect(read("src/lib/analytics.ts")).not.toMatch(/posthog|\bfetch\b|sendBeacon|XMLHttpRequest|WebSocket|\bimport\b/i);
    expect(read("docs/analytics.md")).toContain("本机版移除了 PostHog");
  });

  it("is the page the docs site shows", () => {
    const docs = read("docs/analytics.md");
    const site = read("apps/docs/content/docs/security/analytics.mdx");
    expect(site.slice(site.indexOf("\n---\n", 3) + "\n---\n".length)).toBe(docs.slice(docs.indexOf("\n") + 1));
  });
});
