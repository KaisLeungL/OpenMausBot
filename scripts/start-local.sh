#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")/.."
if [ ! -x /usr/bin/sandbox-exec ]; then
  echo '本启动器需要 macOS 沙箱。请先在系统层隔离网络，再手动启动服务。' >&2
  exit 1
fi
if [ ! -f dist-server/index.js ] || [ ! -f dist/index.html ]; then
  echo '请先执行 pnpm build:local。' >&2
  exit 1
fi
node_path=$(command -v node)
data=${OMB_DATA_DIR:-"$HOME/.openmausbot-local"}
case "$data" in
  /*) ;;
  *) echo '请指定绝对数据目录。' >&2; exit 1 ;;
esac
mkdir -p "$data/home" "$data/tmp"
exec /usr/bin/sandbox-exec -p '(version 1) (allow default) (deny network-outbound) (allow network-outbound (remote ip "localhost:*") (remote unix-socket))' \
  /usr/bin/env -i HOME="$data/home" USERPROFILE="$data/home" TMPDIR="$data/tmp" \
  LANG="${LANG:-zh_CN.UTF-8}" PATH="$(dirname "$node_path"):/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin" \
  OMB_DATA_DIR="$data" OMB_PORT="${OMB_PORT:-8799}" OMB_WEBHOOK_PORT="${OMB_WEBHOOK_PORT:-}" \
  OMB_STATIC_DIR="$PWD/dist" OMB_HINDSIGHT_LOCAL_URL="${OMB_HINDSIGHT_LOCAL_URL:-}" \
  "$node_path" dist-server/index.js
