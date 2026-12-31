import { afterEach, describe, expect, it } from "vitest";

import { privacyStatus } from "../shared/privacy.ts";
import { boxEnvironment } from "./bot-box/env.ts";
import { bindPrivacy, carriedOptOut, currentPrivacy, ENGINE_TELEMETRY_OPT_OUT, usageDataOn, withEngineTelemetryChoice } from "./privacy.ts";

afterEach(() => bindPrivacy(() => ({})));

describe("联网运行时也不可开启上报", () => {
  it.each([undefined, {}, { offTheGrid: false, usageData: true, dailyCheckin: true }])("不接受旧授权 %o", (privacy) => {
    const env = { OMB_OFF_THE_GRID: "0", OMB_TELEMETRY: "1", OMB_DAILY_CHECKIN: "1" };
    bindPrivacy(() => ({ privacy }));
    expect(privacyStatus(privacy, env)).toMatchObject({
      offTheGrid: true, usageData: false, dailyCheckin: false, usageDataChoice: false, dailyCheckinChoice: false,
    });
    expect(currentPrivacy(env)).toEqual(privacyStatus(privacy, env));
    expect(usageDataOn(env)).toBe(false);
  });
});

describe("an opt-out the desktop app kept before the server had a switch", () => {
  it("is kept by the desktop's server once, while the server has no choice of its own", () => {
    const off = { OMB_USAGE_DATA_OPTED_OUT: "1" };
    expect(carriedOptOut(undefined, off)).toEqual({ privacy: { usageData: false } });
    expect(carriedOptOut({ dailyCheckin: false }, off)).toEqual({ privacy: { dailyCheckin: false, usageData: false } });
    expect(carriedOptOut({ usageData: true }, off), "a choice the server kept stands").toBeNull();
    expect(carriedOptOut(undefined, {})).toBeNull();
  });
});

describe("the engines' own telemetry", () => {
  it("gets Gemini CLI's, Qwen Code's and Kimi CLI's documented opt-outs only while usage data is off, and nothing of Claude Code's", () => {
    expect(withEngineTelemetryChoice({ PATH: "/bin" }, true)).toEqual({ PATH: "/bin" });
    expect(withEngineTelemetryChoice({ PATH: "/bin" }, false)).toEqual({ PATH: "/bin", GEMINI_TELEMETRY_ENABLED: "false", QWEN_TELEMETRY_ENABLED: "false",
      QWEN_USAGE_STATISTICS_ENABLED: "false", KIMI_DISABLE_TELEMETRY: "1" });
    for (const claude of ["DISABLE_TELEMETRY", "DISABLE_ERROR_REPORTING", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC"]) expect(ENGINE_TELEMETRY_OPT_OUT).not.toHaveProperty(claude);
  });

  it("reaches an engine inside the bot box", () => {
    expect(boxEnvironment({ ...ENGINE_TELEMETRY_OPT_OUT })).toEqual(ENGINE_TELEMETRY_OPT_OUT);
  });
});
