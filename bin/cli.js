#!/usr/bin/env node

const { program } = require('commander');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const PKG_NAME = '@pkpmcloud/harness-config';
const PACKAGE_ROOT = path.resolve(__dirname, '..');

// ─── template path helpers ────────────────────────────────────────────

function templatePath(...segments) {
  return path.join(PACKAGE_ROOT, 'templates', ...segments);
}

function configsPath(filename) {
  return path.join(PACKAGE_ROOT, 'configs', filename);
}

function hooksPath(filename) {
  return path.join(PACKAGE_ROOT, 'hooks', filename);
}

function skillsPath(filename) {
  return path.join(PACKAGE_ROOT, 'skills', filename);
}

// ─── helper: safe read JSON ───────────────────────────────────────────

function safeReadJSON(filepath) {
  try {
    return JSON.parse(fs.readFileSync(filepath, 'utf-8'));
  } catch {
    return null;
  }
}

// ─── helper: safe write ───────────────────────────────────────────────

function safeWrite(filepath, content) {
  try {
    ensureDir(path.dirname(filepath));
    fs.writeFileSync(filepath, content, 'utf-8');
    return true;
  } catch (e) {
    console.error(`  错误: 无法写入 ${filepath}: ${e.message}`);
    return false;
  }
}

// ─── helper: prompt ───────────────────────────────────────────────────

function ask(rl, question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

// ─── helpers: tech-stack detection ────────────────────────────────────

function detectVueVersion(deps) {
  const vueVer = deps['vue'] ? deps['vue'].replace(/^[\^~>=<]/, '') : '';
  if (vueVer.startsWith('3.')) return 3;
  if (vueVer.startsWith('2.')) return 2;
  if (vueVer.startsWith('3')) return 3;
  if (vueVer.startsWith('2')) return 2;
  // fallback: check for Vue 3–only packages
  if (deps['@vitejs/plugin-vue'] || deps['pinia']) return 3;
  // fallback: check for Vue 2–only packages
  if (deps['vue-class-component'] || deps['vue-property-decorator']) return 2;
  // fallback: scan .vue files for <script setup> (Vue 3) or class component (Vue 2)
  try {
    const vueFiles = findFilesSync(path.join(process.cwd(), 'src'), /\.vue$/);
    for (const f of vueFiles.slice(0, 5)) {
      const content = fs.readFileSync(f, 'utf-8');
      if (/<script\s+setup/.test(content)) return 3;
      if (/@Component/.test(content)) return 2;
    }
  } catch { /* can't scan */ }
  return null;
}

function detectBuilder(cwd, deps) {
  const hasViteConfig = fs.existsSync(path.join(cwd, 'vite.config.ts')) ||
    fs.existsSync(path.join(cwd, 'vite.config.js'));
  const hasVueConfig = fs.existsSync(path.join(cwd, 'vue.config.js'));
  const hasViteDep = deps['vite'] || deps['@vitejs/plugin-vue'];
  const hasVueCliDep = deps['@vue/cli-service'];

  if (hasViteConfig || hasViteDep) return 'vite';
  if (hasVueConfig || hasVueCliDep) return 'vue-cli';
  return null;
}

function detectMicroFE(cwd, deps) {
  if (deps['qiankun']) return 'qiankun';
  // check main.ts / main.js for qiankun lifecycle exports
  for (const entry of ['src/main.ts', 'src/main.js', 'src/index.ts', 'src/index.js']) {
    const p = path.join(cwd, entry);
    if (fs.existsSync(p)) {
      try {
        const content = fs.readFileSync(p, 'utf-8');
        if (/registerMicroApps|start\s*\(|export\s+(async\s+)?function\s+(bootstrap|mount|unmount)/.test(content)) {
          return 'qiankun';
        }
      } catch { /* can't read */ }
    }
  }
  // check for qiankun directory
  if (fs.existsSync(path.join(cwd, 'src', 'qiankun'))) return 'qiankun';
  return null;
}

function findFilesSync(dir, pattern, maxDepth = 2) {
  const results = [];
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isFile() && pattern.test(e.name)) results.push(full);
      if (e.isDirectory() && maxDepth > 0 && !e.name.startsWith('.') && e.name !== 'node_modules') {
        results.push(...findFilesSync(full, pattern, maxDepth - 1));
      }
    }
  } catch { /* permission error */ }
  return results;
}

function detectProjectType(cwd) {
  const pkg = safeReadJSON(path.join(cwd, 'package.json'));
  if (!pkg) return null;

  const name = pkg.name || '';
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };

  // dep/ packages: scoped packages named @pkpmcloud/* or @pkpm/* or @aecworks/*
  if (name.startsWith('@pkpmcloud/') || name.startsWith('@pkpm/') || name.startsWith('@aecworks/')) {
    return 'dep';
  }

  // monorepo root: has workspaces, or has dep/ and apps/ subdirectories with packages
  if (pkg.workspaces || (Array.isArray(pkg.workspaces) && pkg.workspaces.length > 0)) {
    return 'root';
  }
  try {
    const hasDepPkgs = fs.existsSync(path.join(cwd, 'dep')) &&
      fs.readdirSync(path.join(cwd, 'dep')).some(d =>
        fs.existsSync(path.join(cwd, 'dep', d, 'package.json')));
    const hasAppsPkgs = (fs.existsSync(path.join(cwd, 'apps')) || fs.existsSync(path.join(cwd, 'app'))) &&
      fs.readdirSync(path.join(cwd, fs.existsSync(path.join(cwd, 'apps')) ? 'apps' : 'app')).some(d =>
        fs.existsSync(path.join(cwd, fs.existsSync(path.join(cwd, 'apps')) ? 'apps' : 'app', d, 'package.json')));
    if ((hasDepPkgs || hasAppsPkgs) && !deps['vue']) {
      return 'root';
    }
  } catch {
    // permissions error reading subdirectories — not root
  }

  // Vue version detection (takes priority over builder detection)
  const vueVersion = detectVueVersion(deps);
  if (vueVersion === 3) return 'vue3-app';
  if (vueVersion === 2) return 'vue2-app';

  // heuristic: check for vite.config (likely Vue 3 if vue dep exists)
  if (fs.existsSync(path.join(cwd, 'vite.config.ts')) || fs.existsSync(path.join(cwd, 'vite.config.js'))) {
    if (deps['vue']) return 'vue3-app';
  }

  // Check for vue.config.js (Vue CLI — could be 2 or 3, but version detection above handles that)
  if (fs.existsSync(path.join(cwd, 'vue.config.js'))) {
    if (deps['@vue/cli-service']) return 'vue3-app'; // default to vue3-app for Vue CLI (version already checked)
  }

  // React detection
  if (deps['react'] && deps['react-dom']) return 'react-app';

  return 'standalone';
}

function detectTechStack(cwd) {
  const pkg = safeReadJSON(path.join(cwd, 'package.json'));
  if (!pkg) return null;

  const deps = { ...pkg.dependencies, ...pkg.devDependencies };

  const reactVersion = deps['react'] ? deps['react'].replace(/^[\^~>=<]/, '') : '';
  const reactRouter = deps['react-router-dom'];

  return {
    type: detectProjectType(cwd),
    framework: deps['react'] ? 'react' : (deps['vue'] ? 'vue' : null),
    vueVersion: detectVueVersion(deps),
    reactVersion: reactVersion.startsWith('1') ? reactVersion : null,
    builder: detectBuilder(cwd, deps),
    microFE: detectMicroFE(cwd, deps),
    hasTypeScript: !!(deps['typescript'] || fs.existsSync(path.join(cwd, 'tsconfig.json'))),
    hasRouter: !!(deps['vue-router'] || deps['react-router-dom']),
    routerType: deps['vue-router'] ? 'vue-router' : (deps['react-router-dom'] ? 'react-router' : null),
    hasStore: !!(deps['vuex'] || deps['pinia'] || deps['zustand'] || deps['@reduxjs/toolkit'] || deps['jotai']),
    storeType: deps['pinia'] ? 'pinia' : (deps['vuex'] ? 'vuex' : (deps['zustand'] ? 'zustand' : (deps['@reduxjs/toolkit'] ? 'redux-toolkit' : (deps['jotai'] ? 'jotai' : null)))),
    hasESLint: !!(deps['eslint'] || fs.existsSync(path.join(cwd, '.eslintrc.js')) || fs.existsSync(path.join(cwd, 'eslint.config.js'))),
    hasElementUI: !!(deps['element-ui']),
    hasElementPlus: !!(deps['element-plus']),
    hasAntd: !!(deps['antd'] || deps['@ant-design/icons']),
    hasMUI: !!(deps['@mui/material']),
    uiLib: deps['element-plus'] ? 'element-plus' : (deps['element-ui'] ? 'element-ui' : (deps['tdesign-vue-next'] ? 'tdesign' : (deps['tdesign-react'] ? 'tdesign' : (deps['antd'] ? 'antd' : (deps['@mui/material'] ? 'mui' : null))))),
  };
}

// ─── helper: file I/O ─────────────────────────────────────────────────

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyFile(src, dest) {
  try {
    ensureDir(path.dirname(dest));
    fs.copyFileSync(src, dest);
    return true;
  } catch (e) {
    console.error(`  错误: 无法复制到 ${dest}: ${e.message}`);
    return false;
  }
}

function readTemplate(name) {
  const tp = templatePath('claude', `${name}.md`);
  try {
    if (fs.existsSync(tp)) return fs.readFileSync(tp, 'utf-8');
  } catch {
    // read error
  }
  return null;
}

function readSettingsTemplate(name) {
  const tp = templatePath('settings', `${name}.jsonc`);
  try {
    if (fs.existsSync(tp)) return fs.readFileSync(tp, 'utf-8');
  } catch {
    // read error
  }
  return null;
}

// ─── sync helpers: split by markers ───────────────────────────────────

const AUTO_START = /(?:<!--|\/\/|#)\s*═+ HARNESS:AUTO/;
const CUSTOM_START = /(?:<!--|\/\/|#)\s*═+ HARNESS:CUSTOM/;

function splitByMarkers(content) {
  const lines = content.split('\n');
  let section = 'before';
  let customContent = '';
  let autoExists = false;
  let customExists = false;

  for (const line of lines) {
    if (AUTO_START.test(line)) {
      section = 'auto';
      autoExists = true;
      continue;
    }
    if (section === 'auto' && CUSTOM_START.test(line)) {
      section = 'custom';
      customExists = true;
      continue;
    }
    if (section === 'custom') {
      customContent += line + '\n';
    }
  }

  return { autoExists, customExists, custom: customContent };
}

function smartMerge(templateContent, existingContent) {
  if (!existingContent || existingContent.trim() === '') {
    return templateContent;
  }

  const existing = splitByMarkers(existingContent);

  if (!existing.autoExists) {
    // File exists but has no HARNESS markers — don't overwrite
    return null;
  }

  // Find the CUSTOM marker line in the template (to preserve it in output)
  const templateLines = templateContent.split('\n');
  const customMarkerLine = templateLines.find(l => CUSTOM_START.test(l)) || '';

  // Extract the new AUTO section from the template (everything before the CUSTOM marker line)
  let newAuto;
  const markerIdx = customMarkerLine
    ? templateContent.indexOf(customMarkerLine)
    : -1;
  if (markerIdx > -1) {
    newAuto = templateContent.substring(0, markerIdx).trimEnd();
  } else {
    newAuto = templateContent;
  }

  // Preserve existing CUSTOM section, or use template's CUSTOM if none
  const customBlock = existing.customExists
    ? existing.custom.trimEnd()
    : (splitByMarkers(templateContent).custom || '').trimEnd();

  if (customBlock) {
    return newAuto + '\n' + customMarkerLine + '\n' + customBlock + '\n';
  }
  return newAuto + '\n' + customMarkerLine + '\n';
}

// ─── helpers: settings template selection ─────────────────────────────

function getSettingsTemplateType(projectType) {
  if (projectType === 'root') return 'root';
  if (projectType === 'dep') return 'dep';
  return 'app';
}

// ─── command: init ────────────────────────────────────────────────────

async function cmdInit(options) {
  const cwd = process.cwd();
  const stack = detectTechStack(cwd);
  const detected = options.type || (stack ? stack.type : null);

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  const harnessPkg = safeReadJSON(path.join(PACKAGE_ROOT, 'package.json'));
  console.log(`\n  ${PKG_NAME} v${harnessPkg ? harnessPkg.version : '?'}`);
  console.log('  ─────────────────────────────────────────────\n');

  // Step 1: Show detected tech stack & confirm project type
  const types = {
    dep: 'dep 共享包',
    'vue2-app': 'Vue 2 微应用',
    'vue3-app': 'Vue 3 应用',
    'react-app': 'React 应用',
    root: 'monorepo 根目录',
    standalone: '独立仓库（通用）',
  };

  if (stack) {
    const parts = [];
    if (stack.vueVersion) parts.push(`Vue ${stack.vueVersion}`);
    if (stack.reactVersion) parts.push(`React ${stack.reactVersion.split('.')[0]}`);
    if (stack.framework === 'react' && !stack.reactVersion) parts.push('React');
    if (stack.builder) parts.push(stack.builder === 'vite' ? 'Vite' : 'Vue CLI');
    if (stack.microFE) parts.push(stack.microFE);
    if (stack.hasTypeScript) parts.push('TypeScript');
    if (stack.uiLib) parts.push(stack.uiLib);
    if (stack.routerType) parts.push(stack.routerType);
    if (stack.storeType) parts.push(stack.storeType);
    if (stack.hasESLint) parts.push('ESLint');
    if (parts.length > 0) console.log(`  检测到: ${parts.join(' + ')}`);
  }

  let projectType;
  if (options.type && types[options.type]) {
    projectType = options.type;
    console.log(`  项目类型: ${types[projectType]}（由 --type 指定）`);
  } else if (detected) {
    console.log(`  匹配模板: ${types[detected]}`);
    const confirm = await ask(rl, `  确认? [Y/n / 选择其他: ${Object.keys(types).join(', ')}] `);
    if (confirm === '' || confirm.toLowerCase() === 'y') {
      projectType = detected;
    } else if (types[confirm]) {
      projectType = confirm;
    } else {
      console.log('  已取消。');
      rl.close();
      return;
    }
  } else {
    console.log('  无法自动检测项目类型。');
    const t = await ask(rl, `  请选择项目类型 [${Object.keys(types).join(', ')}]: `);
    if (!types[t]) {
      console.log('  无效类型，已取消。');
      rl.close();
      return;
    }
    projectType = t;
  }
  console.log(`  ✓ 项目类型: ${types[projectType]}\n`);

  // Step 2: Generate CLAUDE.md
  const claudeTemplate = readTemplate(projectType);
  const claudeDest = path.join(cwd, 'CLAUDE.md');
  const hasExistingClaude = fs.existsSync(claudeDest);

  if (hasExistingClaude && !options.force) {
    const overwrite = await ask(rl, '  CLAUDE.md 已存在，覆盖? [y/N] ');
    if (overwrite.toLowerCase() !== 'y') {
      console.log('  - 跳过 CLAUDE.md');
    } else if (claudeTemplate) {
      safeWrite(claudeDest, claudeTemplate);
      console.log('  ✓ CLAUDE.md 已覆盖');
    }
  } else if (claudeTemplate) {
    safeWrite(claudeDest, claudeTemplate);
    console.log(`  ✓ CLAUDE.md ${hasExistingClaude ? '已覆盖' : '已创建'}`);
  }

  // Step 3: Generate .claude/settings.json
  const settingsType = getSettingsTemplateType(projectType);
  const settingsSrc = readSettingsTemplate(settingsType);
  const claudeDir = path.join(cwd, '.claude');
  const settingsDest = path.join(claudeDir, 'settings.json');
  const hasExistingSettings = fs.existsSync(settingsDest);

  if (settingsSrc) {
    if (hasExistingSettings && !options.force) {
      const overwrite = await ask(rl, '  .claude/settings.json 已存在，覆盖? [y/N] ');
      if (overwrite.toLowerCase() !== 'y') {
        console.log('  - 跳过 .claude/settings.json');
      } else {
        safeWrite(settingsDest, settingsSrc);
        console.log('  ✓ .claude/settings.json 已覆盖');
      }
    } else {
      safeWrite(settingsDest, settingsSrc);
      console.log(`  ✓ .claude/settings.json ${hasExistingSettings ? '已覆盖' : '已创建'}`);
    }
  }

  // Step 4: Offer to copy hooks & skills
  const copyExtras = options.all ? 'y' : await ask(rl, '\n  复制 hooks 和 skills 到 .claude/? [y/N] ');
  if (copyExtras.toLowerCase() === 'y') {
    const hooksDir = path.join(claudeDir, 'hooks');
    const skillsDir = path.join(claudeDir, 'skills');

    try {
      const hookFiles = fs.readdirSync(hooksPath('')).filter(f => /\.(sh|js)$/.test(f));
      hookFiles.forEach(f => copyFile(hooksPath(f), path.join(hooksDir, f)));
      console.log(`  ✓ hooks: ${hookFiles.join(', ')}`);
    } catch {
      console.log('  - hooks 复制失败');
    }
    try {
      const skillFiles = fs.readdirSync(skillsPath('')).filter(f => f.endsWith('.md'));
      skillFiles.forEach(f => copyFile(skillsPath(f), path.join(skillsDir, f)));
      console.log(`  ✓ skills: ${skillFiles.join(', ')}`);
    } catch {
      console.log('  - skills 复制失败');
    }
  }

  // Step 5: Offer to copy shared configs — only for dep/root projects
  if (projectType === 'dep' || projectType === 'root') {
    const copyConfigs = options.all ? 'y' : await ask(rl, '\n  复制共享 configs (tsconfig/eslint/prettier) 到项目? [y/N] ');
    if (copyConfigs.toLowerCase() === 'y') {
      copyFile(configsPath('tsconfig.base.json'), path.join(cwd, 'tsconfig.base.json'));
      copyFile(configsPath('eslint.base.js'), path.join(cwd, '.eslintrc.base.js'));
      copyFile(configsPath('prettier.base.json'), path.join(cwd, '.prettierrc.base.json'));
      console.log('  ✓ 共享 configs 已复制');
    }
  }

  // Step 6: Create .claude/.gitignore
  const gitignorePath = path.join(claudeDir, '.gitignore');
  if (!fs.existsSync(gitignorePath)) {
    safeWrite(gitignorePath, 'settings.local.json\n');
  }

  rl.close();

  console.log('\n  初始化完成!');
  console.log('  下一步: 编辑 CLAUDE.md 的 "HARNESS:CUSTOM" 区域添加项目特有信息。');
  console.log('  升级后同步: npx harness sync\n');
}

// ─── command: sync ────────────────────────────────────────────────────

async function cmdSync() {
  const cwd = process.cwd();

  console.log(`\n  ${PKG_NAME} sync\n`);

  let syncedCount = 0;

  // Sync CLAUDE.md
  const claudePath = path.join(cwd, 'CLAUDE.md');
  const detected = detectProjectType(cwd) || 'standalone';
  const template = readTemplate(detected);

  if (template && fs.existsSync(claudePath)) {
    try {
      const existing = fs.readFileSync(claudePath, 'utf-8');
      const merged = smartMerge(template, existing);

      if (merged === null) {
        console.log('  - CLAUDE.md 无 HARNESS 标记，跳过（请手动添加标记后重试）');
      } else if (merged !== existing) {
        safeWrite(claudePath, merged);
        console.log('  ✓ CLAUDE.md 已同步');
        syncedCount++;
      } else {
        console.log('  - CLAUDE.md 无变化');
      }
    } catch (e) {
      console.log(`  - CLAUDE.md 读取失败: ${e.message}`);
    }
  } else if (!fs.existsSync(claudePath)) {
    console.log('  - CLAUDE.md 不存在，请先运行 npx harness init');
  }

  // Sync .claude/settings.json
  const settingsPath = path.join(cwd, '.claude', 'settings.json');
  const settingsType = getSettingsTemplateType(detected);
  const settingsTemplate = readSettingsTemplate(settingsType);

  if (settingsTemplate && fs.existsSync(settingsPath)) {
    try {
      const existing = fs.readFileSync(settingsPath, 'utf-8');
      const merged = smartMerge(settingsTemplate, existing);

      if (merged === null) {
        console.log('  - settings.json 无 HARNESS 标记，跳过');
      } else if (merged !== existing) {
        safeWrite(settingsPath, merged);
        console.log('  ✓ .claude/settings.json 已同步');
        syncedCount++;
      } else {
        console.log('  - .claude/settings.json 无变化');
      }
    } catch (e) {
      console.log(`  - settings.json 读取失败: ${e.message}`);
    }
  }

  if (syncedCount === 0) {
    console.log('\n  无可同步内容。');
  } else {
    console.log(`\n  同步完成，${syncedCount} 个文件已更新。`);
  }
}

// ─── helper: strip JSONC comments safely ──────────────────────────────

function stripJSONC(raw) {
  // Remove // comments only when they appear outside of string values.
  // Strategy: split by quotes, only strip // in non-string segments.
  let result = '';
  let inString = false;
  let inBlockComment = false;
  let i = 0;

  while (i < raw.length) {
    if (inBlockComment) {
      if (raw[i] === '*' && raw[i + 1] === '/') {
        inBlockComment = false;
        i += 2;
        continue;
      }
      i++;
      continue;
    }

    if (!inString) {
      // Line comment
      if (raw[i] === '/' && raw[i + 1] === '/') {
        // skip to end of line
        while (i < raw.length && raw[i] !== '\n') i++;
        result += '\n';
        continue;
      }
      // Block comment start
      if (raw[i] === '/' && raw[i + 1] === '*') {
        inBlockComment = true;
        i += 2;
        continue;
      }
    }

    if (raw[i] === '"' && (i === 0 || raw[i - 1] !== '\\')) {
      inString = !inString;
    }

    result += raw[i];
    i++;
  }

  // Clean up trailing commas before closing braces (common in JSONC)
  return result.replace(/,\s*\n\s*([}\]])/g, '\n$1');
}

// ─── command: check ───────────────────────────────────────────────────

async function cmdCheck() {
  const cwd = process.cwd();
  let ok = true;
  const issues = [];

  // Check CLAUDE.md exists
  const claudePath = path.join(cwd, 'CLAUDE.md');
  if (!fs.existsSync(claudePath)) {
    issues.push('CLAUDE.md 不存在 — 运行 npx harness init');
    ok = false;
  } else {
    // Verify it has HARNESS markers (for sync compatibility)
    try {
      const content = fs.readFileSync(claudePath, 'utf-8');
      if (!AUTO_START.test(content)) {
        issues.push('CLAUDE.md 缺少 HARNESS:AUTO 标记 — sync 将无法生效');
        ok = false;
      }
    } catch {
      issues.push('CLAUDE.md 读取失败');
      ok = false;
    }
  }

  // Check .claude/settings.json exists
  const settingsPath = path.join(cwd, '.claude', 'settings.json');
  if (!fs.existsSync(settingsPath)) {
    issues.push('.claude/settings.json 不存在 — 运行 npx harness init');
    ok = false;
  } else {
    try {
      const raw = fs.readFileSync(settingsPath, 'utf-8');
      const stripped = stripJSONC(raw);
      const settings = JSON.parse(stripped);
      const deny = settings.permissions?.deny || [];
      const requiredDeny = ['Bash(rm: -rf)', 'Bash(git: push --force)', 'Edit(**/.env)'];
      for (const rule of requiredDeny) {
        if (!deny.includes(rule)) {
          issues.push(`settings.json 缺少关键 deny 规则: ${rule}`);
          ok = false;
        }
      }
    } catch (e) {
      issues.push(`.claude/settings.json 格式无效: ${e.message}`);
      ok = false;
    }
  }

  if (ok) {
    console.log('✓ AI Harness 配置合规');
  } else {
    console.log('✗ AI Harness 配置存在问题:\n');
    issues.forEach((i) => console.log(`  - ${i}`));
    process.exitCode = 1;
  }
}

// ─── CLI setup ────────────────────────────────────────────────────────

const pkg = safeReadJSON(path.join(PACKAGE_ROOT, 'package.json'));

program
  .name('harness')
  .description(`${PKG_NAME} — AI Harness 配置管理工具`)
  .version(pkg ? pkg.version : 'unknown');

program
  .command('init')
  .description('初始化项目的 AI Harness 配置')
  .option('-t, --type <type>', '项目类型: dep, vue2-app, vue3-app, root, standalone')
  .option('-f, --force', '强制覆盖已有文件')
  .option('-a, --all', '一次性复制所有内容（跳过交互）')
  .action(cmdInit);

program
  .command('sync')
  .description('同步 Harness 模板更新（保留项目定制区）')
  .action(cmdSync);

program
  .command('check')
  .description('检查 AI Harness 配置是否合规')
  .action(cmdCheck);

program.parse(process.argv);
