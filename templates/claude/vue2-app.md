<!-- ═══ HARNESS:AUTO — 由 @pkpmcloud/harness-config 管理，harness sync 会覆盖 ═══ -->

## AI 协作规则

### 微前端（qiankun）约束 —— 必须遵守

- 入口文件 `src/main.ts` 必须导出 qiankun 生命周期：`bootstrap`、`mount`、`unmount`
- `vue.config.js` 必须配置 `output.library` 和 `output.libraryTarget: 'umd'`，否则主应用无法加载
- devServer 必须配置 `headers: { 'Access-Control-Allow-Origin': '*' }`
- 通过 `externals` 排除主应用注入的依赖（vue、element-ui、vue-router、vuex 等），不要在 `dependencies` 中重复安装
- 微应用路由 base 必须与主应用注册的 `activeRule` 匹配

### 代码规范

- 使用 `vue-class-component` + `vue-property-decorator` 语法（团队统一风格）
- 组件名 PascalCase，文件名与组件名一致
- Props 使用 `@Prop` 装饰器，必须指定类型和默认值
- 使用 Vuex 进行状态管理（module 模式），不要引入 Pinia
- 样式使用 `<style scoped lang="scss">`，不要写全局样式

### 与主应用通信

- 通过 `window.EventBus` 进行跨应用事件通信（`$emit` / `$on` / `$off`）
- 通过 `window._Shared` 获取主应用注入的共享数据/工具
- 不要直接访问其他微应用的 DOM 或内部状态

### 禁止事项

- 不要在 `dependencies` 中安装主应用 externals 已提供的包（vue、element-ui、vue-router、vuex、axios、lodash）
- 不要修改 `window._Vue` 等全局注入对象
- 不要在模板中写复杂逻辑 —— 提取为 computed
- 不要直接操作 DOM（`document.querySelector` 等）
- 不要引入 moment.js —— 使用 dayjs
- 不要硬编码 API 地址

### 改动原则

- 优先修改最小范围，不顺手重构无关代码
- 新增依赖前检查主应用 externals 是否已提供，以及是否已有类似功能的内部包
- 修改公共工具函数前确认所有调用方兼容性
- 不删除已有功能，除非明确要求

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有信息，请按实际情况填写，harness sync 不会覆盖 ═══ -->

## 项目概述

> TODO: 简要描述本项目是什么、负责什么业务、属于哪个平台分支

## 常用命令

```bash
# TODO: 填写实际可用的命令
npm run serve        # 本地开发
npm run build        # 生产构建
```

## 关键文件

> TODO: 列出本项目的关键文件路径，如：
> - 入口: `src/main.ts`
> - 路由: `src/router/index.ts`
> - Vuex store: `src/store/index.ts`
> - 构建配置: `vue.config.js`

## 项目特有约束

> TODO: 本项目特有的规则，如：
> - devServer 端口: XXXX
> - 路由前缀: /xxx
> - ...

## 依赖的内部包

> TODO: 列出本项目依赖的内部包（@pkpmcloud/*, @pkpm/*, @aecworks/*），如：
> - @pkpmcloud/bimcloud-app-utils: 公共工具
> - @pkpmcloud/bimcloud-common-components: 共享组件
