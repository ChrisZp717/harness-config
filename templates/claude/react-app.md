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

### React 代码规范

- 使用函数式组件 + Hooks，不要使用 Class 组件
- 组件名 PascalCase，文件名 PascalCase（与组件名一致）
- Props 必须有 TypeScript 类型定义：`interface Props { ... }` 或 `type Props = ...`
- 使用 `useState` / `useReducer` 管理局部状态，全局状态使用 Zustand 或 Redux Toolkit
- 自定义 Hook 以 `use` 开头（如 `useFetch`、`useAuth`），放在 `src/hooks/` 下
- 使用 React Router v6 进行路由管理
- 样式方案：CSS Modules（`.module.scss`）或 Tailwind CSS，不要写全局样式

### 禁止事项

- 不要在组件内硬编码 API 地址 —— 使用环境变量或配置文件
- 不要在 JSX 中写复杂逻辑 —— 提取为变量或函数
- 不要在 `useEffect` 中遗漏依赖项（React 18 Strict Mode 下会重复执行）
- 不要引入 moment.js —— 使用 dayjs 或最新的浏览器时间 API
- 不要使用 `any` 类型 —— 至少用 `unknown` 或 `Record<string, unknown>`
- 不要直接操作 DOM（`document.querySelector` 等）—— 使用 ref（`useRef`）
- 不要提交 `console.log` / `debugger` 到仓库

## 按上下文激活规则 (CONTEXTUAL)

以下规则仅在编辑对应文件/目录时适用。在无关任务中可忽略。

### 目录规范

> 触发条件: 新建文件或移动文件时

- 组件放在 `src/components/` 下，按功能分子目录
- 页面放在 `src/pages/` 或 `src/views/` 下，与路由路径对应
- 自定义 Hook 放在 `src/hooks/` 下
- API 请求放在 `src/api/` 或 `src/services/` 下
- 类型定义放在 `src/types/` 下
- 静态资源放在 `src/assets/` 下

### 状态管理

> 触发条件: 添加/修改全局状态时

- 新增全局状态前，确认是否可以用组件组合或 Context 替代
- Zustand store 保持小而专注，按业务领域拆分，不要写巨型 store
- Redux Toolkit 使用 `createSlice` 组织 reducer + actions，不用手写 action types
- 异步状态（loading/error/data）使用 React Query（TanStack Query）管理，不要手动在 store 中维护

### 微前端约束

> 触发条件: 编辑 `src/main.tsx`、构建配置或涉及路由配置时

- 入口文件 `src/main.tsx` 必须导出生命周期：`bootstrap`、`mount`、`unmount`
- 构建输出必须为 UMD 格式
- devServer 必须配置 CORS 头：`Access-Control-Allow-Origin: *`
- 通过 externals 排除主应用注入的依赖，不要在 `dependencies` 中重复安装
- 路由 base 必须与主应用注册的 `activeRule` 匹配

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有信息，请按实际情况填写，harness sync 不会覆盖 ═══ -->

## 项目概述

> TODO: 简要描述本项目是什么、负责什么业务

## 技术栈

> TODO: 列出实际使用的技术栈，如：
>
> - 构建工具: Vite 5 / Next.js / CRA
> - 状态管理: Zustand / Redux Toolkit / React Query
> - UI 库: Ant Design / Material UI / TDesign / 无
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
> - 入口: `src/main.tsx`
> - 路由: `src/router/index.tsx`
> - ...

## 项目特有约束

> TODO: 本项目特有的规则，如：
>
> - devServer 端口: XXXX
> - 路由前缀: /xxx
> - ...

## 项目特有依赖

> TODO: 列出本项目依赖的内部包（@pkpmcloud/*, @pkpm/*, @aecworks/*），如：
>
> - @pkpmcloud/bimcloud-app-utils: 公共工具
