#!/usr/bin/env bash
# 校验新建组件的命名规范
# 在 .claude/settings.json 的 PostToolUse(Write) hook 中配置

set -e

NEW_FILE="$1"

# 只检查 .vue 和 .tsx 文件
if ! echo "$NEW_FILE" | grep -qE '\.(vue|tsx)$'; then
  exit 0
fi

BASENAME=$(basename "$NEW_FILE" | sed 's/\.[^.]*$//')

# Vue 组件必须以 PascalCase 命名，且以大写字母开头
if ! echo "$BASENAME" | grep -qE '^[A-Z][a-zA-Z0-9]*$'; then
  echo "[harness] 组件命名不符合规范: $BASENAME"
  echo "[harness] Vue 组件必须使用 PascalCase（大驼峰），如 MyComponent.vue"
  exit 1
fi

echo "[harness] 组件命名检查通过: $BASENAME"
