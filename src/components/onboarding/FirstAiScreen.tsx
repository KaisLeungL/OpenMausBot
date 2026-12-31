import { OllamaServer } from "@/components/OllamaServer";
import type { InstanceInfo } from "@/state/store";
import { useStoreSelector } from "@/state/store-select";
import { aiRuns } from "./welcome-ai";

export const aiReadyForChat = (entry: InstanceInfo): boolean =>
  entry.serverKind === "ollama" && aiRuns(entry) && entry.aiTest !== "failed";

export function FirstAiScreen({ onConnected, onLater }: {
  onConnected: (instance: InstanceInfo) => void; onLater: () => void;
}) {
  const instances = useStoreSelector((s) => s.instances);
  const ready = instances.filter(aiReadyForChat);
  return (
    <div className="flex min-h-full w-full flex-col items-center justify-center px-4 py-12 text-center">
      <h1 id="welcome-title" className="text-[28px] font-normal leading-[34px] text-ink">欢迎使用 MausBot 本机版</h1>
      <p className="mt-3 max-w-[400px] text-[14px] leading-6 text-ink-secondary">
        连接这台电脑上的 Ollama，或稍后在设置中添加本地模型。无需登录，使用数据上报已关闭。
      </p>
      <div className="mt-6 flex w-[340px] max-w-full flex-col gap-3">
        {ready.length ? ready.map(entry => (
          <button type="button" key={entry.instanceId} data-primary="" className="ui-button ui-button-pill ui-button-lg"
            onClick={() => onConnected(entry)}>使用 {entry.displayName}</button>
        )) : <OllamaServer visible />}
        <button type="button" className="ui-button ui-button-pill ui-button-lg" onClick={onLater}>稍后设置</button>
      </div>
    </div>
  );
}
