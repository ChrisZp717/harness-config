<!-- ═══ HARNESS:AUTO — 由 @pkpmcloud/harness-config 管理，harness sync 会覆盖 ═══ -->

## AI 协作规则

### 仓库导航

- `dep/` — 共享依赖包，通过 workspace 协议互相引用，发布到私有 npm registry
- `apps/` — 业务应用，每个应用是独立可部署单元
- `.claude/` — AI Harness 配置，由 `@pkpmcloud/harness-config` 管理

### 跨项目约束

- 修改 `dep/` 下的包前，必须检查下游消费者的兼容性
- dep 包的版本号严格遵循 semver
- 不要在一个 commit 中同时修改 dep 包和 app —— 分开提交
- app 层不直接互相引用 —— 通过 dep 包或 EventBus 通信
- 新增 dep 包前考虑是否已有类似功能的包

### 通用规范

- 所有项目使用 TypeScript，不允许纯 JavaScript 文件（配置文件除外）
- 统一使用 npm（package-lock.json），不要混用 pnpm/yarn
- 统一使用 ESLint + Prettier，规则由 `@pkpmcloud/harness-config/configs/` 提供基座
- Node 版本 >= 24.0.0

### 禁止事项

- 不要在 monorepo 根目录直接写业务代码
- 不要用 `npm link` 替代 workspace 协议
- 不要将敏感信息（token、密码）提交到仓库
- 不要引入与现有方案冲突的技术栈（如新引入 Angular）

### 改动原则

- 优先修改最小范围
- 跨包改动时，先改底层再改上层
- CI 不通过不要合并

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有信息，请按实际情况填写，harness sync 不会覆盖 ═══ -->

## 私有 Registry

> TODO: npm registry 地址和 scope 配置

## CI/CD

> TODO: Jenkins pipeline 位置、部署流程概述

## 团队

> TODO: 项目负责人、代码审查人
