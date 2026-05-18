<!-- ═══ HARNESS:AUTO — 由 @pkpmcloud/harness-config 管理，harness sync 会覆盖 ═══ -->

## AI 协作规则

### 代码规范

- 使用 `<script setup lang="ts">` 语法，不要使用 Options API 或 `defineComponent`
- 组件名使用 PascalCase，文件名使用 kebab-case 或 PascalCase（与组件名一致）
- Props / Emits 必须有 TypeScript 类型定义，使用 `defineProps<Props>()` 和 `defineEmits<Emits>()`
- 使用 `ref` / `computed` 而非 `reactive`（`reactive` 有解构丢失响应性的问题）
- 使用 Pinia 进行状态管理（新项目/新功能）—— 存量 Vuex 项目保持现有方案，不要混用
- 样式使用 `<style scoped lang="scss">`，不要写全局样式（除非明确是全局样式文件）

### 目录规范

- 组件放在 `src/components/` 下，按功能分子目录
- 页面放在 `src/views/` 下，与路由路径对应
- 工具函数放在 `src/utils/` 下，按功能模块拆分文件
- 类型定义放在 `src/types/` 下
- 静态资源放在 `src/assets/` 下

### 禁止事项

- 不要在模板中写复杂逻辑 —— 提取为 computed
- 不要直接操作 DOM（`document.querySelector` 等）—— 使用 ref + template ref
- 不要在 `watch` / `watchEffect` 中修改被监听的状态（会导致无限循环）
- 不要引入 moment.js —— 使用 dayjs
- 不要在组件内硬编码 API 地址 —— 使用环境变量或配置文件
- 不要使用 `any` 类型 —— 至少用 `unknown` 或 `Record<string, unknown>`

### 改动原则

- 优先修改最小范围，不顺手重构无关代码
- 新增依赖前检查是否已有类似功能的包
- 修改公共工具函数前确认所有调用方兼容性
- 不删除已有功能，除非明确要求

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有信息，请按实际情况填写，harness sync 不会覆盖 ═══ -->

## 项目概述

> TODO: 简要描述本项目是什么、负责什么业务

## 技术栈

> TODO: 列出实际使用的技术栈，如：
> - 构建工具: Vite 5 / Vue CLI 5
> - 状态管理: Pinia
> - UI 库: Element Plus / TDesign / 无
> - ...

## 常用命令

```bash
# TODO: 填写实际可用的命令
npm run dev          # 本地开发
npm run build        # 生产构建
```

## 关键文件

> TODO: 列出本项目的关键文件路径，如：
> - 入口: `src/main.ts`
> - 路由: `src/router/index.ts`
> - ...

## 项目特有约束

> TODO: 本项目特有的规则，如：
> - devServer 端口: XXXX
> - 路由前缀: /xxx
> - ...

## 项目特有依赖

> TODO: 列出本项目依赖的内部包（@pkpmcloud/*, @pkpm/*, @aecworks/*），如：
> - @pkpmcloud/bimcloud-app-utils: 公共工具
