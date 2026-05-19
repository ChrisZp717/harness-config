---
name: review-changes
description: 对照团队规范检查当前 diff
---

## 检查清单

### 通用

- [ ] 无 `console.log` / `debugger` 残留
- [ ] 无注释掉的代码块（应删除而非注释）
- [ ] 变量/函数命名语义清晰（不在名前加类型前缀如 `strName`）
- [ ] import 语句未引入未使用的模块
- [ ] 无硬编码的 magic number/string（应提取为常量）

### Vue 组件

- [ ] 组件名 PascalCase
- [ ] Props 有类型定义（TypeScript interface）
- [ ] 样式使用 `scoped`
- [ ] 模板中无复杂逻辑（复杂表达式提取为 computed）
- [ ] `v-for` 有 `:key`

### dep 共享包

- [ ] 导出已在 `src/index.ts` 中注册
- [ ] 未破坏现有 API（新增而非修改签名）
- [ ] 类型定义完整（`declaration: true`）
- [ ] package.json 版本号是否需要升级

### 微应用（qiankun）

- [ ] `vue.config.js` 中 output 配置为 UMD
- [ ] devServer 配置了跨域 headers
- [ ] 通过 externals 排除主应用注入的依赖（element-ui, vue 等）
- [ ] `src/micro-app-config.json` 中的 appName 无变更
