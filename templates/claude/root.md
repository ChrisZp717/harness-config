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

### monorepo 环境约束

- Node 版本 >= 24.0.0
- 统一使用 npm（package-lock.json），不要混用 pnpm/yarn
- ESLint + Prettier 规则由 `@pkpmcloud/harness-config/configs/` 提供基座

### 仓库导航

- `dep/` — 共享依赖包，通过 workspace 协议互相引用，发布到私有 npm registry
- `apps/` — 业务应用，每个应用是独立可部署单元
- `.claude/` — AI Harness 配置，由 `@pkpmcloud/harness-config` 管理

### 禁止事项

- 不要在 monorepo 根目录直接写业务代码
- 不要用 `npm link` 替代 workspace 协议
- 不要将敏感信息（token、密码）提交到仓库
- 不要引入与现有方案冲突的技术栈

## 按上下文激活规则 (CONTEXTUAL)

以下规则仅在编辑对应文件/目录时适用。在无关任务中可忽略。

### 跨项目修改

> 触发条件: 同时修改 `dep/` 和 `apps/` 中的文件，或修改 `dep/` 包时

- 修改 `dep/` 下的包前，必须检查下游消费者的兼容性
- dep 包的版本号严格遵循 semver
- 不要在一个 commit 中同时修改 dep 包和 app —— 分开提交
- app 层不直接互相引用 —— 通过 dep 包或 EventBus 通信
- 新增 dep 包前考虑是否已有类似功能的包

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有信息，请按实际情况填写，harness sync 不会覆盖 ═══ -->

## 私有 Registry

> TODO: npm registry 地址和 scope 配置

## CI/CD

> TODO: Jenkins pipeline 位置、部署流程概述

## 团队

> TODO: 项目负责人、代码审查人
