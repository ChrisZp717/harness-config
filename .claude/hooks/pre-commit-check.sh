#!/usr/bin/env bash
# 提交前检查：lint-staged + 基本校验
# 在 .claude/settings.json 的 PreToolUse(Bash:git commit) hook 中配置

set -e

echo "[harness] pre-commit check..."

# 1. ESLint 检查暂存文件
if [ -f "node_modules/.bin/eslint" ]; then
  STAGED_JS=$(git diff --cached --name-only --diff-filter=ACM | grep -E '\.(js|ts|vue|jsx|tsx)$' || true)
  if [ -n "$STAGED_JS" ]; then
    echo "$STAGED_JS" | xargs node_modules/.bin/eslint --quiet 2>/dev/null || {
      echo "[harness] ESLint 检查未通过，请修复后再提交"
      exit 1
    }
  fi
fi

# 2. 检查是否有调试代码
git diff --cached --name-only | xargs grep -l 'debugger' 2>/dev/null && {
  echo "[harness] 提交中包含 debugger 语句，请移除"
  exit 1
} || true

echo "[harness] pre-commit check passed"
