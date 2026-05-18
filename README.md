# @pkpmcloud/harness-config

PKPMCloud 前端项目 **AI Harness 统一配置工具**。

## 为什么需要这个包？

团队有 30+ 个前端仓库（Vue 2 微应用、Vue 3 应用、共享依赖包），每个仓库都需要配置 CLAUDE.md、.claude/settings.json、hooks、skills 等 AI 辅助工程的规则文件。如果每个仓库独立维护：

- **重复劳动** — 同样的权限规则、代码规范、组件模板在每个仓库手动复制
- **规则漂移** — 各仓库的配置逐渐分化，AI 行为不一致
- **升级困难** — 一条通用规则变更，需要到 30 个仓库逐一修改
- **新人接入慢** — 新项目从零配置 AI Harness，不知道有哪些规则

本包将这些通用规则**集中管理，作为 npm 包发布，各项目按需接入**。

## 核心能力

| 能力               | 说明                                                                |
| ---------------- | ----------------------------------------------------------------- |
| **统一权限模型**       | 所有项目的 deny/allow/ask 规则基座一致，危险操作（rm -rf、force push、修改 .env）硬禁止    |
| **分层 CLAUDE.md** | 按项目类型（dep/Vue2-app/Vue3-app/standalone）提供模板，AI 一进项目就知道技术栈、约束、关键文件 |
| **可复用的 Skills**  | 创建组件、代码审查、发布包等高频操作封装为 skill，全团队复用                                 |
| **自动化 Hooks**    | 提交前检查、组件命名校验等脚本统一管理                                               |
| **可升级的定制区**      | 通过 `HARNESS:AUTO` / `HARNESS:CUSTOM` 标记，通用规则升级时只覆盖公共部分，项目特有内容不受影响 |

## 工作流

```
┌──────────────────────────────┐
│ @pkpmcloud/harness-config    │  ← 团队统一维护，独立版本号
│ (npm 包，发布到私有 registry) │
└─────────────┬────────────────┘
              │ npm install -D
    ┌─────────┼─────────┐
    ▼         ▼         ▼
  仓库 A    仓库 B    仓库 C         ← 各项目 npm install 接入
  (dep)    (vue2)    (vue3)         ← npx harness init 生成配置
                                     ← npx harness sync 同步升级
```

## 安装

```bash
npm install -D @pkpmcloud/harness-config --registry=http://222.249.116.8:9010/
```

## 命令

### `npx harness init`

初始化项目的 AI Harness 配置。交互式选择项目类型，自动生成：

- `CLAUDE.md` — AI 上下文文件
- `.claude/settings.json` — 权限配置
- `.claude/hooks/` — 自动化 hooks（可选）
- `.claude/skills/` — 可复用 skills（可选）

```bash
# 交互式（推荐）
npx harness init

# 指定类型 + 全量输出（CI / 脚本使用）
npx harness init -t vue2-app -a

# 强制覆盖
npx harness init -t dep -f
```

### `npx harness sync`

升级 `@pkpmcloud/harness-config` 后，同步模板更新。只覆盖 `HARNESS:AUTO` 区域，保留 `HARNESS:CUSTOM` 中的项目自有内容。

```bash
npx harness sync
```

### `npx harness check`

CI 中使用，检查 AI Harness 配置是否合规。

```bash
npx harness check
# 退出码 0 = 合规, 1 = 存在问题
```

## 项目类型

| 类型           | 适用场景                |
| ------------ | ------------------- |
| `dep`        | dep/ 共享依赖包          |
| `vue2-app`   | Vue 2 + qiankun 微应用 |
| `vue3-app`   | Vue 3 应用            |
| `root`       | monorepo 根目录        |
| `standalone` | 独立仓库                |

## 定制区域

生成的文件使用标记分隔：

```markdown
<!-- ═══ HARNESS:AUTO — harness sync 会覆盖 ═══ -->
... 通用模板内容 ...

<!-- ═══ HARNESS:CUSTOM — harness sync 不会覆盖 ═══ -->
... 项目自有内容（手动编辑） ...
```

## 升级

```bash
npm update @pkpmcloud/harness-config
npx harness sync
```

## 目录结构

```
harness-config/
├── bin/cli.js          # CLI 入口
├── templates/
│   ├── claude/         # CLAUDE.md 模板（按项目类型）
│   └── settings/       # settings.json 模板
├── configs/            # 共享 tsconfig/eslint/prettier
├── hooks/              # 自动化钩子脚本
├── skills/             # 可复用技能定义
└── mcp/                # MCP 配置
```

