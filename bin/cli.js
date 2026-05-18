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
  const pkgJsonPath = path.join(cwd, 'package.json');
  if (!fs.existsSync(pkgJsonPath)) return null;

  const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf-8'));
  const name = pkg.name || '';
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };

  // dep/ packages: scoped packages named @pkpmcloud/* or @pkpm/*
  if (name.startsWith('@pkpmcloud/') || name.startsWith('@pkpm/') || name.startsWith('@aecworks/')) {
    return 'dep';
  }

  // Vue 3 app
  if (deps['vue'] && deps['vue'].startsWith('^3')) return 'vue3-app';
  if (deps['vue'] && deps['vue'].startsWith('^2')) return 'vue2-app';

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
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function copyFile(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function readTemplate(name) {
  const tp = templatePath('claude', `${name}.md`);
  if (fs.existsSync(tp)) return fs.readFileSync(tp, 'utf-8');
  return null;
}

function readSettingsTemplate(name) {
  const tp = templatePath('settings', `${name}.jsonc`);
  if (fs.existsSync(tp)) return fs.readFileSync(tp, 'utf-8');
  return null;
}

// ─── sync helpers: split by markers ───────────────────────────────────

const AUTO_START = /[:#\/\s]*═+ HARNESS:AUTO/;
const CUSTOM_START = /[:#\/\s]*═+ HARNESS:CUSTOM/;
const HARNESS_END = /[:#\/\s]*═+/;

function splitByMarkers(content) {
  const lines = content.split('\n');
  let section = 'before';
  let customContent = '';
  const result = { before: '', autoExists: false, customExists: false };

  for (const line of lines) {
    if (AUTO_START.test(line)) {
      section = 'auto';
      result.autoExists = true;
      result.before += line + '\n';
      continue;
    }
    if (section === 'auto' && CUSTOM_START.test(line)) {
      section = 'custom';
      result.autoExists = true; // confirmed
      result.before += line + '\n';
      continue;
    }
    if (section === 'custom') {
      customContent += line + '\n';
      result.customExists = true;
    } else {
      result.before += line + '\n';
    }
  }

  result.custom = customContent;
  return result;
}

function smartMerge(templateContent, existingContent) {
  if (!existingContent || existingContent.trim() === '') {
    // No existing file — just return template
    return templateContent;
  }

  const existing = splitByMarkers(existingContent);

  if (!existing.autoExists) {
    // File exists but has no HARNESS markers — don't overwrite
    return null;
  }

  // Replace AUTO section with new template content, keep CUSTOM section
  const template = splitByMarkers(templateContent);
  const newCustom = existing.custom || template.custom || '';

  // Find and replace auto section
  const templateAutoEnd = templateContent.indexOf('═══ HARNESS:CUSTOM');
  let newAuto;
  if (templateAutoEnd > -1) {
    newAuto = templateContent.substring(0, templateAutoEnd);
  } else {
    newAuto = templateContent;
  }

  // Take custom from existing file, or from template if none
  const customBlock = existing.customExists
    ? existing.custom.trimEnd()
    : template.custom ? template.custom.trimEnd() : '';

  return newAuto + '\n' + customBlock + '\n';
}

// ─── command: init ────────────────────────────────────────────────────

async function cmdInit(options) {
  const cwd = process.cwd();
  const detected = options.type || detectProjectType(cwd);

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  console.log(`\n  ${PKG_NAME} v${require(path.join(PACKAGE_ROOT, 'package.json')).version}`);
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
      fs.writeFileSync(claudeDest, claudeTemplate, 'utf-8');
      console.log('  ✓ CLAUDE.md 已覆盖');
    }
  } else if (claudeTemplate) {
    ensureDir(path.dirname(claudeDest));
    fs.writeFileSync(claudeDest, claudeTemplate, 'utf-8');
    console.log(`  ✓ CLAUDE.md ${hasExistingClaude ? '已覆盖' : '已创建'}`);
  }

  // Step 3: Generate .claude/settings.json
  const settingsSrc = projectType === 'root'
    ? readSettingsTemplate('monorepo')
    : projectType === 'dep'
      ? readSettingsTemplate('monorepo')
      : readSettingsTemplate('app');
  const claudeDir = path.join(cwd, '.claude');
  const settingsDest = path.join(claudeDir, 'settings.json');
  const hasExistingSettings = fs.existsSync(settingsDest);

  if (settingsSrc) {
    if (hasExistingSettings && !options.force) {
      const overwrite = await ask(rl, '  .claude/settings.json 已存在，覆盖? [y/N] ');
      if (overwrite.toLowerCase() !== 'y') {
        console.log('  - 跳过 .claude/settings.json');
      } else {
        // Strip comments for actual JSON
        ensureDir(claudeDir);
        fs.writeFileSync(settingsDest, settingsSrc, 'utf-8');
        console.log('  ✓ .claude/settings.json 已覆盖');
      }
    } else {
      ensureDir(claudeDir);
      fs.writeFileSync(settingsDest, settingsSrc, 'utf-8');
      console.log(`  ✓ .claude/settings.json ${hasExistingSettings ? '已覆盖' : '已创建'}`);
    }
  }

  // Step 4: Offer to copy hooks & skills
  const copyExtras = options.all ? 'y' : await ask(rl, '\n  复制 hooks 和 skills 到 .claude/? [y/N] ');
  if (copyExtras.toLowerCase() === 'y') {
    const hooksDir = path.join(claudeDir, 'hooks');
    const skillsDir = path.join(claudeDir, 'skills');

    const hookFiles = fs.readdirSync(hooksPath('')).filter(f => f.endsWith('.sh'));
    hookFiles.forEach(f => copyFile(hooksPath(f), path.join(hooksDir, f)));
    console.log(`  ✓ hooks: ${hookFiles.join(', ')}`);

    const skillFiles = fs.readdirSync(skillsPath('')).filter(f => f.endsWith('.md'));
    skillFiles.forEach(f => copyFile(skillsPath(f), path.join(skillsDir, f)));
    console.log(`  ✓ skills: ${skillFiles.join(', ')}`);
  }

  // Step 5: Offer to copy shared configs (only for dep/root projects)
  const copyConfigs = options.all ? 'y' : await ask(rl, '\n  复制共享 configs (tsconfig/eslint/prettier) 到项目? [y/N] ');
  if (copyConfigs.toLowerCase() === 'y') {
    copyFile(configsPath('tsconfig.base.json'), path.join(cwd, 'tsconfig.base.json'));
    copyFile(configsPath('eslint.base.js'), path.join(cwd, '.eslintrc.base.js'));
    copyFile(configsPath('prettier.base.json'), path.join(cwd, '.prettierrc.base.json'));
    console.log('  ✓ 共享 configs 已复制');
  }

  // Step 6: Offer to create .claude/settings.local.json + .gitignore
  const gitignorePath = path.join(claudeDir, '.gitignore');
  if (!fs.existsSync(gitignorePath)) {
    fs.writeFileSync(gitignorePath, 'settings.local.json\n', 'utf-8');
  }

  rl.close();

  console.log('\n  初始化完成!');
  console.log(`  下一步: 编辑 CLAUDE.md 的 "HARNESS:CUSTOM" 区域添加项目特有信息。`);
  console.log(`  升级后同步: npx harness sync\n`);
}

// ─── command: sync ────────────────────────────────────────────────────

async function cmdSync() {
  const cwd = process.cwd();

  console.log(`\n  ${PKG_NAME} sync\n`);

  let syncedCount = 0;

  // Sync CLAUDE.md
  const claudePath = path.join(cwd, 'CLAUDE.md');
  const detected = detectProjectType(cwd);
  const template = readTemplate(detected || 'standalone');

  if (template && fs.existsSync(claudePath)) {
    const existing = fs.readFileSync(claudePath, 'utf-8');
    const merged = smartMerge(template, existing);

    if (merged === null) {
      console.log('  - CLAUDE.md 无 HARNESS 标记，跳过（请手动添加标记后重试）');
    } else if (merged !== existing) {
      fs.writeFileSync(claudePath, merged, 'utf-8');
      console.log('  ✓ CLAUDE.md 已同步');
      syncedCount++;
    } else {
      console.log('  - CLAUDE.md 无变化');
    }
  } else if (!fs.existsSync(claudePath)) {
    console.log('  - CLAUDE.md 不存在，请先运行 npx harness init');
  }

  // Sync .claude/settings.json
  const settingsPath = path.join(cwd, '.claude', 'settings.json');
  const settingsType = detected === 'dep' ? 'monorepo' : 'app';
  const settingsTemplate = readSettingsTemplate(settingsType);

  if (settingsTemplate && fs.existsSync(settingsPath)) {
    const existing = fs.readFileSync(settingsPath, 'utf-8');
    const merged = smartMerge(settingsTemplate, existing);

    if (merged === null) {
      console.log('  - settings.json 无 HARNESS 标记，跳过');
    } else if (merged !== existing) {
      fs.writeFileSync(settingsPath, merged, 'utf-8');
      console.log('  ✓ .claude/settings.json 已同步');
      syncedCount++;
    } else {
      console.log('  - .claude/settings.json 无变化');
    }
  }

  if (syncedCount === 0) {
    console.log('\n  无可同步内容。');
  } else {
    console.log(`\n  同步完成，${syncedCount} 个文件已更新。`);
  }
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
  }

  // Check .claude/settings.json exists
  const settingsPath = path.join(cwd, '.claude', 'settings.json');
  if (!fs.existsSync(settingsPath)) {
    issues.push('.claude/settings.json 不存在 — 运行 npx harness init');
    ok = false;
  } else {
    try {
      // Strip JSONC comments before parsing
      const raw = fs.readFileSync(settingsPath, 'utf-8');
      const stripped = raw.replace(/\/\/.*$/gm, '').replace(/,\s*\n\s*}/g, '\n}');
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

program
  .name('harness')
  .description(`${PKG_NAME} — AI Harness 配置管理工具`)
  .version(require(path.join(PACKAGE_ROOT, 'package.json')).version);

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
