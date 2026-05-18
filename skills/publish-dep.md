---
name: publish-dep
description: 发布 dep 共享包到私有 npm registry
---

## 步骤

1. 确认当前在 `dep/<package-name>/` 目录下
2. 检查工作区干净（`git status`）
3. 运行 `npm run build` 确认构建通过
4. 根据变更类型升级版本：
   - `npm version patch` — bug fix / 小改动
   - `npm version minor` — 新增功能（向后兼容）
   - `npm version major` — breaking change
5. 发布：`npm publish --registry=http://222.249.116.8:9010/`
6. 提交版本号变更：`git commit -m "chore(<package-name>): release vX.Y.Z"`

## 发布后检查

- 确认下游应用是否需要更新依赖版本
- 如为 breaking change，通知下游应用负责人
