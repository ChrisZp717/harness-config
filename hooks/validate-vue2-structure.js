#!/usr/bin/env node
// 校验 Vue 2 组件结构是否符合 create-component skill 中定义的模板
// 用法: node validate-vue2-structure.js <file.vue>

const fs = require('fs');
const path = require('path');

const file = process.argv[2];
if (!file) process.exit(0);

const ext = path.extname(file);
if (ext !== '.vue') process.exit(0);

const content = fs.readFileSync(file, 'utf-8');

// 提取 <script> 块内容（不支持多个 script 块）
const scriptMatch = content.match(/<script\b[^>]*>([\s\S]*?)<\/script>/);
if (!scriptMatch) process.exit(0);

const script = scriptMatch[1];

// 提取 export default class 的类体
const classMatch = script.match(/export\s+default\s+class\s+\w+(?:\s+extends\s+\w+)?\s*\{([\s\S]*)\}/);
if (!classMatch) {
  // 不是 class-component 风格，跳过
  process.exit(0);
}

const body = classMatch[1];

// 解析类成员：识别每个成员的类别和行号
// 按在源码中的出现顺序扫描
const lines = body.split('\n');

// 定义成员类别及其标识模式
const CATEGORIES = [
  { name: '@Prop',        pattern: /@Prop\b/ },
  { name: 'data',         pattern: /^\s*public\s+(?!get\s)\w+\s*[:=]/ },
  { name: 'getter',       pattern: /^\s*public\s+get\s/ },
  { name: '@Action',      pattern: /@Action\b/ },
  { name: '@Getter',      pattern: /@Getter\b/ },
  { name: '@Mutation',    pattern: /@Mutation\b/ },
  { name: '@State',       pattern: /@State\b/ },
  { name: 'method',       pattern: /^\s*public\s+(?!get\s)\w+\s*\(/ },
  { name: 'lifecycle',    pattern: /^\s*public\s+(created|mounted|beforeMount|updated|beforeDestroy|destroyed|beforeCreate)\s*\(/ },
  { name: '@Watch',       pattern: /@Watch\b/ },
  { name: '@Emit',        pattern: /@Emit\b/ },
];

// 期望的顺序（模板定义）
const EXPECTED_ORDER = [
  '@Prop',
  'data',
  'getter',
  '@Action',
  '@Getter',
  '@Mutation',
  '@State',
  'method',
  'lifecycle',
  '@Watch',
  '@Emit',
];

// 扫描类体，找出每个类别的首次出现行和所有出现
const foundCategories = [];
let prevCategory = null;
let prevLineNum = 0;
let skipNext = false; // @Watch/@Emit 装饰器与其方法分行时，跳过下一行

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const trimmed = line.trim();

  // 跳过空行和纯注释行
  if (trimmed === '' || trimmed.startsWith('//') || trimmed.startsWith('/*')) {
    continue;
  }

  // 跳过属于上一行装饰器的 method 行（@Watch / @Emit 分行写法）
  if (skipNext) {
    // 确认当前行没有新的装饰器（不含 @Watch/@Emit 等）
    if (!/@(Watch|Emit|Prop|Action|Getter|Mutation|State)\b/.test(line)) {
      skipNext = false;
      continue;
    }
    skipNext = false;
  }

  for (const cat of CATEGORIES) {
    if (cat.pattern.test(line)) {
      if (prevCategory === null || prevCategory !== cat.name) {
        foundCategories.push({ name: cat.name, line: i + 1 });
      }
      prevCategory = cat.name;
      prevLineNum = i + 1;
      // @Watch 和 @Emit 的装饰器与方法分行，跳过下一行的 method 归类
      if (cat.name === '@Watch' || cat.name === '@Emit') {
        skipNext = true;
      }
      break;
    }
  }
}

// 校验顺序
const errors = [];
const seenOrder = foundCategories.map(c => c.name);

// 检查顺序：每个类别在 EXPECTED_ORDER 中的索引应该 >= 前一个
let lastIdx = -1;
for (const item of foundCategories) {
  const idx = EXPECTED_ORDER.indexOf(item.name);
  if (idx === -1) continue; // 未知类别跳过
  if (idx < lastIdx) {
    const prev = EXPECTED_ORDER[lastIdx];
    errors.push(
      `第 ${item.line} 行: "${describeCategory(item.name)}" 位置错误，应排在 "${describeCategory(prev)}" 之后`
    );
  }
  lastIdx = Math.max(lastIdx, idx);
}

// 检查 import 顺序
const importLines = [];
const scriptLines = script.split('\n');
for (let i = 0; i < scriptLines.length; i++) {
  const line = scriptLines[i];
  if (/^import\s/.test(line)) {
    importLines.push({ line: i + 1, content: line });
  }
}

// vue-property-decorator 应在 vuex-class 之前
let vpdLine = -1;
let vxcLine = -1;
for (const imp of importLines) {
  if (imp.content.includes('vue-property-decorator')) vpdLine = imp.line;
  if (imp.content.includes('vuex-class')) vxcLine = imp.line;
}
if (vpdLine > -1 && vxcLine > -1 && vpdLine > vxcLine) {
  errors.push(`import 顺序错误: vue-property-decorator 应在 vuex-class 之前`);
}

if (errors.length > 0) {
  console.error(`\n[harness] Vue 2 组件结构校验失败: ${file}`);
  console.error('参考模板: .claude/skills/create-component.md (Vue 2 部分)\n');
  errors.forEach(e => console.error(`  ✗ ${e}`));
  console.error('\n期望的结构顺序:');
  console.error('  @Prop → public data → getter → @Action → @Getter → @Mutation → @State → methods → lifecycle → @Watch → @Emit');
  console.error('  不同板块之间用空行分隔\n');
  process.exit(1);
}

function describeCategory(name) {
  const map = {
    '@Prop':     '@Prop 装饰器',
    'data':      'public 数据属性',
    'getter':    'getter 函数',
    '@Action':   '@Action 装饰器',
    '@Getter':   '@Getter 装饰器',
    '@Mutation': '@Mutation 装饰器',
    '@State':    '@State 装饰器',
    'method':    'public 方法',
    'lifecycle': '生命周期钩子',
    '@Watch':    '@Watch 装饰器',
    '@Emit':     '@Emit 装饰器',
  };
  return map[name] || name;
}
