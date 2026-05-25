#!/usr/bin/env bash
# 提交前自动格式化：Prettier + ESLint --fix
# 在 .claude/settings.json 的 PreToolUse(Bash:git commit) hook 中配置
# 在 pre-commit-check.sh 之前执行，格式失败则阻止提交

set -e

# 获取暂存文件列表（仅新增和修改）
STAGED_FILES=$(git diff --cached --name-only --diff-filter=ACM 2>/dev/null || true)
if [ -z "$STAGED_FILES" ]; then
  exit 0
fi

FORMAT_ERRORS=0

# ── Prettier ──────────────────────────────────────────────────────────────────
if npx prettier --version >/dev/null 2>&1; then
  PRETTIER_FILES=$(echo "$STAGED_FILES" | grep -E '\.(js|ts|vue|jsx|tsx|css|scss|less|json|md|yaml|yml|html)$' || true)
  if [ -n "$PRETTIER_FILES" ]; then
    echo "[harness] Prettier --write..."
    echo "$PRETTIER_FILES" | head -20
    echo "$PRETTIER_FILES" | xargs npx prettier --write --loglevel error 2>/dev/null || {
      echo "[harness] Prettier 格式化失败，请检查代码语法"
      FORMAT_ERRORS=1
    }
    # 将格式化后的文件重新暂存
    if [ $FORMAT_ERRORS -eq 0 ]; then
      echo "$PRETTIER_FILES" | xargs git add 2>/dev/null || true
    fi
  fi
else
  echo "[harness] Prettier 未安装，跳过"
fi

# ── ESLint --fix ──────────────────────────────────────────────────────────────
if npx eslint --version >/dev/null 2>&1; then
  ESLINT_FILES=$(echo "$STAGED_FILES" | grep -E '\.(js|ts|vue|jsx|tsx)$' || true)
  if [ -n "$ESLINT_FILES" ]; then
    echo "[harness] ESLint --fix..."
    echo "$ESLINT_FILES" | head -20
    echo "$ESLINT_FILES" | xargs npx eslint --fix --quiet 2>/dev/null || {
      echo "[harness] ESLint 格式化失败，请检查代码语法"
      FORMAT_ERRORS=1
    }
    # 将格式化后的文件重新暂存
    if [ $FORMAT_ERRORS -eq 0 ]; then
      echo "$ESLINT_FILES" | xargs git add 2>/dev/null || true
    fi
  fi
else
  echo "[harness] ESLint 未安装，跳过"
fi

if [ $FORMAT_ERRORS -ne 0 ]; then
  echo "[harness] 代码格式化未通过，请修复后重新提交"
  exit 1
fi

echo "[harness] format check passed"
