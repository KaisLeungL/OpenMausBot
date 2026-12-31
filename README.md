# OpenMausBot 独立联网版

这是从 [milind-soni/OpenMausBot](https://github.com/milind-soni/OpenMausBot/tree/e1db4f961b5a0969170d47a5d55ca2e862620e99) 派生的个人维护分支，面向单台 Mac 上的 Personal Agent 和多 Bot 工作区。关闭 OpenMausBot 官方托管服务、产品统计和开发者报告。可直连第三方模型 API、搜索网站、操作浏览器、使用本地或远程 MCP。相关服务会收到执行任务所需的数据。上游安装包、在线安装脚本及 npm 同名包不包含这些改动。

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

在配对页输入代码。选择「OpenAI 兼容 API」填写供应商或自建网关的基础 URL、密钥和模型，或选择 Ollama、Claude、ChatGPT、OpenCode 等引擎。可稍后设置。停止服务用 Ctrl+C。

- 首次运行默认使用独立目录 `~/.openmausbot-local`。如已用本分支的前一版，可以沿用该目录。多套环境请分别使用绝对路径 `OMB_DATA_DIR`，并让配对终端使用相同设置。不要直接指向上游云工作区。
- 工作区只监听本机。启动脚本保留当前终端的 PATH、代理和密钥，另设数据目录内的 HOME。只传入本次需要的环境变量。某些 CLI 和原生依赖需要另行安装或登录。
- 搜索可选支持联网的引擎、浏览器或搜索 MCP。可在启动前用 `sh scripts/start-local.sh browser status` 检查浏览器组件，按需执行 `sh scripts/start-local.sh browser install`。通用 API 引擎没有独立终端或工作文件，执行型 Bot 应选择具备所需工具的引擎。
- 构建后可运行 `pnpm verify:local`。在 macOS 上验证了本地服务和网页。未发布签名桌面安装包。

## 来源与声明

原项目 © 2026 Supamaus Software Private Limited 和 OpenMausBot contributors。保留 [Apache License 2.0](LICENSE)、[NOTICE](NOTICE) 以及各组件自己的声明。上游的企业适配器不包含在本分支中。上游项目名称仅用于标识来源，此分支由个人维护。

Cua Driver 相关组件的 MIT、SIL OFL 1.1、MPL-2.0 等条款和清单见 [third_party/cua-driver](third_party/cua-driver/)。机器人头像引擎与设计来自 [Open Bot Avatar](https://github.com/DominikScholz/open-bot-avatar)，© 2026 Dominik Scholz，按 MIT 许可使用，详见[头像组件声明](packages/phone-protocol/src/open-bot-avatar/)。

上游项目独立开发，受 Grok Bot 启发，与 xAI 没有隶属或背书关系。Grok 为其权利人的商标。需要上游其他平台的原始说明时，请查看[基线 README](https://github.com/milind-soni/OpenMausBot/blob/e1db4f961b5a0969170d47a5d55ca2e862620e99/README.md)。
