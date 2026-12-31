# OpenMausBot 本机版

这是从 [milind-soni/OpenMausBot](https://github.com/milind-soni/OpenMausBot/tree/e1db4f961b5a0969170d47a5d55ca2e862620e99) 派生的个人维护分支，面向单台 Mac 上的 Personal Agent 和多 Bot 工作区。使用本机模型、独立数据目录和浏览器配对，关闭产品统计、开发者报告和官方托管服务。上游安装包、在线安装脚本及 npm 同名包不包含这些改动。

[逐模块改造、功能影响与验收](docs/local-edition.md) · [数据留存边界](docs/analytics.md) · [许可证](LICENSE) · [版权和第三方声明](NOTICE)

## 在 macOS 上运行

使用 Node.js 24 和 pnpm 10.33.0。首次准备依赖和模型可能需要网络。已有本机构建时直接运行最后一条命令。

```sh
git clone https://github.com/KaisLeungL/OpenMausBot.git
cd OpenMausBot
pnpm --filter openmausbot install --frozen-lockfile --ignore-scripts
pnpm build:local
sh scripts/start-local.sh
```

保留运行服务的终端。浏览器打开 [本机工作区](http://127.0.0.1:8799/)，在仓库根目录的第二个终端生成一次性配对码。

```sh
node dist-server/pair-cli.js --port 8799
```

在配对页输入代码。选择已在本机运行、加载了本地模型的 Ollama。默认检测 `http://127.0.0.1:11434`，也可填其他本机端口。选择模型后可以创建双 Bot 群组。没有模型时可先查看工作区。用 Ctrl+C 停止服务。

- 首次请使用空目录，默认 `~/.openmausbot-local`。避免复用已有云账号、工作区和密钥。保留浏览器配对和原有工具审批。
- 日常启动建议直接运行 `sh scripts/start-local.sh`。该命令绕开包管理器的版本下载，使用 macOS 沙箱并清理继承的环境。`pnpm start:local` 也调用该脚本，前提是 pnpm 已经就绪。
- 沙箱限制普通子进程直接外联，无法隔离所有本机文件、系统服务或其他进程。独立运行的模型、浏览器、MCP 和代理仍需各自限制网络。不要把服务端口暴露到局域网或公网。
- 构建后可运行 `pnpm verify:local`。其中两组打包服务测试会各等待 65 秒。此分支验证了 macOS 本地服务和网页。未发布签名桌面安装包，也未验收其他系统。

## 来源与声明

原项目 © 2026 Supamaus Software Private Limited 和 OpenMausBot contributors。保留 [Apache License 2.0](LICENSE)、[NOTICE](NOTICE) 以及各组件自己的声明。上游的企业适配器不包含在本分支中。上游项目名称仅用于标识来源，此分支由个人维护。

Cua Driver 相关组件的 MIT、SIL OFL 1.1、MPL-2.0 等条款和清单见 [third_party/cua-driver](third_party/cua-driver/)。机器人头像引擎与设计来自 [Open Bot Avatar](https://github.com/DominikScholz/open-bot-avatar)，© 2026 Dominik Scholz，按 MIT 许可使用，详见[头像组件声明](packages/phone-protocol/src/open-bot-avatar/)。

上游项目独立开发，受 Grok Bot 启发，与 xAI 没有隶属或背书关系。Grok 为其权利人的商标。需要上游其他平台的原始说明时，请查看[基线 README](https://github.com/milind-soni/OpenMausBot/blob/e1db4f961b5a0969170d47a5d55ca2e862620e99/README.md)。
