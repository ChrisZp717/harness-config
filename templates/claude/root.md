<!-- ═══ HARNESS:AUTO — 由 @pkpmcloud/harness-config 管理，harness sync 会覆盖 ═══ -->

# 项目概述

本项目采用 **qiankun 微前端架构**，包含多个独立仓库的微应用和共享依赖包。

## 目录结构

```
./
├── dep/               # 共享依赖包（npm 发布到私有 registry）
├── apps/              # 业务应用（独立 git 仓库）
│   ├── vue2/          # Vue 2 微应用（qiankun）
│   └── vue3/          # Vue 3 应用
└── docs/              # 文档
```

## 全局约束

- **Node 版本**: >= 24.0.0
- **包管理器**: 各仓库独立使用 npm（package-lock.json）
- **私有 registry**: `http://222.249.116.8:9010/`（@pkpm, @pkpmcloud, @aecworks scope）
- **分支命名**: `develop-<platform>` / `master-<platform>` 多平台并行模式
- **微前端通信**: 通过 `window.EventBus` 和 `window._Shared` 全局对象

## 通用命令

```bash
# dep/ 包构建（各包独立）
cd dep/<package-name> && npm run build

# Vue 2 应用（vue-cli-service）
cd apps/vue2/<app-name> && npm run serve

# Vue 3 应用（vite）
cd apps/vue3/<app-name> && npm run dev
```

## AI Harness

统一配置由 `@pkpmcloud/harness-config` 管理。
接入: `npx harness init`
更新: `npm update @pkpmcloud/harness-config && npx harness sync`

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有内容，harness sync 不会覆盖 ═══ -->
