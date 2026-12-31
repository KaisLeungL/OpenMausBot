# OpenMausBot 独立联网版改造与验收

本分支基于 [milind-soni/OpenMausBot 的 e1db4f9](https://github.com/milind-soni/OpenMausBot/tree/e1db4f961b5a0969170d47a5d55ca2e862620e99)。在 [个人 Fork](https://github.com/KaisLeungL/OpenMausBot) 中，工作区、账号配对、Bot 编排、权限、会话和用量账本由本机运行。无需 OpenMausBot 账号或官方云额度。可为不同 Bot 选择第三方模型或自管服务。

前一版 `81114e5` 对全部外联设限，连同搜索、浏览器和远程工具一起关掉了。本次撤销该限制，保留官方服务和产品上报的禁用措施。工作区仅接受本机连接与 Bot 可以主动访问互联网是两项独立设置。

## 如何给 Bot 选能力

| 需求 | 接入方式 | 需要注意 |
| --- | --- | --- |
| 聊天、写作、分析 | 首次连接选「OpenAI 兼容 API」，填基础 URL 和自己的密钥，可选填模型 ID。也可连接本机或局域网 Ollama | 通用 API 引擎没有独立终端与工作文件。模型服务会收到输入和上下文 |
| 写代码、处理文件 | 选择带工具的 Claude、Codex 或其他受支持引擎。兼容其协议的自建网关可用对应自定义端点 | 需相应 CLI、有效凭据、工具权限。仅兼容聊天接口的网关可能不支持 |
| 联网搜索 | 使用引擎原生搜索，如支持搜索的 Codex 配置，也可接搜索 MCP 或使用浏览器 | 搜索服务收到查询。不会给所有模型自动附加统一搜索 API |
| 操作网页 | 配置受信任的浏览器引擎，在具备相应工具的 Bot 中使用。保留原有审批 | 浏览器访问目标网站。建议使用独立浏览器配置，避免暴露私人登录状态 |
| 私有工具和连接器 | 用自己的 MCP，选本地 stdio 或远端 HTTP。可自备 Composio API Key 直连 | 远端服务会收到工具参数。依赖官方托管授权回调的连接器需改为自行授权，官方 Google 登录中继也已停用 |
| 团队工作 | 创建多个 Bot、群聊和定时任务，按职责设置模型与可用工具 | 本机服务须持续运行。远程记忆如 Hindsight 需自行配置，可能传送对话内容 |

## 源码处置与功能影响

以下列出相对上游的累计处置。删除指移除运行逻辑或依赖，个别文件保留类型和无副作用的兼容接口。

| 处理 | 源码位置 | 改造与替代 | 功能代价 |
| --- | --- | --- | --- |
| 删除 | `src/lib/analytics.ts`、`src/hooks/use-usage-snapshot.ts`、包清单 | 去掉 PostHog 和配置快照，保留本地欢迎状态，逐步淘汰无副作用的事件调用接口 | 不再获得集中用户行为分析 |
| 删除 | `electron/desktop-active.mjs`、`electron/launch-analytics.mjs`、`server/daily-checkin.ts` | 取消桌面和服务端签到及启动上报，保留本机错误记录 | 无跨安装活跃及启动统计 |
| 删除 | `server/index.ts`、`server/host/devs-reports.ts`、`server/devs-report-send.ts` | 取消开发团队消息触发、上传、重试和状态查询，拒绝旧报告工具 | 仅保留本机诊断材料，反馈需人工处理 |
| 删除 | `server/post-turn-hook.ts` | 仅保留旧配置读取兼容。每轮统计继续由本地用量账本落盘 | 外部计费回调停用 |
| 排除 | `enterprise/` | 按上游 OSS 构建方式去掉可选企业包，保留核心的权限边界 | 企业登录、续订及授权功能不可用 |
| 固定关闭 | `shared/privacy.ts`、`src/components/PrivacyRows.tsx`、`server/privacy.ts` | 页面及服务端统一为只读状态，旧配置和环境不能重新开启产品统计 | 不提供重新订阅入口 |
| 固定关闭 | `server/announcements/`、`server/model-manifest/`、`server/thread-rows/`、`server/update-check.ts`、`electron/updater.mjs` | 用随包数据，更新改为审查源码后本地构建 | 不会自动得到修复、价格和远程开关 |
| 固定关闭 | `electron/managed-composio.mjs`、`server/cloud-connected-apps.ts`、`server/app-trigger-host.ts` | 移除官方网关注册、验证、托管连接和事件队列的运行路径 | 依赖事件的自动化需改接本机 MCP、定时任务或本机 Webhook |
| 固定关闭 | `electron/cloud-account.mjs`、`server/included-services.ts`、Cloud 迁移、同步、发布与远程设备路由 | 隔离已有账户与数据，禁止恢复托管权限与使用云额度 | 无官方订阅、云电脑、云备份或网页托管 |
| 固定关闭 | `server/phone-push.ts`、`server/phone-relay.ts`、`server/tunnel.ts` | 不使用厂商推送、中继或公网隧道 | 手机异地访问和后台通知需自建 |
| 恢复联网 | `scripts/start-local.sh`、`electron/local-desktop.mjs`、`electron/main.mjs` | 去掉启动时全局外联限制，保留 PATH、供应商密钥、代理和独立数据目录 | 进程可能继承敏感变量，启动时只提供必要凭据 |
| 定向拦截 | `electron/local-bootstrap.mjs`、`electron/local-network.mjs`、`electron/server-session.mjs` | 清除托管环境，阻止已知官方域名和 PostHog 采集入口。保留本地会话和查看器权限检查 | 不限制一般第三方 HTTPS、WebSocket 或本地端点 |
| 区分路由 | `server/local-only.ts`、`server/index.ts`、`server/routes/update-check.ts` | 拒绝托管、同步、开发者反馈和官方发布。允许自有连接器、个人 Netlify 应用列表、手动更新引擎和 CLI | 不恢复产品自动更新。第三方安装或更新会联网 |
| 恢复模型 | `src/components/onboarding/FirstAiScreen.tsx`、`src/components/OllamaServer.tsx`、`server/drivers/` | 恢复多引擎选择和远程 Ollama，提供兼容 API 直达入口与能力提示 | 自备服务账号、密钥或本地模型，承担相应费用 |
| 恢复工具 | `index.html`、`rail.html`、`point.html`、`server/browser-engine.ts`、`server/mcp-remote-proxy.ts` | 放开页面 HTTPS、WSS 和嵌入网页等资源策略，复用已有浏览器与 MCP 实现 | 网站、工具及其子进程可独立联网 |
| 按需接入 | `server/hindsight/hindsight.ts`、`server/decider/`、`server/tts/` | 允许显式配置的记忆服务。辅助推理和语音沿用各自的提供商配置 | 需逐项检查实际服务商和传输内容 |

无需重写本机 SQLite、工作区、Bot 交接、审批和定时任务。若要恢复跨设备同步、手机中继、托管应用事件、远程备份、公共发布或统一授权，需要自建相应服务或选择独立供应商。这次没有另行部署这些服务。构建脚本 `scripts/bundle-server.mjs` 还排除了官方云电脑专用的会议机器人、团队云内网连接器、云备份及隧道守护进程，普通浏览器操作与远程 MCP 不依赖它们。

## 运行与切换

在 macOS 使用 Node.js 24、pnpm 10.33.0。已有本分支的新构建可以直接启动。旧构建需要重新执行 `pnpm build:local`。

```sh
git clone https://github.com/KaisLeungL/OpenMausBot.git
cd OpenMausBot
pnpm --filter openmausbot install --frozen-lockfile --ignore-scripts
pnpm build:local
sh scripts/start-local.sh
```

1. 另开终端，在仓库根目录运行 `node dist-server/pair-cli.js --port 8799`。打开 [本机工作区](http://127.0.0.1:8799/)，输入一次性配对码。默认主服务端口 8799，Webhook 端口 8800。自定义端口请设置 `OMB_PORT`、`OMB_WEBHOOK_PORT`，配对时用相同主端口。
2. 默认数据目录为 `~/.openmausbot-local`，可指定绝对路径 `OMB_DATA_DIR`。两端保持一致。沿用前一版时，建议先停服备份，复查旧模型、远程 MCP、记忆和定时任务，因为它们现在可以联网。不要把已托管的云工作区直接当成本地数据目录。
3. 可在启动前执行 `sh scripts/start-local.sh browser status`。需要下载托管浏览器组件时执行 `sh scripts/start-local.sh browser install`，或用 `OMB_AGENT_BROWSER_PATH` 指定已安装的 agent-browser。CLI 与原生组件可能需要额外安装。脚本使用数据目录下的独立 HOME，既有登录状态可能需要重新配置。
4. 选择引擎和模型，创建双 Bot 团队或直接聊天。停止服务用 Ctrl+C。本分支只交付源码与本地构建，官方安装包和 npm 同名包不含这些修改。

## 数据流与限制

- `OMB_OFF_THE_GRID=1` 沿用上游隐私标志。产品统计与每日签到固定关闭，模型和工具可以联网。消息、日志、用量、附件及工具结果仍可留存在本机。历史已发送数据不受此次改造影响。
- 服务层对 `openmausbot.com`、`mausbot.com`、`mausbot.cloud`、`mausbot.si`、`mausbot.page`、已知托管中继、官方 Composio 网关和 `i.posthog.com` 等执行域名检查。具体匹配见 `electron/local-network.mjs`。新增域名、代理、独立 CLI、外部浏览器、任意脚本和原生网络库不能靠这一层全面控制。第三方服务有自己的日志与统计规则。
- 本机非浏览器回环调用仍有上游所有者信任。不要将端口直接反向代理到公网。不要把不必要的密钥、系统套接字或个人浏览器配置交给不可信进程。Bot 间的应用权限不等同于操作系统隔离。

## 本次验收

| 项目 | 实测结果 | 证据边界 |
| --- | --- | --- |
| 构建 | `pnpm build:local` 通过，检查了前端 310、服务端 248、Electron 359 份脚本和页面 | macOS，未打包或启动签名桌面应用，其他平台未测 |
| 产品上报 | `OMB_VITEST_WORKERS=2 pnpm verify:local` 通过，34 项 Node 测试、3 项集成测试。正常和强制开启旧参数两组各等待 65 秒，旧授权写回未生效，签到文件未生成，反馈与每轮回调接收器为零 | 见 `server/testing/test-server-contacts.e2e.test.ts`、`server/devs-reports.e2e.test.ts`、`electron/local-network.node-test.mjs` |
| 启动探针 | 两次分别观察 76.066 秒、76.063 秒，读取配置、公告及版本检查，在服务端底层 fetch、http、https 上均未观察到非回环请求 | 未配置外部任务的启动窗口。提前被阻止的请求不计入，未做整机抓包 |
| 专项回归 | 43 个文件、830 项通过，覆盖兼容模型、Ollama、远程 MCP 代理、自有 HTTP 和 stdio MCP、搜索配置、隐私与引导 | 各组存在重叠，不能相加。远端 MCP 使用测试服务 |
| 模型与团队 | 从浏览器配对到中文引导，使用测试证书、测试密钥和本机模拟 HTTPS 服务，模型列表请求 1 次、对话请求 4 次，Pixel 和 Byte 均收到回复，控制台无报错 | 验证鉴权、模型发现、对话和分发。未使用真实付费密钥或评价模型质量 |
| 真实公网 | 加载服务网络策略后匿名访问 GitHub 搜索接口返回 200。agent-browser 打开维基百科，输入 TypeScript 并进入词条 | 验证联网查询和真实浏览器操作。未覆盖所有供应商的原生搜索 |
| 浏览器回归 | 分开运行 `server/browser-engine.test.ts` 有 90 项通过、1 项仅 Linux 适用而跳过，`OMB_CDP_E2E=1` 下的 `server/browser/cdp/s4-actions.e2e.test.ts` 有 34 项通过 | 两份测试合跑两次均有一个跨站 iframe 替换后的模拟登录用例未完成密码填写。单独复测通过，相关浏览器实现与上游相同，原因未定位 |

后续合并上游时，优先复查启动入口、统计 SDK、官方域名、托管路由、第三方授权与子进程环境，再重复构建和上述验证。
