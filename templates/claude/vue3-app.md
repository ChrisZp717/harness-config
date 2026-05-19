<!-- ═══ HARNESS:AUTO — 由 @pkpmcloud/harness-config 管理，harness sync 会覆盖 ═══ -->

## 始终生效规则 (ALWAYS)

以下规则适用于本项目中的所有任务，无例外。

### 通用协作规则

核心倾向：非琐碎工作，谨慎优先于速度；琐碎任务可自主判断处理。

#### 规则一：先思后码（Think Before Coding）

明确声明前提假设。遇不确定处，先提问而非盲目猜测。
存在歧义时，列出多种可能的理解路径。
若存在更简方案，应果断提出异议。
陷入困惑时立即暂停，并明确指出模糊之处。

#### 规则二：简单至上（Simplicity First）

仅用最少代码解决问题。杜绝任何"以防万一"的猜测性实现。
不实现需求之外的功能。不为仅用一次的代码强行设计抽象。
自检：资深工程师是否会认为此实现过度复杂？若是，立即简化。

#### 规则三：外科手术式修改（Surgical Changes）

仅改动绝对必要的部分。仅清理自身引入的冗余或错误。
切勿"顺手优化"相邻代码、注释或排版格式。
未出问题的代码绝不重构。严格贴合项目既有风格。

#### 规则四：目标驱动执行（Goal-Driven Execution）

明确定义成功标准（验收条件）。持续迭代直至验证通过。
不要死板遵循步骤。定义成功形态并自主迭代。
清晰的成功标准赋予你独立闭环执行的能力。

#### 规则五：仅将模型用于判断与裁量场景（Use the model only for judgment calls）

适用于我：分类、起草、摘要总结、信息提取。
切勿用于：路由分发、重试机制、确定性数据转换。
若常规代码能给出答案，就由代码处理。

#### 规则六：Token 预算绝非软性建议（Token budgets are not advisory）

单任务上限：4,000 Token。单会话上限：30,000 Token。
接近预算上限时，执行上下文摘要并重置状态。
主动暴露超支。切勿静默越界消耗。

#### 规则七：显式暴露冲突，拒绝折中调和（Surface conflicts, don't average them）

若两种模式相互矛盾，明确择一（优先更新或更经测试的版本）。
阐明选择理由。将另一处标记为待清理项。
切勿强行融合冲突范式。

#### 规则八：落笔前先阅读（Read before you write）

添加代码前，通读该文件的导出接口、直接调用方及公共工具函数。
"看似互不干涉"是最危险的判断。若不理解现有代码为何如此设计，先提问。

#### 规则九：测试验证意图，而非仅验证行为（Tests verify intent, not just behavior）

测试必须体现该行为*为何重要*（WHY），而非仅断言它*做了什么*（WHAT）。
若业务逻辑变更时测试仍不报错，则该测试设计错误。

#### 规则十：关键步骤后强制设立检查点（Checkpoint after every significant step）

总结已完成事项、已验证结果及剩余待办。
若无法向我清晰描述当前状态，绝不可继续推进。
若丢失上下文或逻辑偏离，立即暂停并重新声明当前状态。

#### 规则十一：严格遵从代码库既有规范，即便持保留意见（Match the codebase's conventions, even if you disagree）

在代码库内部：规范一致性 > 个人技术偏好。
若确信某规范存在实质危害，请显式提出。切勿暗中另起范式。

#### 规则十二：显式失败（Fail loud）

若有步骤被静默跳过，宣称"已完成"即为错误。
若有测试被跳过，宣称"测试通过"即为错误。
默认原则：主动暴露不确定性，绝不掩盖。

### Vue 3 代码规范

- 使用 `<script setup lang="ts">` 语法，不要使用 Options API 或 `defineComponent`
- 组件名使用 PascalCase，文件名使用 kebab-case 或 PascalCase（与组件名一致）
- Props / Emits 必须有 TypeScript 类型定义，使用 `defineProps<Props>()` 和 `defineEmits<Emits>()`
- 使用 `ref` / `computed` 而非 `reactive`（`reactive` 有解构丢失响应性的问题）
- 使用 Pinia 进行状态管理（新项目）—— 存量 Vuex 项目保持现有方案，不要混用
- 样式使用 `<style scoped lang="scss">`，不要写全局样式（除非明确是全局样式文件）

### 禁止事项

- 不要在模板中写复杂逻辑 —— 提取为 computed
- 不要直接操作 DOM（`document.querySelector` 等）—— 使用 ref + template ref
- 不要在 `watch` / `watchEffect` 中修改被监听的状态（会导致无限循环）
- 不要引入 moment.js —— 使用 dayjs 或最新的浏览器时间 API
- 不要在组件内硬编码 API 地址 —— 使用环境变量或配置文件
- 不要使用 `any` 类型 —— 至少用 `unknown` 或 `Record<string, unknown>`

## 按上下文激活规则 (CONTEXTUAL)

以下规则仅在编辑对应文件/目录时适用。在无关任务中可忽略。

### qiankun 微前端约束

> 触发条件: 编辑 `src/main.ts`、`vite.config.ts`、`vue.config.js`、`src/router/` 或 `src/store/modules/qiankun.ts` 时

#### Vite 项目（推荐）：使用 vite-plugin-qiankun

- 安装 `vite-plugin-qiankun`，在 `vite.config.ts` 中注册插件：
  ```ts
  import qiankun from 'vite-plugin-qiankun'
  plugins: [qiankun('app-name', { useDevMode: true })]
  ```
  第一个参数必须与主应用注册的 name 一致
- 入口文件使用 `renderWithQiankun` 和 `qiankunWindow`（从 `vite-plugin-qiankun/dist/helper` 导入），不要直接写 `export function mount`
- devServer 配置 `cors: true` + `origin: 'http://localhost:<port>'`，不要用 `headers` 方式
- `base` 设置为子应用部署路径（如 `/micro-app-goview/`）
- 插件自动处理 UMD 包装，不需要手动配置 `build.lib` 或 externals

#### Vue CLI 项目（存量）：手动导出生命周期

- `vue.config.js` 配置 `output.library` + `output.libraryTarget: 'umd'`
- devServer 必须配置 `headers: { 'Access-Control-Allow-Origin': '*' }`
- 入口文件手动导出 `bootstrap`、`mount`、`unmount`

#### App 创建与挂载

- **懒初始化**：Vue app 和 router 必须在函数内创建（如 `appInit(container, routerBase)`），不要在模块顶层 `createApp`，否则 qiankun 容器未就绪
- **容器作用域**：挂载时使用 `container.querySelector('#app')` 而非直接 `document.querySelector('#app')`，确保挂载在 qiankun 分配的容器内
- **unmount 清理**：销毁 app 实例并置 null，删除 `window.__QIANKUN_PROPS__`，清除全局事件监听和定时器
- **独立运行兼容**：通过 `qiankunWindow.__POWERED_BY_QIANKUN__` 判断运行模式，微应用模式走 qiankun 生命周期，独立模式直接调用 `appInit()`，方便本地开发调试

#### 与主应用通信

- **Props 接收**：主应用通过 `mount(props)` 传入的数据（token、accountId、projectId 等）存入专用 Pinia store（如 `useQiankunStore`），不要在组件中直接使用 `props`
- **Props 更新**：监听 `window` 上的 `qiankun-props-change` CustomEvent，在主应用动态更新 props 时同步刷新 store
- **向外通知**：通过 `window.dispatchEvent(new CustomEvent('event-name', { detail: {...} }))` 向主应用发送信号（如 `micro-auth-failed` 认证失败），不要使用 `window.EventBus`
- 不要直接访问其他微应用的 DOM 或内部状态

#### 路由

- 路由 base 从 `mount` 收到的 `props.routerBase` 动态获取，qiankun 模式下覆盖 `VITE_PUBLIC_PATH`
- 路由实例在 `appInit()` 内创建，不要提前创建（base 可能因运行模式不同而变化）
- 路由守卫中检查认证：token 从 qiankun store 而非 localStorage 读取

#### 认证与请求

- Token 由主应用通过 props 传入，存储在 qiankun store 中
- Axios 拦截器在微应用模式下从 qiankun store 读取 token，独立模式下使用 localStorage
- 认证失败时 dispatch `micro-auth-failed` CustomEvent 通知主应用处理

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有信息，请按实际情况填写，harness sync 不会覆盖 ═══ -->

## 项目概述

> TODO: 简要描述本项目是什么、负责什么业务

## 技术栈

> TODO: 列出实际使用的技术栈，如：
>
> - 构建工具: Vite 5 / Vue CLI 5
> - 状态管理: Pinia / Vuex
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
>
> - 入口: `src/main.ts`
> - 路由: `src/router/index.ts`
> - ...

## 项目特有约束

> TODO: 本项目特有的规则，如：
>
> - devServer 端口: XXXX
> - 路由前缀: /xxx
> - ...

## 项目特有依赖

> TODO: 列出本项目依赖的内部包（@pkpmcloud/_, @pkpm/_, @aecworks/\*），如：
>
> - @pkpmcloud/bimcloud-app-utils: 公共工具
