<!-- ═══ HARNESS:AUTO — 由 @pkpmcloud/harness-config 管理，harness sync 会覆盖 ═══ -->

## 项目角色

**共享依赖包**，发布到私有 npm registry，被微应用消费。

## 构建 & 命令

```bash
npm install          # 安装依赖
npm run build        # 构建（输出到 dist/）
npm run test         # 运行测试（如有）
```

## 约束

- **修改影响面大** — 本包被多个微应用依赖，改动前确认下游兼容性
- **发布前构建** — `npm run build` 后再 `npm publish`
- **版本号语义化** — 遵循 semver，breaking change 升级 major

## 发布流程

```bash
npm run build
npm version patch   # 或 minor / major
npm publish --registry=http://222.249.116.8:9010/
```

<!-- ═══ HARNESS:CUSTOM — 以下为项目自有内容，harness sync 不会覆盖 ═══ -->
