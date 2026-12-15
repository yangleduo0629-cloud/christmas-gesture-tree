#!/bin/bash
cd "$(dirname "$0")"
echo "🎄 正在启动金色粒子圣诞树手势交互演示..."
if ! command -v node >/dev/null 2>&1; then
  echo "请先安装 Node.js"
  exit 1
fi
npx vite --port 5173 --host 127.0.0.1 --open
