<!-- ═══ HARNESS:AUTO — 由 @pkpmcloud/harness-config 管理，harness sync 会覆盖 ═══ -->

## 项目角色

**Vue 3 应用**，使用 Composition API 构建。构建工具因项目创建时间不同而异。

## 技术栈

- Vue 3.x + Composition API + `<script setup>`
- **构建工具因项目而异** — 新项目用 Vite（`vite.config.ts`），旧项目用 Vue CLI 5（`vue.config.js`）
- TypeScript
- Pinia（状态管理，替代 Vuex）
- Vue Router 4

## 构建 & 命令

```bash
npm install          # 安装依赖

# 本地开发
npm run dev          # Vite 项目
npm run serve        # Vue CLI 项目

npm run build        # 生产构建
npm run lint         # 代码检查
```

## 关键文件

| 文件 | 用途 |
|------|------|
| `src/main.ts` | 入口 |
| `src/router/index.ts` | 路由配置 |
| `src/stores/index.ts` | Pinia store |
| `vue.config.js` | 构建配置（Vue CLI 项目） |
| `vite.config.ts` | 构建配置（Vite 项目） |

## 项目自检

- [ ] 确认你的构建工具是 Vite 还是 Vue CLI
- [ ] 把没用到的构建命令从 HARNESS:CUSTOM 区域中删除
- [ ] 补充本项目的特有约束

## 约束

- **优先使用 `<script setup>` 语法** — 更简洁，更好的类型推导
- **Vite 项目使用 `@/*` 指向 `src/`** — 已在 tsconfig paths 中配置
- **Pinia 替代 Vuex** — 新功能用 Pinia，不引入 Vuex

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有内容，harness sync 不会覆盖 ═══ -->
