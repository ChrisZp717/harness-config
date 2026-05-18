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

// ─── helper: auto-detect project type ─────────────────────────────────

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

  // Vue version detection: strip range prefix before checking major
  const vueVer = deps['vue'] ? deps['vue'].replace(/^[\^~>=<]/, '') : '';
  if (vueVer.startsWith('3')) return 'vue3-app';
  if (vueVer.startsWith('2')) return 'vue2-app';

  // heuristic: check for vite.config
  if (fs.existsSync(path.join(cwd, 'vite.config.ts')) || fs.existsSync(path.join(cwd, 'vite.config.js'))) {
    if (deps['vue']) return 'vue3-app';
  }

  // Check for vue.config.js (Vue CLI)
  if (fs.existsSync(path.join(cwd, 'vue.config.js'))) {
    if (deps['@vue/cli-service']) return 'vue2-app';
  }

  return 'standalone';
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
  const detected = options.type || detectProjectType(cwd);

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  const pkg = safeReadJSON(path.join(PACKAGE_ROOT, 'package.json'));
  console.log(`\n  ${PKG_NAME} v${pkg ? pkg.version : '?'}`);
  console.log('  ─────────────────────────────────────────────\n');

  // Step 1: Confirm project type
  const types = {
    dep: 'dep 共享包',
    'vue2-app': 'Vue 2 微应用',
    'vue3-app': 'Vue 3 应用',
    root: 'monorepo 根目录',
    standalone: '独立仓库（通用）',
  };

  let projectType;
  if (options.type && types[options.type]) {
    projectType = options.type;
    console.log(`  项目类型: ${types[projectType]}（由 --type 指定）`);
  } else if (detected) {
    console.log(`  检测到项目类型: ${types[detected]}`);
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
      const hookFiles = fs.readdirSync(hooksPath('')).filter(f => f.endsWith('.sh'));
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
