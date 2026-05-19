#!/usr/bin/env bash
# dep 目录文件改动后，自动运行该包的单元测试
# 在 .claude/settings.json 的 PostToolUse(Edit) hook 中配置

set -e

CHANGED_FILE="$1"
PACKAGE_DIR=$(echo "$CHANGED_FILE" | grep -oP 'dep/[^/]+' | head -1)

if [ -z "$PACKAGE_DIR" ]; then
  exit 0
fi

echo "[harness] dep 包文件变更: $CHANGED_FILE → 运行 $PACKAGE_DIR 测试..."
cd "$PACKAGE_DIR"

if npm run test 2>/dev/null; then
  echo "[harness] $PACKAGE_DIR 测试通过"
else
  echo "[harness] $PACKAGE_DIR 测试失败，请检查"
  exit 1
fi
