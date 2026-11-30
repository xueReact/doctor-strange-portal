#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
PORT=8765
echo "==================================================="
echo "  奇异博士 · 悬戒任意门 3D 小游戏"
echo "  访问地址: http://localhost:${PORT}/index.html"
echo "==================================================="
(sleep 1 && (open "http://localhost:${PORT}/index.html" 2>/dev/null || xdg-open "http://localhost:${PORT}/index.html" 2>/dev/null || true)) &
cd "$DIR"
python3 -m http.server "$PORT"
