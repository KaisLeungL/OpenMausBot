/** 旧组件的调用接口。不存储事件、设备标识或任何待发送记录。 */
export function track(_event: string, _props?: Record<string, unknown>): void {}
export async function initAnalytics(): Promise<void> {}
export const analyticsEnabled = () => false;
export function analyticsSurface(): "local" | "server" {
  return globalThis.window?.ogb?.environments ? "local" : "server";
}

const GATE_KEY = "omb-email-gate";
export function emailGateDone(): boolean {
  return Boolean(localStorage.getItem(GATE_KEY));
}
export function setEmailGateDone(status: "submitted" | "skipped") {
  localStorage.setItem(GATE_KEY, status);
}
