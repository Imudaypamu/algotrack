'use strict';
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const A = require('./lib/algo');
const { createPanel, openUntitled, saveText } = require('./lib/panel');
const { createPremium } = require('./lib/premium');

const SECTION = 'algotrack';
const VIEW = 'algotrack.dashboard';
let ctx; let premium; let log = A.emptyLog(); let demo = false; let dash = null; let status; let lens;
const cfg = () => vscode.workspace.getConfiguration(SECTION);
const today = () => A.dayOf(new Date());
const current = () => (demo ? A.demoLog(today()) : log);

// ------------------------------------------------------------------ storage
function logPath() {
  const custom = String(cfg().get('logFile', '') || '').trim();
  if (custom) {
    if (path.isAbsolute(custom)) return custom;
    const ws = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
    if (ws) return path.join(ws.uri.fsPath, custom);
  }
  return path.join(ctx.globalStorageUri.fsPath, 'algotrack-log.json');
}
function load() {
  try { log = A.loadLog(fs.readFileSync(logPath(), 'utf8')); } catch (e) { log = A.emptyLog(); }
}
function save() {
  const p = logPath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = p + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(log, null, 2), 'utf8');
  fs.renameSync(tmp, p);
  refresh();
}
function refresh() { updateStatus(); if (lens) lens.fire(); if (dash) dash.post('data', payload()); }

// ------------------------------------------------------------------ status bar
function updateStatus() {
  if (!cfg().get('showStatusBar', true)) { status.hide(); return; }
  const L = current(); const s = A.streaks(L, today()); const d = A.due(L, today()).length;
  let text = `$(flame) ${s.current}`;
  if (premium && premium.isPro()) { const g = A.goalProgress(L, today()); text += ` · ${g.daily.done}/${g.daily.goal} today`; }
  if (d) text += ` · ${d} due`;
  status.text = text;
  status.tooltip = new vscode.MarkdownString(`**AlgoTrack**${demo ? ' (demo)' : ''}\n\n- Current streak: ${s.current} day${s.current === 1 ? '' : 's'}${s.practicedToday ? '' : ' (practise today to keep it)'}\n- Longest streak: ${s.longest}\n- Due for revision: ${d}\n\nClick to open the dashboard.`);
  status.show();
}

// ------------------------------------------------------------------ logging
const LANGS = { python: 'Python', cpp: 'C++', c: 'C', java: 'Java', javascript: 'JavaScript', typescript: 'TypeScript', go: 'Go', rust: 'Rust', kotlin: 'Kotlin', csharp: 'C#', swift: 'Swift', ruby: 'Ruby', scala: 'Scala' };

async function logProblem(uri) {
  if (demo) { const ok = await vscode.window.showInformationMessage('AlgoTrack is showing demo data. Switch back to your own log first?', 'Use my log'); if (!ok) return; demo = false; refresh(); }
  let doc = null;
  if (uri instanceof vscode.Uri) doc = await vscode.workspace.openTextDocument(uri);
  else if (vscode.window.activeTextEditor) doc = vscode.window.activeTextEditor.document;
  const found = doc ? A.findProblemUrl(doc.getText()) : '';
  const url = await vscode.window.showInputBox({ title: 'AlgoTrack: log a problem (1/4)', prompt: 'Problem link (leave empty for an offline problem)', value: found, ignoreFocusOut: true,
    validateInput: (v) => (!v || /^https?:\/\//i.test(v.trim()) ? null : 'Paste a full link starting with https://') });
  if (url === undefined) return;
  const existing = log.problems.find((p) => p.url && url && p.url.replace(/\/+$/, '').toLowerCase() === url.trim().replace(/\/+$/, '').toLowerCase());
  const title = await vscode.window.showInputBox({ title: 'AlgoTrack: log a problem (2/4)', prompt: 'Title', value: existing ? existing.title : A.titleFromUrl(url.trim()), ignoreFocusOut: true, validateInput: (v) => (v.trim() ? null : 'A title helps you find it later') });
  if (title === undefined) return;
  const platform = A.platformOf(url.trim());
  const diffItems = platform === 'Codeforces' || platform === 'AtCoder'
    ? ['800', '1000', '1200', '1400', '1600', '1800', '2000', '2200+', 'Easy', 'Medium', 'Hard']
    : A.DIFFICULTIES;
  const difficulty = await vscode.window.showQuickPick(diffItems.map((d) => ({ label: d, picked: existing && existing.difficulty === d })), { title: 'AlgoTrack: log a problem (3/4)', placeHolder: 'Difficulty', ignoreFocusOut: true });
  if (!difficulty) return;
  const pre = new Set(existing ? existing.topics : []);
  const topics = await vscode.window.showQuickPick(A.TOPICS.map((t) => ({ label: t, picked: pre.has(t) })), { title: 'AlgoTrack: log a problem (4/4)', placeHolder: 'Topics (pick all that apply)', canPickMany: true, ignoreFocusOut: true });
  if (!topics) return;
  const how = await vscode.window.showQuickPick([
    { label: '$(pass) Solved', value: 'solved' }, { label: '$(history) Solved, but revisit soon', value: 'revisit' }, { label: '$(circle-large-outline) Attempted, not solved yet', value: 'attempted' }
  ], { title: 'How did it go?', ignoreFocusOut: true });
  if (!how) return;
  const minutes = await vscode.window.showInputBox({ title: 'Minutes spent (optional)', value: existing && existing.minutes ? String(existing.minutes) : '', ignoreFocusOut: true, validateInput: (v) => (!v || /^\d{1,4}$/.test(v.trim()) ? null : 'Whole minutes, e.g. 25') });
  if (minutes === undefined) return;
  const ws = doc && vscode.workspace.getWorkspaceFolder(doc.uri);
  const r = A.upsert(log, {
    url: url.trim(), title: title.trim(), difficulty: difficulty.label, topics: topics.map((t) => t.label), status: how.value, minutes: +minutes || 0,
    language: doc ? (LANGS[doc.languageId] || doc.languageId) : '', file: doc && !doc.isUntitled ? (ws ? path.relative(ws.uri.fsPath, doc.uri.fsPath) : doc.uri.fsPath) : '',
    solvedAt: today()
  }, today());
  log = r.log; save();
  const s = A.streaks(log, today());
  vscode.window.showInformationMessage(`${r.existed ? 'Updated' : 'Logged'} “${r.entry.title}”. 🔥 ${s.current}-day streak · next review ${r.entry.nextReview}.`, 'Open dashboard').then((x) => x && openDashboard());
}

// ------------------------------------------------------------------ CodeLens on solution files
class Lens {
  constructor() { this.emitter = new vscode.EventEmitter(); this.onDidChangeCodeLenses = this.emitter.event; }
  fire() { this.emitter.fire(); }
  provideCodeLenses(doc) {
    if (!cfg().get('codeLens', true)) return [];
    const url = A.findProblemUrl(doc.getText(new vscode.Range(0, 0, Math.min(doc.lineCount, 15), 0)));
    if (!url) return [];
    const r = new vscode.Range(0, 0, 0, 0);
    const p = log.problems.find((x) => x.url && x.url.replace(/\/+$/, '').toLowerCase() === url.replace(/\/+$/, '').toLowerCase());
    if (!p) return [new vscode.CodeLens(r, { title: '$(check) Log as solved in AlgoTrack', command: 'algotrack.logFromFile', arguments: [doc.uri] })];
    const lenses = [new vscode.CodeLens(r, { title: `$(pass-filled) ${p.status === 'attempted' ? 'Attempted' : 'Solved'} ${p.solvedAt} · next review ${p.nextReview}`, command: 'algotrack.dashboard' })];
    if (p.nextReview <= today() && p.status !== 'attempted') {
      lenses.push(new vscode.CodeLens(r, { title: '$(thumbsup) Recalled it', command: 'algotrack.reviewOne', arguments: [p.id, true] }));
      lenses.push(new vscode.CodeLens(r, { title: '$(thumbsdown) Struggled', command: 'algotrack.reviewOne', arguments: [p.id, false] }));
    } else lenses.push(new vscode.CodeLens(r, { title: '$(edit) Update', command: 'algotrack.logFromFile', arguments: [doc.uri] }));
    return lenses;
  }
}

function reviewOne(id, ok) {
  if (demo) return;
  const i = log.problems.findIndex((p) => p.id === id); if (i < 0) return;
  const problems = log.problems.slice(); problems[i] = A.review(problems[i], !!ok, today());
  log = Object.assign({}, log, { problems }); save();
  vscode.window.setStatusBarMessage(`AlgoTrack: next review of “${problems[i].title}” on ${problems[i].nextReview}`, 4000);
}

// ------------------------------------------------------------------ dashboard
function payload() {
  const L = current(); const t = today(); const pro = premium.isPro() || demo;
  return {
    demo, pro: premium.isPro(), today: t, summary: A.summary(L, t), heatmap: A.heatmap(L, t, 26), due: A.due(L, t), problems: L.problems,
    topics: A.TOPICS, logFile: demo ? '' : logPath(),
    insights: pro ? A.insights(L, t) : null, roadmap: pro ? A.roadmap(L) : null, goals: pro ? A.goalProgress(L, t) : null
  };
}
function openDashboard(tab) {
  const { panel, reused, post } = createPanel(ctx, {
    viewType: VIEW, title: 'AlgoTrack', script: 'app.js', initial: { tab: tab || '' },
    onMessage: async (msg) => {
      const p = msg.payload || {};
      if (msg.type === 'ready') post('data', payload());
      else if (msg.type === 'review') reviewOne(p.id, p.ok);
      else if (msg.type === 'log') await logProblem();
      else if (msg.type === 'remove') {
        if (demo) return;
        const e = log.problems.find((x) => x.id === p.id);
        const ok = e && await vscode.window.showWarningMessage(`Remove “${e.title}” from your log?`, { modal: true }, 'Remove');
        if (ok) { log = A.remove(log, p.id); save(); }
      } else if (msg.type === 'update') {
        if (demo) return;
        const i = log.problems.findIndex((x) => x.id === p.id); if (i < 0) return;
        const problems = log.problems.slice(); problems[i] = A.normalize(Object.assign({}, problems[i], p.fields), problems[i].solvedAt);
        log = Object.assign({}, log, { problems }); save();
      } else if (msg.type === 'openSolution') {
        const e = current().problems.find((x) => x.id === p.id); if (!e || !e.file) return;
        const ws = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
        const f = path.isAbsolute(e.file) ? e.file : ws ? path.join(ws.uri.fsPath, e.file) : e.file;
        if (fs.existsSync(f)) vscode.window.showTextDocument(vscode.Uri.file(f)); else vscode.window.showWarningMessage(`Solution file not found: ${e.file}`);
      } else if (msg.type === 'setDemo') { demo = !!p.on; refresh(); }
      else if (msg.type === 'setGoals') await setGoals(p);
      else if (msg.type === 'exportMarkdown') await exportMarkdown();
      else if (msg.type === 'exportCsv') await exportCsv();
      else if (msg.type === 'openLogFile') openLogFile();
    }
  });
  if (!reused) { dash = { post }; panel.onDidDispose(() => { dash = null; }); }
  else { post('data', payload()); if (tab) post('tab', { tab }); }
}

async function setGoals(p) {
  if (demo) { vscode.window.showInformationMessage('Goals are saved to your own log. Leave demo mode first.'); return; }
  let daily = p && p.daily; let weekly = p && p.weekly;
  if (!daily) {
    const d = await vscode.window.showInputBox({ title: 'Daily goal', prompt: 'Problems per day', value: String(log.goals.daily), validateInput: (v) => (/^\d{1,2}$/.test(v) && +v > 0 ? null : '1–99') });
    if (!d) return;
    const w = await vscode.window.showInputBox({ title: 'Weekly goal', prompt: 'Problems per week', value: String(Math.max(+d, log.goals.weekly)), validateInput: (v) => (/^\d{1,3}$/.test(v) && +v > 0 ? null : '1–999') });
    if (!w) return; daily = +d; weekly = +w;
  }
  log = Object.assign({}, log, { goals: { daily: Math.max(1, Math.min(99, +daily)), weekly: Math.max(1, Math.min(999, +weekly)) } }); save();
}
async function exportMarkdown() { await openUntitled(A.toMarkdown(current(), today(), cfg().get('reportName', '') || 'DSA'), 'markdown'); }
async function exportCsv() { await saveText(A.toCsv(current()), 'algotrack-problems.csv', { CSV: ['csv'] }); }
async function openLogFile() {
  if (!fs.existsSync(logPath())) save();
  vscode.window.showTextDocument(vscode.Uri.file(logPath()));
}

function activate(context) {
  ctx = context;
  premium = createPremium(context, require('./lib/tiers'));
  status = vscode.window.createStatusBarItem('algotrack.status', vscode.StatusBarAlignment.Left, 20);
  status.name = 'AlgoTrack'; status.command = 'algotrack.dashboard';
  context.subscriptions.push(status);
  load();
  lens = new Lens();
  const reg = (id, fn) => context.subscriptions.push(vscode.commands.registerCommand(id, fn));
  reg('algotrack.dashboard', () => openDashboard());
  reg('algotrack.log', () => logProblem());
  reg('algotrack.logFromFile', (uri) => logProblem(uri));
  reg('algotrack.reviewOne', reviewOne);
  reg('algotrack.reviewDue', () => openDashboard('revise'));
  reg('algotrack.demo', () => { demo = true; refresh(); openDashboard(); });
  reg('algotrack.exitDemo', () => { demo = false; refresh(); });
  reg('algotrack.openLogFile', openLogFile);
  reg('algotrack.setGoals', premium.guard('goals', () => setGoals()));
  reg('algotrack.exportMarkdown', premium.guard('export', exportMarkdown));
  reg('algotrack.exportCsv', premium.guard('export', exportCsv));
  context.subscriptions.push(
    vscode.languages.registerCodeLensProvider([{ scheme: 'file' }, { scheme: 'untitled' }], lens),
    vscode.workspace.onDidChangeConfiguration((e) => { if (e.affectsConfiguration(SECTION)) { if (e.affectsConfiguration(SECTION + '.logFile')) load(); refresh(); } }),
    premium.onDidChange(() => refresh())
  );
  // midnight rollover for the streak and due counts
  const tick = setInterval(updateStatus, 10 * 60e3); context.subscriptions.push({ dispose: () => clearInterval(tick) });
  updateStatus();
  return { getLog: () => current(), payload };
}
function deactivate() {}
module.exports = { activate, deactivate };
