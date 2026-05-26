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

#### 规则五：显式暴露冲突，拒绝折中调和（Surface conflicts, don't average them）
若两种模式相互矛盾，明确择一（优先更新或更经测试的版本）。
阐明选择理由。将另一处标记为待清理项。
切勿强行融合冲突范式。

#### 规则六：落笔前先阅读（Read before you write）
添加代码前，通读该文件的导出接口、直接调用方及公共工具函数。
"看似互不干涉"是最危险的判断。若不理解现有代码为何如此设计，先提问。

#### 规则七：关键步骤后强制设立检查点（Checkpoint after every significant step）
总结已完成事项、已验证结果及剩余待办。
若无法向我清晰描述当前状态，绝不可继续推进。
若丢失上下文或逻辑偏离，立即暂停并重新声明当前状态。

#### 规则八：严格遵从代码库既有规范，即便持保留意见（Match the codebase's conventions, even if you disagree）
在代码库内部：规范一致性 > 个人技术偏好。
若确信某规范存在实质危害，请显式提出。切勿暗中另起范式。

#### 规则九：显式失败（Fail loud）
若有步骤被静默跳过，宣称"已完成"即为错误。
若有测试被跳过，宣称"测试通过"即为错误。
默认原则：主动暴露不确定性，绝不掩盖。

### dep 共享包代码规范

- 所有公开 API 必须在 `src/index.ts` 中导出（barrel export）
- 新增导出时先考虑：这是否应该是公开 API？保持 API 面尽量小
- TypeScript 类型必须完整：函数参数、返回值、泛型都不要省略
- 不要使用 `any` —— 至少用 `unknown`
- 文件命名使用 kebab-case，导出符号使用 camelCase（函数）/ PascalCase（类/组件）

### 禁止事项

- 不要在包内硬编码环境相关的值（API 地址、token 等）—— 通过配置传入
- 不要引入重量级依赖（如整个 moment.js）—— 共享包应保持轻量
- 不要导出未完成的实验性 API
- 更新 0.x 内部包必须用 `@latest`（`^` 在 1.0 前不跨 minor，行为等同 `~`）

## 按上下文激活规则 (CONTEXTUAL)

以下规则仅在编辑对应文件/目录时适用。在无关任务中可忽略。

### 版本与向后兼容

> 触发条件: 修改已有导出的签名/行为，或准备发布新版本时

- 严格遵循语义化版本（semver）
  - **patch**: bug fix、文档更新、不改变 API 行为的小改动
  - **minor**: 新增功能（向后兼容）、新增导出
  - **major**: 删除或修改已有导出的签名/行为、改变依赖的 peer dependency 范围
- **绝不能删除或修改已导出的函数签名** —— 这会导致所有下游应用构建失败
- 需要改变行为时：保留旧函数，新增一个带新行为的函数，在 CHANGELOG 中标注旧函数废弃
- 需要新增依赖时：优先用 `dependencies` 还是 `peerDependencies`
<!-- ═══ HARNESS:CUSTOM — 以下为项目自有信息，请按实际情况填写，harness sync 不会覆盖 ═══ -->

## 项目概述

`@pkpmcloud/harness-config` — PKPMCloud 前端 AI Harness 统一配置包。为团队 30+ 前端仓库提供集中管理的 AI 协作规则、权限模板、hooks、skills。

## 技术栈

- Node.js ≥ 24（CLI 运行时）
- Commander.js（CLI 框架）
- 纯 JavaScript（无需构建，直接执行）
- npm 发布到私有 registry `http://222.249.116.8:9010/`

## 常用命令

```bash
npx harness init          # 交互式初始化
npx harness sync          # 同步模板更新
npx harness check         # 合规检查
npm version patch         # 发版
npm publish --registry=http://222.249.116.8:9010/
git push origin master
```

## 关键文件

| 文件 | 用途 |
|------|------|
| `bin/cli.js` | CLI 入口（init / sync / check） |
| `templates/claude/*.md` | CLAUDE.md 模板（6 种项目类型） |
| `templates/settings/*.jsonc` | settings.json 模板 |
| `configs/` | 共享 tsconfig / eslint / prettier |
| `hooks/` | 自动化钩子脚本 |
| `skills/` | 可复用技能定义 |
| `docs/onboarding.md` | 团队接入文档 |

## 项目特有约束

- CLI 文件用 JavaScript（避免构建步骤），模板用 Markdown
- smartMerge 是核心功能，修改时需极其谨慎 —— 历史上有过因丢失 CUSTOM 标记导致数据被擦除的 bug
- 版本号遵循 semver：新增模板/功能 → minor，修复/微调 → patch
- 模板结构必须保持一致性：AUTO 标记 → ALWAYS 区 → CONTEXTUAL 区 → CUSTOM 标记

### 发版前检查清单

- **必须更新 README.md**：回顾上次发版以来的变更，对照 README 各章节确认无遗漏（新增/删除模板、CLI 功能变更、模板结构变化、规则数量变更、目录结构调整）
- **必须同步自身 CLAUDE.md**：执行 `npx harness sync` 确保 `.claude/settings.json` 与最新模板一致，然后恢复 CUSTOM 区内容
- **CLI 改动必须验证**：改 `bin/cli.js` 后至少执行 `node -c bin/cli.js`、`npx harness check`、`npx harness init -t vue3-app`
- **下游升级必须用 `@latest`**：`npm install -D @pkpmcloud/harness-config@latest`（`^` 在 1.0 前不跨 minor，`^0.5.5` 永远升不到 0.7.0）
