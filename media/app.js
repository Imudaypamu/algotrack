/* AlgoTrack dashboard */
(function () {
  const { h, clear, fmt, post, on, badge, hero, btn, kpis, card, empty, table, tabs } = UI;
  const app = document.getElementById('app');
  const INIT = window.__INITIAL__ || {};
  let d = null; let tabsApi = null; let wantTab = INIT.tab || '';
  const DIFF_STATUS = { Easy: 'good', Medium: 'warning', Hard: 'critical' };

  on('data', (x) => { d = x; render(); });
  on('tab', (x) => { if (tabsApi) tabsApi.select(x.tab); else wantTab = x.tab; });
  post('ready');

  const locked = (feature, title, text) => card(null, empty('✦', title, text, btn('✦ See Premium', () => post('upgrade', { feature }), { kind: 'primary' })));
  const diffBadge = (v) => badge(DIFF_STATUS[v] || (/^\d/.test(v) ? (+v >= 1800 ? 'critical' : +v >= 1300 ? 'warning' : 'good') : 'info'), v);
  const link = (p) => (p.url ? h('a', { href: '#', onclick: (e) => { e.preventDefault(); post('openUrl', { url: p.url }); } }, p.title) : h('span', null, p.title));

  function render() {
    clear(app);
    const s = d.summary;
    app.appendChild(hero({
      icon: '🧠', title: 'AlgoTrack', subtitle: d.demo ? 'Demo data: explore every view, then switch to your own log' : 'Your DSA practice: streaks, coverage and revision',
      meta: [`🔥 ${s.streak.current}-day streak`, `${s.total} solved`, s.due ? `${s.due} due for revision` : 'nothing due'],
      actions: [
        btn('＋ Log a problem', () => post('log'), { kind: 'primary' }),
        d.demo ? btn('Use my log', () => post('setDemo', { on: false })) : btn('Demo', () => post('setDemo', { on: true }), { title: 'See every view with sample data' }),
        btn('Export ✦', () => post('exportMarkdown'), { title: 'Markdown progress report (Premium)' })
      ]
    }));
    if (!d.demo && !s.total && !s.attempted) {
      app.appendChild(card(null, empty('🧠', 'Log your first problem', 'Put the problem link in the first comment of your solution file (for example “# https://leetcode.com/problems/two-sum/”) and click “Log as solved” above it, or press Ctrl+Alt+L.',
        h('div', { class: 'row' }, btn('＋ Log a problem', () => post('log'), { kind: 'primary' }), btn('Try the demo', () => post('setDemo', { on: true }))))));
      return;
    }
    const goal = d.goals;
    app.appendChild(kpis([
      { label: 'Solved', value: fmt.num(s.total), foot: `${s.week} in the last 7 days` },
      { label: 'Current streak', value: s.streak.current + ' d', foot: s.streak.practicedToday ? 'practised today ✓' : 'practise today to keep it', status: s.streak.practicedToday ? 'good' : 'warning' },
      { label: 'Longest streak', value: s.streak.longest + ' d', foot: `${s.streak.activeDays} active days` },
      { label: 'Due for revision', value: fmt.num(s.due), foot: s.due ? 'spaced repetition' : 'all caught up', status: s.due ? 'warning' : 'good' },
      goal ? { label: 'Today’s goal', value: `${goal.daily.done}/${goal.daily.goal}`, foot: `week ${goal.weekly.done}/${goal.weekly.goal}`, status: goal.daily.done >= goal.daily.goal ? 'good' : '' }
        : { label: 'Avg. time', value: s.avgMinutes ? s.avgMinutes + ' min' : '–', foot: 'per timed problem' }
    ]));
    const host = h('div', { class: 'mt-16' }); app.appendChild(host);
    tabsApi = tabs(host, [
      { id: 'overview', label: 'Overview', render: overview },
      { id: 'revise', label: 'Revise', count: d.due.length, render: revise },
      { id: 'problems', label: 'Problems', count: d.problems.length, render: problems },
      { id: 'insights', label: d.pro || d.demo ? 'Insights' : 'Insights ✦', render: insights },
      { id: 'roadmap', label: d.pro || d.demo ? 'Roadmap' : 'Roadmap ✦', render: roadmap }
    ], { key: 'main', active: wantTab || undefined });
    wantTab = '';
  }

  function overview(el) {
    const s = d.summary; const g = h('div', { class: 'grid' }); el.appendChild(g);
    g.appendChild(card('Practice heatmap (26 weeks)', Charts.heatmap(d.heatmap, { fmt: (v) => v + ' solved', labelWidth: 40, cellHeight: 16, ariaLabel: 'Problems solved per day' }), { span: 12, hint: 'problems solved per day' }));
    g.appendChild(card('Topics', Charts.hbars(s.byTopic, { limit: 16, valueLabel: 'Solved', labelWidth: '150px' }), { span: 6 }));
    g.appendChild(card('Difficulty', Charts.donut(s.byDifficulty.map((x) => ({ label: x.label, value: x.value, color: x.label === 'Easy' ? 'var(--good)' : x.label === 'Medium' ? 'var(--warning)' : x.label === 'Hard' ? 'var(--critical)' : undefined }))), { span: 3 }));
    g.appendChild(card('Platforms', Charts.donut(s.byPlatform), { span: 3 }));
    const untouched = d.topics.filter((t) => !s.byTopic.some((x) => x.label === t));
    if (untouched.length) g.appendChild(card('Topics you have not practised yet', h('div', { class: 'row', style: { flexWrap: 'wrap', gap: '6px' } }, untouched.map((t) => h('span', { class: 'pill' }, t))), { span: 12 }));
  }

  function revise(el) {
    if (!d.due.length) { el.appendChild(card(null, empty('✓', 'Nothing to revise today', 'Problems come back after 1, 3, 7, 14, 30, 60 and 120 days. A “Struggled” answer starts the cycle again.'))); return; }
    el.appendChild(card(`Due for revision (${d.due.length})`, h('div', { class: 'list' }, d.due.map((p) => h('div', { class: 'list-item' },
      h('div', { style: { flex: '1', minWidth: '0' } }, h('div', null, link(p)), h('div', { class: 'subtle' }, `${p.platform} · ${p.topics.join(', ') || 'no topics'} · solved ${p.solvedAt} · due ${p.nextReview} · ${p.reviews.length} review${p.reviews.length === 1 ? '' : 's'}`)),
      diffBadge(p.difficulty),
      p.file ? btn('Open solution', () => post('openSolution', { id: p.id }), { sm: true }) : null,
      btn('👍 Recalled', () => post('review', { id: p.id, ok: true }), { sm: true, kind: 'primary', disabled: d.demo }),
      btn('👎 Struggled', () => post('review', { id: p.id, ok: false }), { sm: true, disabled: d.demo })))), { hint: 'Try each one from memory first, then mark how it went', flush: true }));
  }

  function problems(el) {
    const rows = d.problems.slice().sort((a, b) => (a.solvedAt < b.solvedAt ? 1 : -1));
    el.appendChild(card(null, table(rows, [
      { key: 'title', label: 'Problem', render: (p) => link(p), sortValue: (p) => p.title.toLowerCase() },
      { key: 'platform', label: 'Platform' },
      { key: 'difficulty', label: 'Difficulty', render: (p) => diffBadge(p.difficulty) },
      { key: 'topics', label: 'Topics', fmt: (v) => v.join(', '), sortValue: (p) => p.topics.join(',') },
      { key: 'status', label: 'Status', render: (p) => badge(p.status === 'solved' ? 'good' : p.status === 'revisit' ? 'warning' : 'info', p.status) },
      { key: 'solvedAt', label: 'Date' },
      { key: 'minutes', label: 'Min', num: true, fmt: (v) => (v ? String(v) : '–') },
      { key: 'nextReview', label: 'Next review' },
      { key: 'actions', label: '', render: (p) => h('span', { class: 'row', style: { gap: '4px' } },
        p.file ? btn('Open', () => post('openSolution', { id: p.id }), { sm: true }) : null,
        btn('Notes', () => editNotes(p), { sm: true, disabled: d.demo }),
        btn('✕', () => post('remove', { id: p.id }), { sm: true, title: 'Remove', disabled: d.demo })) }
    ], { placeholder: 'Filter by title, topic, platform…', pageSize: 50, tools: [btn('CSV ✦', () => post('exportCsv'), { sm: true }), d.logFile ? btn('Open JSON', () => post('openLogFile'), { sm: true }) : null] }), { flush: true }));
  }
  function editNotes(p) {
    const ta = h('textarea', { class: 'input', rows: 6, style: { width: '100%' } }); ta.value = p.notes || '';
    const box = card(`Notes · ${p.title}`, h('div', null, ta, h('div', { class: 'row mt-8' }, btn('Save', () => { post('update', { id: p.id, fields: { notes: ta.value } }); box.remove(); }, { kind: 'primary' }), btn('Cancel', () => box.remove()))), { class: 'span-12' });
    app.appendChild(box); ta.focus(); box.scrollIntoView({ block: 'center' });
  }

  function insights(el) {
    if (!d.insights) { el.appendChild(locked('insights', 'Weak-topic insights', 'A strength score for every topic, from how much you practised it, how often you struggled in revision and how long ago you last touched it, plus what to practise next.')); return; }
    const ins = d.insights; const g = h('div', { class: 'grid' }); el.appendChild(g);
    if (d.demo && !d.pro) g.appendChild(card(null, h('div', { class: 'callout' }, '✦ Premium preview with demo data.'), { span: 12 }));
    g.appendChild(card('What to practise next', ins.tips.length ? h('ul', null, ins.tips.map((t) => h('li', null, t))) : empty('✓', 'Balanced practice', 'No weak topics stand out right now.'), { span: 12 }));
    g.appendChild(card('Topic strength (weakest first)', table(ins.topics, [
      { key: 'topic', label: 'Topic' },
      { key: 'strength', label: 'Strength', num: true, bar: { max: 100 }, render: (r) => h('span', { class: 'row', style: { gap: '8px' } }, badge(r.strength < 40 ? 'critical' : r.strength < 70 ? 'warning' : 'good', String(r.strength))) },
      { key: 'solved', label: 'Solved', num: true },
      { key: 'struggled', label: 'Struggled', num: true },
      { key: 'avgMinutes', label: 'Avg min', num: true, fmt: (v) => (v ? String(v) : '–') },
      { key: 'daysSince', label: 'Days since', num: true, fmt: (v) => (v >= 999 ? '–' : String(v)) }
    ], { search: false, sort: { key: 'strength', dir: 'asc' } }), { span: 12, flush: true }));
    if (d.goals) g.appendChild(card('Goals', h('div', null,
      h('div', null, `Today: ${d.goals.daily.done} of ${d.goals.daily.goal} · This week: ${d.goals.weekly.done} of ${d.goals.weekly.goal}`),
      h('div', { class: 'mt-8' }, btn('Change goals', () => post('setGoals'), { sm: true, disabled: d.demo }))), { span: 12 }));
  }

  function roadmap(el) {
    if (!d.roadmap) { el.appendChild(locked('roadmap', 'Pattern roadmap', '20 core interview and contest patterns (two pointers, sliding window, binary search on the answer, monotonic stack, topological sort, 1-D DP…) with progress towards a practice target for each.')); return; }
    const done = d.roadmap.filter((r) => r.pct >= 100).length;
    el.appendChild(card(`Pattern roadmap · ${done} of ${d.roadmap.length} complete`, h('div', { class: 'list' }, d.roadmap.map((r) => h('div', { class: 'list-item' },
      h('div', { style: { flex: '0 0 260px' } }, r.name),
      h('div', { style: { flex: '1', height: '8px', borderRadius: '6px', background: 'var(--surface-2)', overflow: 'hidden' } },
        h('div', { style: { width: r.pct + '%', height: '100%', background: r.pct >= 100 ? 'var(--good)' : 'var(--accent)' } })),
      h('div', { class: 'num', style: { flex: '0 0 70px', textAlign: 'right' } }, `${r.done}/${r.target}`)))), { flush: true, hint: d.demo && !d.pro ? '✦ Premium preview with demo data' : 'targets are a guide, not a rule' }));
  }
})();
