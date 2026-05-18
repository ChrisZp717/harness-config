<!-- ═══ HARNESS:AUTO — 由 @pkpmcloud/harness-config 管理，harness sync 会覆盖 ═══ -->

## AI 协作规则

### 通用规范

- 使用 TypeScript，不允许纯 JavaScript 文件（配置文件除外）
- 使用 ESLint + Prettier，不要关闭关键规则
- 文件名 kebab-case，导出符号 camelCase（函数）/ PascalCase（类/组件）
- 不要使用 `any` 类型 —— 至少用 `unknown`

### 禁止事项

- 不要提交 `console.log` / `debugger` 到仓库
- 不要提交注释掉的代码 —— 直接删除
- 不要硬编码敏感信息（API 地址、密钥等）
- 不要引入与现有技术栈冲突的依赖

### 改动原则

- 优先修改最小范围，不顺手重构无关代码
- 新增依赖前检查是否已有类似功能的包
- 不删除已有功能，除非明确要求
- CI 不通过不要合并

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有信息，请按实际情况填写，harness sync 不会覆盖 ═══ -->

## 项目概述

> TODO: 简要描述本项目是什么

## 技术栈

> TODO: 框架、构建工具、状态管理等

## 常用命令

```bash
# TODO: npm run dev / npm run build / ...
```

## 项目特有约束

> TODO: 端口、路由前缀、特殊规则等
