import { Socket } from "node:net";

const loopback = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
const network = new Set(["http:", "https:", "ws:", "wss:"]);
const localResources = new Set(["about:", "blob:", "data:", "file:", "devtools:", "chrome:", "chrome-extension:"]);

export function localResource(input) {
  try {
    const url = new URL(input);
    if (localResources.has(url.protocol)) return true;
    return network.has(url.protocol) && loopback.has(url.hostname);
  } catch { return false; }
}

function localConnection(args) {
  const [options, host] = Array.isArray(args[0]) ? args[0] : args;
  if (options && typeof options === "object") {
    if (options.path && options.port === undefined) return true;
    return loopback.has(options.host ?? options.hostname ?? "localhost");
  }
  if (typeof options === "string" && !/^\d+$/.test(options)) return true;
  return host === undefined || typeof host === "function" || loopback.has(host);
}

const blocked = () => Object.assign(new Error("本机版禁止访问外部网络。请使用本机服务。"), { code: "OMB_LOCAL_ONLY" });

/** 只约束本进程的标准网络接口。原生扩展和外部程序还需要操作系统隔离。 */
export function installLocalNetwork() {
  const connect = Socket.prototype.connect;
  Socket.prototype.connect = function (...args) {
    if (localConnection(args)) return connect.apply(this, args);
    queueMicrotask(() => this.destroy(blocked()));
    return this;
  };
  const request = globalThis.fetch;
  globalThis.fetch = async function (input, init) {
    if (!localResource(input?.url ?? input)) throw blocked();
    return request.call(globalThis, input, init);
  };
}
