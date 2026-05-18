<!-- ═══ HARNESS:AUTO — 由 @pkpmcloud/harness-config 管理，harness sync 会覆盖 ═══ -->

## 项目角色

**Vue 3 应用**，使用 Composition API + Vite 构建（部分旧项目使用 Vue CLI 5）。

## 技术栈

- Vue 3.x + Composition API + `<script setup>`
- Vite（新项目）/ Vue CLI 5（旧项目）
- TypeScript
- Pinia（状态管理）
- Vue Router 4

## 构建 & 命令

```bash
npm install          # 安装依赖
npm run dev          # 本地开发（Vite）
npm run serve        # 本地开发（Vue CLI）
npm run build        # 生产构建
npm run lint         # 代码检查
```

## 关键文件

| 文件 | 用途 |
|------|------|
| `src/main.ts` | 入口 |
| `src/router/index.ts` | 路由配置 |
| `src/stores/index.ts` | Pinia store |
| `vite.config.ts` / `vue.config.js` | 构建配置 |

## 约束

- **优先使用 `<script setup>` 语法** — 更简洁，更好的类型推导
- **Vite 项目使用 `@/*` 指向 `src/`** — 已在 tsconfig paths 中配置
- **Pinia 替代 Vuex** — 新功能用 Pinia，不引入 Vuex

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有内容，harness sync 不会覆盖 ═══ -->
