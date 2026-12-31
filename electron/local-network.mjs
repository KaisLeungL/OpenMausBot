import { Socket } from "node:net";
import { domainToASCII } from "node:url";

const services = [
  "openmausbot.com", "mausbot.com", "mausbot.cloud", "mausbot.si", "mausbot.page",
  "omb-cloud-staging.fly.dev", "openmausbot-composio.milindsoni201.workers.dev", "i.posthog.com",
];

export function blockedServiceHost(value) {
  if (typeof value !== "string") return false;
  const host = domainToASCII(value).toLowerCase().replace(/\.+$/, "");
  return services.some(domain => host === domain || host.endsWith("." + domain))
    || /^omb-(?:c|u|t)-[a-z0-9-]+\.fly\.dev$/.test(host);
}

export function blockedServiceUrl(input) {
  try { return blockedServiceHost(new URL(input).hostname); }
  catch { return false; }
}

const blocked = () => Object.assign(new Error("此版本已停用 OpenMausBot 托管服务和产品统计。"), { code: "OMB_SERVICE_DISABLED" });

/** 请求入口阻止把凭据交给已停用的服务。连接层同时覆盖标准 TCP、WebSocket 和直接重定向。 */
export function installServiceGuard() {
  const connect = Socket.prototype.connect;
  Socket.prototype.connect = function (...args) {
    const [options, host] = Array.isArray(args[0]) ? args[0] : args;
    const target = typeof options === "object" ? options?.host ?? options?.hostname : host;
    if (!blockedServiceHost(target)) return connect.apply(this, args);
    queueMicrotask(() => this.destroy(blocked()));
    return this;
  };
  const request = globalThis.fetch;
  globalThis.fetch = async function (input, init) {
    if (blockedServiceUrl(input?.url ?? input)) throw blocked();
    return request.call(globalThis, input, init);
  };
}
