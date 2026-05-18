<!-- ═══ HARNESS:AUTO — 由 @pkpmcloud/harness-config 管理，harness sync 会覆盖 ═══ -->

## 项目角色

**Vue 2 微应用**，基于 qiankun 微前端框架，作为子应用挂载到主框架（base-frame-app）。

## 技术栈

- Vue 2.x + Composition API（@vue/composition-api）
- vue-class-component + vue-property-decorator
- Vue CLI 5（webpack）+ TypeScript
- Element UI
- qiankun（微前端生命周期导出）

## 构建 & 命令

```bash
npm install          # 安装依赖
npm run serve        # 本地开发
npm run build        # 生产构建
npm run lint         # 代码检查
```

## 关键文件

| 文件 | 用途 |
|------|------|
| `src/main.ts` | 入口，导出 qiankun 生命周期（bootstrap / mount / unmount） |
| `src/router/index.ts` | 路由配置 |
| `src/store/index.ts` | Vuex store |
| `vue.config.js` | 构建配置（devServer port、publicPath、output 为 UMD） |
| `src/micro-app-config.json` | 微应用注册信息 |

## 约束

- **UMD 输出** — `vue.config.js` 必须配置 `output.library` 和 `output.libraryTarget: 'umd'`，否则 qiankun 无法加载
- **跨域** — devServer headers 须设置 `Access-Control-Allow-Origin: *`
- **全局依赖** — 通过 `window._Vue`、`window._Shared`、`window._Repository` 等使用主应用注入的运行时
- **不要直接引入主应用已有的大型库**（如 element-ui）— 通过 externals 配置排除

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有内容，harness sync 不会覆盖 ═══ -->
