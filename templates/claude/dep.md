<!-- ═══ HARNESS:AUTO — 由 @pkpmcloud/harness-config 管理，harness sync 会覆盖 ═══ -->

## AI 协作规则

### 代码规范

- 所有公开 API 必须在 `src/index.ts` 中导出（barrel export）
- 新增导出时先考虑：这是否应该是公开 API？保持 API 面尽量小
- TypeScript 类型必须完整：函数参数、返回值、泛型都不要省略
- 不要使用 `any` —— 至少用 `unknown`
- 文件命名使用 kebab-case，导出符号使用 camelCase（函数）/ PascalCase（类/组件）

### 版本规范

- 严格遵循语义化版本（semver）
- **patch**: bug fix、文档更新、不改变 API 行为的小改动
- **minor**: 新增功能（向后兼容）、新增导出
- **major**: 删除或修改已有导出的签名/行为、改变依赖的 peer dependency 范围
- 如果拿不准，选更保守的版本号

### 向后兼容

- **绝不能删除或修改已导出的函数签名** —— 这会导致所有下游应用构建失败
- 需要改变行为时：保留旧函数，新增一个带新行为的函数，在 CHANGELOG 中标注旧函数废弃
- 需要新增依赖时：优先用 `dependencies` 还是 `peerDependencies`

### 禁止事项

- 不要在包内硬编码环境相关的值（API 地址、token 等）—— 通过配置传入
- 不要引入重量级依赖（如整个 moment.js）—— 共享包应保持轻量
- 不要导出未完成的实验性 API

### 改动原则

- 优先修改最小范围
- 修改 `package.json` 版本号前确认变更类型
- 发布前必须构建通过
- 不删除已有导出

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有信息，请按实际情况填写，harness sync 不会覆盖 ═══ -->

## 项目概述

> TODO: 简要描述本包提供什么能力、被哪些应用使用

## 构建 & 发布

```bash
# TODO: 填写实际可用的命令
npm run build        # 构建（输出到 dist/）
npm run test         # 运行测试
```

## 依赖的其他内部包

> TODO: 本包依赖的内部包（@pkpmcloud/*, @pkpm/*, @aecworks/*）

## 被以下应用依赖

> TODO: 列出下游消费者，如：
> - micro-main-app-bim
> - micro-app-jg-design
