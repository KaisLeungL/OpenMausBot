import { installLocalNetwork } from "./local-network.mjs";

installLocalNetwork();
const env = process.env;
if (["OMB_CLOUD_ROLE", "OMB_CLOUD_MACHINE_ID", "OMB_CLOUD_ADMIN_URL", "OMB_CLOUD_BOOTSTRAP_SECRET", "OMB_CLOUD_SECRETS_FD"].some(key => env[key])) {
  throw new Error("本机版禁止启动托管工作区，请使用独立的本地数据目录。");
}
for (const key of Object.keys(env)) {
  if (/^(?:OMB_CLOUD_|OMB_HOSTED_MODEL|OMB_SLACK_RELAY_|OMB_COMPOSIO_BROKER_|OMB_TUNNEL_|OMB_BUG_REPORT_URL|OMB_HINDSIGHT_API_URL|OMB_ENTERPRISE_DIR)/.test(key)
    || /^(?:https?|all|npm_config_https?)_proxy$/i.test(key)) delete env[key];
}
Object.assign(env, {
  OMB_OFF_THE_GRID: "1", OMB_TELEMETRY: "0", DO_NOT_TRACK: "1", OMB_DAILY_CHECKIN: "0",
  OMB_DISABLE_ANNOUNCEMENTS: "1", OMB_DISABLE_MODEL_MANIFEST_FETCH: "1", OMB_DISABLE_MODEL_CATALOG_FETCH: "1",
  OMB_LAN: "0", OMB_PHONE_PUSH: "0", OMB_PHONE_RELAY: "0", OMB_SERVES_TUNNEL: "0", OMB_COMPOSIO_BROKER: "off",
  OMB_LICENSE_REFRESH: "off", OMB_UPGRADE_PROMPTS: "off",
  GEMINI_TELEMETRY_ENABLED: "false", QWEN_TELEMETRY_ENABLED: "false", QWEN_USAGE_STATISTICS_ENABLED: "false",
  KIMI_DISABLE_TELEMETRY: "1", DISABLE_TELEMETRY: "1", DISABLE_ERROR_REPORTING: "1",
  GH_TELEMETRY: "false", GH_NO_UPDATE_NOTIFIER: "1", OTEL_SDK_DISABLED: "true",
});
