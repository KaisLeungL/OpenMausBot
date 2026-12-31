import { SettingRow } from "./SettingsPrimitives";

export function OffTheGridRow() {
  return <SettingRow title="官方云服务和数据上报已关闭" subtitle="工作区保存在本机。使用联网模型、搜索、浏览器或 MCP 时，相关内容会发送到你选择的服务。">{null}</SettingRow>;
}
