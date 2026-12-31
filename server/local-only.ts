/** 只拒绝需要托管服务的路由。会话验证、配对和本地权限仍由原路由处理。 */
const disabled = new Set([
  "cloud", "sync", "published-pages", "published-apps", "phone-push", "bug-reports", "grok-link", "cloudflare",
  "app-triggers", "connectors/composio-sign-in", "connectors/composio-users", "shared-computers",
  "internal/devs", "updates/engines", "updates/server", "updates/clis",
]);

export function localOnlyRoute(path: string): boolean {
  const [, root, service, resource] = path.split("/");
  if (root === "api" && service === "threads" && path.endsWith("/app/publish")) return true;
  return root === "api" && Boolean(service) &&
    (service.startsWith("cloud-") || disabled.has(service) || disabled.has(service + "/" + resource));
}
