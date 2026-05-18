---
name: create-component
description: 按项目模板创建 Vue 组件（Vue 2 / Vue 3）
---

## 步骤

1. 确认组件所在的项目（Vue 2 / Vue 3）和目标目录
2. 确定组件名称（PascalCase，如 `UserCard`）
3. 创建以下文件：
   - `<ComponentName>.vue` — 组件主文件
   - `index.ts` — barrel export
4. 注册到父组件的导出链中
5. 按需添加单元测试骨架

## 组件模板

### Vue 3（推荐 `<script setup>`）

```vue
<template>
  <div class="{{kebab-name}}">

  </div>
</template>

<script setup lang="ts">
interface Props {
}

const props = withDefaults(defineProps<Props>(), {
});

interface Emits {
}

const emit = defineEmits<Emits>();
</script>

<style scoped lang="scss">
.{{kebab-name}} {

}
</style>
```

### Vue 2（class-component）

```vue
<template>
  <div class="{{kebab-name}}">

  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue } from 'vue-property-decorator';

@Component
export default class {{pascal-name}} extends Vue {
}
</script>

<style scoped lang="scss">
.{{kebab-name}} {

}
</style>
```

## 注意事项

- 组件目录名使用 kebab-case，组件文件名使用 PascalCase
- Vue 3 项目优先使用 `<script setup>` 语法
- 样式使用 scoped SCSS
