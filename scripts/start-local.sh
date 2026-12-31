#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")/.."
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
export HOME="$data/home" USERPROFILE="$data/home" TMPDIR="$data/tmp"
export OMB_DATA_DIR="$data" OMB_PORT="${OMB_PORT:-8799}" OMB_STATIC_DIR="$PWD/dist"
if [ "$#" -eq 2 ] && [ "$1" = browser ] && { [ "$2" = install ] || [ "$2" = status ]; }; then
  exec "$node_path" dist-server/openmausbot.js browser "$2"
fi
if [ "$#" -ne 0 ]; then
  echo '用法为 sh scripts/start-local.sh [browser install|browser status]' >&2
  exit 1
fi
exec "$node_path" dist-server/index.js
