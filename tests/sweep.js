#!/usr/bin/env node
/**
 * tests/sweep.js — 零依赖 CDP 扫测脚本（mein-woerterbuch）
 *
 * 纯 Node 22（内置 WebSocket + fetch）+ Chrome DevTools Protocol，无 npm 依赖。
 * 每次启动全新无头 Edge（临时 user-data-dir，跑完即删，不污染状态）。
 *
 * 用法：
 *   node tests/sweep.js                 # 核心扫测（导航 + 弹层 + 搜索）
 *   node tests/sweep.js --full          # 加上「穷举点击所有按钮」
 *   node tests/sweep.js --url http://127.0.0.1:8124/index.html --port 9222
 *
 * 输出：tests/reports/sweep_<date>.json + .md + screenshots/
 * 退出码：0 = 扫测完成且无未捕获错误；1 = 发现未捕获 JS 错误 / 扫测本身失败。
 */
'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getArg(name, dflt) {
  const i = process.argv.indexOf('--' + name);
  if (i === -1) return dflt;
  const v = process.argv[i + 1];
  return v && !v.startsWith('--') ? v : dflt;
}

const APP_URL = getArg('url', 'http://127.0.0.1:8124/index.html');
const CDP_PORT = parseInt(getArg('port', '9222'), 10);
const FULL = process.argv.includes('--full');

const REPORT_DIR = path.join(__dirname, 'reports');
const SHOT_DIR = path.join(REPORT_DIR, 'screenshots');
const STAMP = new Date().toISOString().slice(0, 10).replace(/-/g, '');

// ============================================================
//  CDP client（WebSocket）
// ============================================================
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 0;
    const pending = new Map();
    const eventHandlers = [];

    ws.addEventListener('open', () => {
      resolve({
        send(method, params, timeoutMs = 15000) {
          const id = ++nextId;
          return new Promise((res, rej) => {
            const timer = setTimeout(() => {
              pending.delete(id);
              rej(new Error(`CDP timeout after ${timeoutMs}ms: ${method}`));
            }, timeoutMs);
            pending.set(id, { res, rej, method, timer });
            ws.send(JSON.stringify({ id, method, params: params || {} }));
          });
        },
        onEvent(fn) { eventHandlers.push(fn); },
        close() { try { ws.close(); } catch (_) {} },
      });
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch (_) { return; }
      if (msg.id !== undefined && pending.has(msg.id)) {
        const p = pending.get(msg.id);
        pending.delete(msg.id);
        clearTimeout(p.timer);
        if (msg.error) p.rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else p.res(msg.result);
      } else if (msg.method !== undefined) {
        eventHandlers.forEach((fn) => { try { fn(msg); } catch (_) {} });
      }
    });

    ws.addEventListener('error', (ev) => reject(new Error('ws error: ' + (ev.message || ev.type || 'unknown'))));
    ws.addEventListener('close', () => {
      for (const p of pending.values()) { clearTimeout(p.timer); p.rej(new Error('websocket closed')); }
      pending.clear();
    });
  });
}

// ============================================================
//  启动无头 Edge + 找到 page target
// ============================================================
async function waitForPageTarget(port, timeoutMs) {
  const url = `http://127.0.0.1:${port}/json/list`;
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch (_) {}
    await sleep(200);
  }
  throw new Error(`no page target after ${timeoutMs}ms`);
}

function launchBrowser(port, userDataDir) {
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-popup-blocking',
    '--mute-audio',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ];
  const child = spawn(EDGE, args, { stdio: 'ignore' });
  child.on('error', (e) => { console.error('spawn error:', e.message); });
  return child;
}

// ============================================================
//  页内 JS 求值 / 点击 / 截图 助手
// ============================================================
async function evalJS(cdp, expr) {
  const res = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true });
  if (res.exceptionDetails) return undefined;
  return res.result ? res.result.value : undefined;
}

async function clickAt(cdp, x, y, settle = 220) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(settle);
}

async function getRect(cdp, selector) {
  const val = await evalJS(cdp,
    `(() => { const el = document.querySelector(${JSON.stringify(selector)});
       if (!el) return null;
       const r = el.getBoundingClientRect();
       const s = getComputedStyle(el);
       return JSON.stringify({ x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height,
         visible: s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0 });
     })()`);
  return val ? JSON.parse(val) : null;
}

async function isHidden(cdp, id) {
  return evalJS(cdp, `(() => { const el = document.getElementById(${JSON.stringify(id)}); return el ? el.classList.contains('hidden') : null; })()`);
}

async function screenshot(cdp, name, shots) {
  try {
    const res = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const file = path.join(SHOT_DIR, `${name}.png`);
    fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
    shots.push(file);
    return file;
  } catch (e) {
    return null;
  }
}

// ============================================================
//  主流程
// ============================================================
async function main() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mw-sweep-'));
  const errors = [];          // 未捕获异常 + console.error + Log error
  const phases = [];          // 每个测试阶段的结果
  const shots = [];           // 截图路径
  let child = null;
  let cdp = null;

  const report = {
    startedAt: new Date().toISOString(),
    url: APP_URL,
    full: FULL,
    node: process.version,
    phases, errors, screenshots: shots,
  };

  // 硬超时：150 秒后强制收尾
  const hardTimer = setTimeout(() => {
    console.error('!! hard timeout, forcing exit');
    cleanup();
    process.exit(1);
  }, 150000);

  function cleanup() {
    clearTimeout(hardTimer);
    try { if (cdp) cdp.close(); } catch (_) {}
    // Windows: kill the whole Edge process tree (child.kill() only kills the launcher)
    try {
      if (child && child.pid) {
        if (process.platform === 'win32') spawn('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
        else child.kill('SIGKILL');
      }
    } catch (_) {}
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}
  }

  try {
    if (!fs.existsSync(EDGE)) throw new Error(`Edge not found at ${EDGE}`);

    console.log(`→ launching headless Edge (port ${CDP_PORT}) …`);
    child = launchBrowser(CDP_PORT, tmpDir);
    const wsUrl = await waitForPageTarget(CDP_PORT, 20000);
    console.log('→ connected to page target');
    cdp = await connect(wsUrl);

    // 订阅错误事件（在导航之前订阅，抓加载期错误）
    cdp.onEvent((msg) => {
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        errors.push({ type: 'exception', text: (d.exception && (d.exception.description || d.exception.value)) || d.text, where: `${d.url}:${d.lineNumber}` });
      }
      if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
        errors.push({ type: 'log', text: msg.params.entry.text, source: msg.params.entry.source, url: msg.params.entry.url || '' });
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        errors.push({ type: 'console.error', text: msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ') });
      }
    });

    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Page.enable');

    // 移动端视口（390×844，DPR 2）
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

    const t0 = Date.now();
    const stamp = () => `[+${((Date.now() - t0) / 1000).toFixed(1)}s]`;
    console.log(`${stamp()} → navigating to ${APP_URL}`);
    await cdp.send('Page.navigate', { url: APP_URL }, 20000);
    console.log(`${stamp()} → navigate returned, waiting for load…`);
    // 等加载完成
    await new Promise((res) => {
      const t = setTimeout(res, 15000);
      cdp.onEvent((msg) => { if (msg.method === 'Page.loadEventFired') { clearTimeout(t); res(); } });
    });
    console.log(`${stamp()} → load settled`);
    await sleep(2500); // 等 vocab fetch + 渲染稳定
    console.log(`${stamp()} → taking initial screenshot`);
    await screenshot(cdp, '00_initial', shots);
    console.log(`${stamp()} → initial screenshot done`);
    phases.push({ name: 'load', ok: errors.length === 0, detail: `${errors.length} error(s) during load`, errorsAtLoad: errors.length });

    // ---------- 阶段 1：点击 4 个底部导航 ----------
    console.log('→ phase 1: nav tabs');
    const navTabs = [
      { sel: '#navSearchPill', label: 'Suche' },
      { sel: '#bottomNavRow [data-tab="practice"]', label: 'Lesen' },
      { sel: '#bottomNavRow [data-tab="games"]', label: 'Spiele' },
      { sel: '#bottomNavRow [data-tab="garden"]', label: 'Garten' },
    ];
    for (const tab of navTabs) {
      const before = errors.length;
      const rect = await getRect(cdp, tab.sel);
      if (!rect || !rect.visible) {
        phases.push({ name: `nav:${tab.label}`, ok: false, detail: 'element not visible/found' });
        continue;
      }
      await clickAt(cdp, rect.x, rect.y, 900);
      await screenshot(cdp, `01_nav_${tab.label}`, shots);
      const newErrors = errors.length - before;
      const alive = await evalJS(cdp, 'document.body && document.body.children.length > 0');
      phases.push({ name: `nav:${tab.label}`, ok: alive && newErrors === 0, detail: `clicked, ${newErrors} new error(s), alive=${alive}` });
    }

    // 回到搜索页
    const pillRect = await getRect(cdp, '#navSearchPill');
    if (pillRect && pillRect.visible) await clickAt(cdp, pillRect.x, pillRect.y, 400);

    // ---------- 阶段 2：弹层三条关闭路径 ----------
    console.log('→ phase 2: modal close paths');
    const modals = [
      { id: 'gameModal', close: 'closeGameModalBtn' },
      { id: 'infoModal', close: 'closeInfoModalBtn' },
      { id: 'podcastModal', close: 'closePodcastModalBtn' },
      { id: 'catRosterModal', close: 'closeCatRosterBtn' },
      { id: 'auditModal', close: 'closeAuditBtn' },
    ];
    for (const m of modals) {
      const exists = await evalJS(cdp, `!!document.getElementById(${JSON.stringify(m.id)})`);
      if (!exists) { phases.push({ name: `modal:${m.id}`, ok: false, detail: 'not found' }); continue; }

      // 路径 A：✕ 按钮
      await evalJS(cdp, `document.getElementById(${JSON.stringify(m.id)}).classList.remove('hidden')`);
      await sleep(150);
      const closeRect = await getRect(cdp, '#' + m.close);
      let closedByBtn = false;
      if (closeRect && closeRect.visible) {
        await clickAt(cdp, closeRect.x, closeRect.y, 300);
        closedByBtn = (await isHidden(cdp, m.id)) === true;
      }
      // 路径 B：遮罩点击（弹层元素本身、sheet 之外的区域）
      await evalJS(cdp, `document.getElementById(${JSON.stringify(m.id)}).classList.remove('hidden')`);
      await sleep(150);
      const backdropPt = await evalJS(cdp,
        `(() => { const modal = document.getElementById(${JSON.stringify(m.id)});
           const sheet = modal.querySelector('.game-sheet') || modal.querySelector('div');
           if (!modal || !sheet) return null;
           const mr = modal.getBoundingClientRect(), sr = sheet.getBoundingClientRect();
           // 取 modal 内、sheet 外的一个点（优先 sheet 上方空隙）
           let bx = mr.x + mr.width / 2;
           let by = sr.y > mr.y + 8 ? (mr.y + sr.y) / 2 : mr.y + 6;
           if (by >= sr.y || by <= mr.y) by = mr.y + 6;
           return JSON.stringify({ x: Math.round(bx), y: Math.round(Math.max(mr.y + 4, Math.min(by, mr.y + mr.height - 4))) });
         })()`);
      let closedByBackdrop = null;
      if (backdropPt) {
        const pt = JSON.parse(backdropPt);
        await clickAt(cdp, pt.x, pt.y, 300);
        closedByBackdrop = (await isHidden(cdp, m.id)) === true;
      }
      // 确保最终关闭
      await evalJS(cdp, `document.getElementById(${JSON.stringify(m.id)}).classList.add('hidden')`);
      await screenshot(cdp, `02_modal_${m.id}`, shots);
      phases.push({
        name: `modal:${m.id}`,
        ok: closedByBtn || closedByBackdrop === true,
        detail: `✕-button closed=${closedByBtn}, backdrop closed=${closedByBackdrop}`,
      });
    }

    // ---------- 阶段 3：搜索输入 ----------
    console.log('→ phase 3: search');
    await evalJS(cdp, `document.getElementById('searchInput').focus()`);
    await cdp.send('Input.insertText', { text: 'haus' });
    await sleep(700); // 去抖
    const searchVal = await evalJS(cdp, `document.getElementById('searchInput').value`);
    const resultCount = await evalJS(cdp, `document.querySelectorAll('#wordList .word-card, #wordList > *').length`);
    await screenshot(cdp, '03_search_haus', shots);
    phases.push({
      name: 'search:haus',
      ok: searchVal === 'haus' && resultCount > 0,
      detail: `value="${searchVal}", ${resultCount} result row(s)`,
    });

    // 清空搜索
    await evalJS(cdp, `(() => { const i = document.getElementById('searchInput'); i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); })()`);
    await sleep(400);

    // ---------- 阶段 4（--full）：穷举点击所有可见按钮 ----------
    if (FULL) {
      console.log('→ phase 4: exhaustive button clicks');
      const buttons = await evalJS(cdp,
        `(() => { const els = Array.from(document.querySelectorAll('button, [data-tab], input[type=button], input[type=submit], a[href], [role=button]'));
           const out = [];
           els.forEach((el, i) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
             if (r.width>0 && r.height>0 && s.display!=='none' && s.visibility!=='hidden')
               out.push({ i, id: el.id||null, text:(el.textContent||'').trim().slice(0,30), x: Math.round(r.x+r.width/2), y: Math.round(r.y+r.height/2) }); });
           return JSON.stringify(out); })()`);
      const list = buttons ? JSON.parse(buttons) : [];
      let clicked = 0, errAfter = 0;
      const CAP = 60;
      for (const b of list.slice(0, CAP)) {
        const before = errors.length;
        await clickAt(cdp, b.x, b.y, 250);
        clicked++;
        if (errors.length > before) errAfter++;
        // 每 15 个截一张图
        if (clicked % 15 === 0) await screenshot(cdp, `04_full_click_${clicked}`, shots);
      }
      const alive = await evalJS(cdp, 'document.body && document.body.children.length > 0');
      phases.push({ name: 'full:exhaustive', ok: alive, detail: `${clicked} clicked, ${errAfter} produced an error, alive=${alive}` });
    }

    // ---------- 不变量：页面没白屏 / 没崩 ----------
    const finalAlive = await evalJS(cdp, 'document.body && document.body.children.length > 3');
    const finalTitle = await evalJS(cdp, 'document.title');
    phases.push({ name: 'invariant:alive', ok: finalAlive, detail: `body children>3=${finalAlive}, title="${finalTitle}"` });

    console.log(`→ sweep done: ${phases.length} phases, ${errors.length} error(s), ${shots.length} screenshot(s)`);
  } catch (e) {
    report.fatal = String(e && e.message || e);
    console.error('FATAL:', e.message);
  } finally {
    // 写报告
    const jsonPath = path.join(REPORT_DIR, `sweep_${STAMP}.json`);
    const mdPath = path.join(REPORT_DIR, `sweep_${STAMP}.md`);
    fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2));

    const uncaught = errors.filter((e) => e.type === 'exception');
    const lines = [];
    lines.push(`# Sweep Report — ${report.startedAt}`);
    lines.push('');
    lines.push(`- URL: ${report.url}`);
    lines.push(`- Full mode: ${FULL ? 'yes' : 'no'}`);
    lines.push(`- Phases: ${phases.length} · Screenshots: ${shots.length} · Total error events: ${errors.length} · Uncaught exceptions: ${uncaught.length}`);
    if (report.fatal) lines.push(`- ⚠️ FATAL: ${report.fatal}`);
    lines.push('');
    lines.push('## Phases');
    for (const p of phases) lines.push(`- ${p.ok ? '✅' : '❌'} **${p.name}** — ${p.detail}`);
    lines.push('');
    lines.push('## Error events');
    if (errors.length === 0) lines.push('- (none) 🎉');
    else errors.slice(0, 40).forEach((e, i) => lines.push(`${i + 1}. [${e.type}] ${e.text}${e.where ? ' @' + e.where : ''}${e.url ? ' (' + e.url + ')' : ''}`));
    lines.push('');
    lines.push('## Screenshots');
    shots.forEach((s) => lines.push(`- ${path.basename(s)}`));
    fs.writeFileSync(mdPath, lines.join('\n'));

    console.log(`report → ${jsonPath}`);
    console.log(`report → ${mdPath}`);

    cleanup();
    const fail = report.fatal || uncaught.length > 0 || phases.some((p) => !p.ok && p.name.startsWith('invariant'));
    process.exit(fail ? 1 : 0);
  }
}

main().catch((e) => { console.error('unexpected:', e); process.exit(1); });