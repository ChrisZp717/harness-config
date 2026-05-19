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

### 本项目特有规则

#### 发版前必须更新 README.md

每次 `npm version` 之前，检查 README.md 是否需要同步更新。需关注的变化：

- 新增/删除模板（如新增 `react-app` 类型）
- CLI 功能变更（新增命令、参数、自动检测能力）
- 模板结构变化（如 AUTO/CUSTOM 分层、ALWAYS/CONTEXTUAL 两层规则）
- 规则数量变更（如 12→9 条通用规则）
- 目录结构调整

**检查方法**：回顾自上一版本以来的 commit log，对照 README.md 各章节，确认没有遗漏。

#### 发版前必须同步自身 CLAUDE.md

本项目自身也使用 harness 体系。发版前执行自身 init 确保 `.claude/settings.json` 是最新模板，然后恢复 CUSTOM 区内容。

#### CLI 改动必须验证

改 `bin/cli.js` 后，至少验证：

```bash
node -c bin/cli.js           # 语法检查
npx harness check             # 自身合规检查
npx harness init -t vue3-app  # 确保各类型正常生成
```

### 代码规范

- CLI 文件使用纯 JavaScript（与 Node 24 兼容，无需构建步骤）；模板文件使用 Markdown
- 不要硬编码路径 —— 使用 `path.join(__dirname, '..')` 相对引用
- smartMerge 逻辑修改时，必须测试二次 sync 不会丢失 CUSTOM 数据

### 禁止事项

- 不要修改模板中 `HARNESS:AUTO` 和 `HARNESS:CUSTOM` 标记的格式 —— 下游项目依赖这些标记做安全同步
- 不要在下游项目中直接改 AUTO 区内容 —— 应修改模板后走 sync
- 不要硬编码 registry 地址到模板中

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
