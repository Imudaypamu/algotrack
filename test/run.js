'use strict';
const { test, run, assert } = require('./harness');
const A = require('../lib/algo');
const tiers = require('../lib/tiers');

const T = '2026-12-20';

test('platform and title from URLs', () => {
  assert.strictEqual(A.platformOf('https://leetcode.com/problems/two-sum/'), 'LeetCode');
  assert.strictEqual(A.platformOf('https://www.geeksforgeeks.org/problems/x/1'), 'GeeksforGeeks');
  assert.strictEqual(A.platformOf(''), 'Offline');
  assert.strictEqual(A.titleFromUrl('https://leetcode.com/problems/longest-common-prefix/description/'), 'Longest Common Prefix');
  assert.strictEqual(A.titleFromUrl('https://codeforces.com/problemset/problem/1872/B'), 'CF 1872B');
  assert.strictEqual(A.titleFromUrl('https://codeforces.com/contest/1850/problem/D'), 'CF 1850D');
  assert.strictEqual(A.titleFromUrl('https://cses.fi/problemset/task/1671'), 'CSES 1671');
  assert.strictEqual(A.titleFromUrl('https://atcoder.jp/contests/abc300/tasks/abc300_c'), 'ABC300 C');
  assert.strictEqual(A.titleFromUrl('not a url'), '');
});

test('finds the problem link in a solution header', () => {
  assert.strictEqual(A.findProblemUrl('# https://leetcode.com/problems/two-sum/\nclass Solution: pass'), 'https://leetcode.com/problems/two-sum/');
  assert.strictEqual(A.findProblemUrl('// Problem: https://codeforces.com/contest/1850/problem/D.\nint main(){}'), 'https://codeforces.com/contest/1850/problem/D');
  assert.strictEqual(A.findProblemUrl('# docs: https://example.com/blog\n'), '');
  assert.strictEqual(A.findProblemUrl('\n'.repeat(20) + '# https://leetcode.com/problems/x/'), '');
});

test('dates: add, diff, local day', () => {
  assert.strictEqual(A.addDays('2026-12-31', 1), '2027-01-01');
  assert.strictEqual(A.addDays('2024-03-01', -1), '2024-02-29');
  assert.strictEqual(A.diffDays('2026-12-20', '2026-12-01'), 19);
  assert.strictEqual(A.dayOf(new Date(2026, 0, 5)), '2026-01-05');
});

test('upsert adds, de-duplicates by URL and keeps review history', () => {
  let log = A.emptyLog();
  let r = A.upsert(log, { url: 'https://leetcode.com/problems/two-sum/', topics: ['Arrays', 'Arrays', 'Hashing'], difficulty: 'Easy' }, T);
  assert.strictEqual(r.existed, false); assert.strictEqual(r.entry.title, 'Two Sum'); assert.deepStrictEqual(r.entry.topics, ['Arrays', 'Hashing']);
  assert.strictEqual(r.entry.nextReview, '2026-12-21');
  log = r.log; log.problems[0] = A.review(log.problems[0], true, '2026-12-21');
  r = A.upsert(log, { url: 'https://leetcode.com/problems/two-sum', minutes: 9, difficulty: 'Easy' }, '2026-12-22');
  assert.strictEqual(r.existed, true); assert.strictEqual(r.log.problems.length, 1); assert.strictEqual(r.log.problems[0].reviews.length, 1); assert.strictEqual(r.log.problems[0].minutes, 9);
});

test('normalize clamps and validates', () => {
  const e = A.normalize({ title: '  X ', minutes: 99999, status: 'weird', solvedAt: 'bad', step: 99 }, T);
  assert.strictEqual(e.title, 'X'); assert.strictEqual(e.minutes, 1440); assert.strictEqual(e.status, 'solved'); assert.strictEqual(e.solvedAt, T); assert.strictEqual(e.step, A.INTERVALS.length - 1);
  assert.deepStrictEqual(A.loadLog('not json'), A.emptyLog());
});

test('spaced revision: recalled moves forward, struggled resets', () => {
  let e = A.normalize({ title: 'P', solvedAt: '2026-12-01' }, T);
  e = A.review(e, true, '2026-12-02'); assert.strictEqual(e.step, 1); assert.strictEqual(e.nextReview, '2026-12-05');
  e = A.review(e, true, '2026-12-05'); assert.strictEqual(e.nextReview, '2026-12-12');
  e = A.review(e, false, '2026-12-12'); assert.strictEqual(e.step, 0); assert.strictEqual(e.nextReview, '2026-12-13'); assert.strictEqual(e.status, 'revisit');
  e = A.review(e, true, '2026-12-13'); assert.strictEqual(e.status, 'solved');
  const log = { problems: [e, A.normalize({ title: 'Q', solvedAt: '2026-12-19' }, T), A.normalize({ title: 'R', solvedAt: '2026-12-18', status: 'attempted' }, T)] };
  assert.deepStrictEqual(A.due(log, T).map((p) => p.title), ['P', 'Q'], 'oldest due first; attempted excluded');
});

test('streaks count consecutive active days including reviews', () => {
  const log = { problems: [
    A.normalize({ title: 'a', solvedAt: '2026-12-20' }), A.normalize({ title: 'b', solvedAt: '2026-12-19' }),
    Object.assign(A.normalize({ title: 'c', solvedAt: '2026-12-10' }), { reviews: [{ at: '2026-12-18', ok: true }] }),
    A.normalize({ title: 'd', solvedAt: '2026-12-01' }), A.normalize({ title: 'e', solvedAt: '2026-12-02' }), A.normalize({ title: 'f', solvedAt: '2026-12-03' }), A.normalize({ title: 'g', solvedAt: '2026-12-04' })
  ] };
  const s = A.streaks(log, T);
  assert.strictEqual(s.current, 3); assert.strictEqual(s.longest, 4); assert.strictEqual(s.practicedToday, true);
  assert.strictEqual(A.streaks(log, '2026-12-21').current, 3, 'yesterday still counts');
  assert.strictEqual(A.streaks(log, '2026-12-23').current, 0);
});

test('heatmap grid is 7 x weeks and ends this week', () => {
  const log = { problems: [A.normalize({ title: 'a', solvedAt: T }), A.normalize({ title: 'b', solvedAt: T }), A.normalize({ title: 'c', solvedAt: '2026-12-14' })] };
  const h = A.heatmap(log, T, 4);
  assert.strictEqual(h.rows.length, 7); assert.strictEqual(h.cols.length, 4); assert.strictEqual(h.values[0].length, 4);
  assert.strictEqual(h.values[6][3], 2, 'Sunday 20 Dec is the last cell'); assert.strictEqual(h.values[0][3], 1, 'Monday 14 Dec');
});

test('summary, insights, roadmap and goals on the demo log', () => {
  const log = A.demoLog(T); const s = A.summary(log, T);
  assert.ok(s.total > 40); assert.strictEqual(s.attempted, 1); assert.ok(s.byTopic.length > 10); assert.ok(s.streak.current >= 1);
  const ins = A.insights(log, T);
  assert.ok(ins.topics.length > 10); assert.ok(ins.topics[0].strength <= ins.topics[ins.topics.length - 1].strength); assert.ok(ins.tips.length >= 1);
  const rm = A.roadmap(log); assert.strictEqual(rm.length, A.PATTERNS.length); assert.ok(rm.every((r) => r.pct >= 0 && r.pct <= 100));
  const g = A.goalProgress(log, T); assert.strictEqual(g.daily.goal, 2); assert.ok(g.daily.done >= 1);
});

test('CSV export escapes and neutralises formulas', () => {
  const log = { problems: [A.normalize({ title: '=HYPERLINK("x")', notes: 'a, "b"\nc', topics: ['Arrays'] }, T)] };
  const csv = A.toCsv(log);
  assert.ok(csv.startsWith('Title,URL,Platform'));
  assert.ok(csv.includes('"\'=HYPERLINK(""x"")"'), csv);
  assert.ok(csv.includes('"a, ""b""\nc"'));
});

test('Markdown report has the key sections', () => {
  const md = A.toMarkdown(A.demoLog(T), T, 'My');
  ['# My practice report', '## By topic', '## Pattern roadmap', '## Recent problems', '[Two Sum](https://leetcode.com/problems/two-sum/)'].forEach((x) => assert.ok(md.includes(x), x));
});

test('tiers: every Premium feature has an id, label and detail', () => {
  assert.strictEqual(tiers.prefix, 'algotrack');
  assert.ok(tiers.basic.length >= 4);
  tiers.premium.forEach((f) => assert.ok(f.id && f.label && f.detail));
  Object.values(tiers.messages).forEach((id) => assert.ok(tiers.premium.some((f) => f.id === id), id));
});

run();
