# 接入指南

5 分钟将项目接入 AI Harness 统一配置。

## 前置条件

- Node >= 18.0.0
- 能访问私有 npm registry `http://222.249.116.8:9010/`

## 1. 安装

```bash
cd <你的项目目录>
npm install -D @pkpmcloud/harness-config --registry=http://222.249.116.8:9010/
```

## 2. 初始化

```bash
# 交互式（推荐，自动检测项目类型）
npx harness init

# 全量输出（CI / 脚本）
npx harness init -a

# 指定项目类型
npx harness init -t vue3-app -a
```

**项目类型说明：**

| 类型 | 何时使用 |
|------|---------|
| `vue2-app` | Vue 2 + qiankun 微应用 |
| `vue3-app` | Vue 3 应用 |
| `dep` | dep/ 共享依赖包 |
| `root` | monorepo 根目录 |
| `standalone` | 不属于以上类型的独立仓库 |

## 3. 生成的文件

```
你的项目/
├── CLAUDE.md                  # AI 上下文（通用部分 + CUSTOM 定制区）
├── .claude/
│   ├── settings.json           # 权限配置
│   ├── hooks/                  # 自动化钩子（可选）
│   │   ├── pre-commit-check.sh
│   │   ├── validate-component.sh
│   │   └── dep-change-test.sh
│   └── skills/                 # 可复用技能（可选）
│       ├── create-component.md
│       ├── review-changes.md
│       └── publish-dep.md
├── tsconfig.base.json          # 共享 TS 配置
├── .eslintrc.base.js           # 共享 ESLint 配置
└── .prettierrc.base.json       # 共享 Prettier 配置
```

## 4. 定制项目信息

编辑 `CLAUDE.md` 和 `.claude/settings.json`，在 `HARNESS:CUSTOM` 标记之后添加项目特有内容。

```markdown
<!-- ═══ HARNESS:CUSTOM — harness sync 不会覆盖 ═══ -->

## 本项目特有

- 路由前缀: /my-app
- devServer 端口: 8082
- 负责人: @zhangsan
```

**标记之上（HARNESS:AUTO 区域）不要手动编辑**，因为 `harness sync` 会覆盖它。把项目特有信息写在 CUSTOM 区域。

## 5. 日常使用

```bash
# 升级 harness-config 包后，同步模板更新
npm update @pkpmcloud/harness-config
npx harness sync

# CI 中检查配置是否合规
npx harness check
```

## 6. CI 集成

在构建脚本中加入 check 步骤：

```json
{
  "scripts": {
    "harness:check": "npx harness check"
  }
}
```

```groovy
// Jenkinsfile
stage('Harness Check') {
    steps {
        sh 'npx harness check'
    }
}
```

`harness check` 退出码 0 表示合规，1 表示存在问题。

## 7. 接入后 checklist

- [ ] CLAUDE.md 的 CUSTOM 区域已补充项目特有信息
- [ ] `.claude/settings.json` 的 CUSTOM 区域已按需调整权限
- [ ] 将生成的文件提交到 git
- [ ] CI pipeline 中加入了 `npx harness check`

## 常见问题

**Q: `harness sync` 会覆盖我的修改吗？**

只有 HARNESS:AUTO 区域会被覆盖，HARNESS:CUSTOM 区域完全保留。如果你在整个文件都没看到这两个标记，说明是旧版生成的文件，需重新 `harness init -f`。

**Q: 不需要 hooks 或 skills 怎么办？**

初始化时不加 `-a` 参数，交互式选择只生成 CLAUDE.md 和 settings.json。已生成的可以随意删除。

**Q: 如何回退到旧版本？**

```bash
npm install -D @pkpmcloud/harness-config@0.1.0
npx harness sync
```
