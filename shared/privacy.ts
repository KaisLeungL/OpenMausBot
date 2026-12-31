/** The server's environment variable that turned a switch off for the server and every page of it. */
export type UsageDataForcedBy = "OMB_TELEMETRY" | "DO_NOT_TRACK";
export type DailyCheckinForcedBy = "OMB_DAILY_CHECKIN";
export type OffTheGridForcedBy = "OMB_OFF_THE_GRID";

/** 保留原有 GET /api/config 协议。本机版不读取旧统计授权。 */
export interface PrivacyStatus {
  offTheGrid?: boolean;
  offTheGridForcedBy?: OffTheGridForcedBy;
  usageDataChoice?: boolean;
  dailyCheckinChoice?: boolean;
  usageData: boolean;
  usageDataForcedBy?: UsageDataForcedBy;
  dailyCheckin: boolean;
  dailyCheckinForcedBy?: DailyCheckinForcedBy;
}

/** 兼容旧工作区的 privacy 字段。 */
export interface PrivacyConfig {
  offTheGrid?: boolean;
  usageData?: boolean;
  dailyCheckin?: boolean;
}

type Env = Record<string, string | undefined>;

const OFF = new Set(["0", "false", "off", "no"]);
const ON = new Set(["1", "true", "on", "yes"]);
const offValue = (value: string | undefined) => value !== undefined && OFF.has(value.trim().toLowerCase());
const onValue = (value: string | undefined) => value !== undefined && ON.has(value.trim().toLowerCase());
/** DO_NOT_TRACK (consoledonottrack.com): set to anything but empty, "0" or "false". */
const doNotTrack = (value: string | undefined) => value !== undefined && value.trim() !== "" && !offValue(value);

export function usageDataForcedBy(env: Env): UsageDataForcedBy | undefined {
  if (offValue(env.OMB_TELEMETRY)) return "OMB_TELEMETRY";
  if (doNotTrack(env.DO_NOT_TRACK)) return "DO_NOT_TRACK";
  return undefined;
}

/** DO_NOT_TRACK does not turn the check-in off: only OMB_DAILY_CHECKIN=0 does. */
export function dailyCheckinForcedBy(env: Env): DailyCheckinForcedBy | undefined {
  return offValue(env.OMB_DAILY_CHECKIN) ? "OMB_DAILY_CHECKIN" : undefined;
}

/** OMB_OFF_THE_GRID=1 holds Off the grid on for the server and every page of it. */
export function offTheGridForcedBy(env: Env): OffTheGridForcedBy | undefined {
  return onValue(env.OMB_OFF_THE_GRID) ? "OMB_OFF_THE_GRID" : undefined;
}

export function privacyStatus(_config: PrivacyConfig | undefined, _env: Env): PrivacyStatus {
  return {
    offTheGrid: true, offTheGridForcedBy: "OMB_OFF_THE_GRID",
    usageDataChoice: false, dailyCheckinChoice: false,
    usageData: false, dailyCheckin: false,
  };
}

/** The Settings page both switches are on, by its page id. */
export const PRIVACY_SETTINGS_PAGE = "privacy";
