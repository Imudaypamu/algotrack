'use strict';
/**
 * AlgoTrack core: problem log, streaks, spaced revision, insights and exports.
 * Pure functions (no VS Code API) so everything is unit-tested in Node.
 * Dates are local calendar days as 'YYYY-MM-DD'.
 */

const TOPICS = ['Arrays', 'Strings', 'Hashing', 'Two Pointers', 'Sliding Window', 'Binary Search', 'Sorting', 'Prefix Sum', 'Stack', 'Queue', 'Linked List',
  'Recursion', 'Backtracking', 'Trees', 'BST', 'Heap', 'Graphs', 'BFS', 'DFS', 'Shortest Path', 'Union Find', 'Topological Sort', 'Greedy',
  'Dynamic Programming', 'Bit Manipulation', 'Math', 'Number Theory', 'Trie', 'Segment Tree', 'Intervals', 'Matrix', 'Design', 'Geometry', 'Game Theory'];

/** The pattern roadmap (Premium): the core interview / contest patterns with a practice target each. */
const PATTERNS = [
  { name: 'Hashing & counting', topics: ['Hashing'], target: 12 },
  { name: 'Two pointers', topics: ['Two Pointers'], target: 10 },
  { name: 'Sliding window', topics: ['Sliding Window'], target: 10 },
  { name: 'Prefix sums', topics: ['Prefix Sum'], target: 6 },
  { name: 'Binary search (incl. on answer)', topics: ['Binary Search'], target: 12 },
  { name: 'Stacks & monotonic stack', topics: ['Stack'], target: 10 },
  { name: 'Linked lists', topics: ['Linked List'], target: 8 },
  { name: 'Recursion & backtracking', topics: ['Recursion', 'Backtracking'], target: 10 },
  { name: 'Trees & BST', topics: ['Trees', 'BST'], target: 15 },
  { name: 'Heaps / priority queues', topics: ['Heap'], target: 8 },
  { name: 'Graph traversal (BFS / DFS)', topics: ['Graphs', 'BFS', 'DFS'], target: 12 },
  { name: 'Shortest paths', topics: ['Shortest Path'], target: 6 },
  { name: 'Union-Find', topics: ['Union Find'], target: 5 },
  { name: 'Topological sort', topics: ['Topological Sort'], target: 5 },
  { name: 'Greedy', topics: ['Greedy'], target: 10 },
  { name: 'Intervals', topics: ['Intervals'], target: 6 },
  { name: '1-D dynamic programming', topics: ['Dynamic Programming'], target: 15 },
  { name: 'Bit manipulation', topics: ['Bit Manipulation'], target: 5 },
  { name: 'Tries', topics: ['Trie'], target: 4 },
  { name: 'Math & number theory', topics: ['Math', 'Number Theory'], target: 8 }
];

const INTERVALS = [1, 3, 7, 14, 30, 60, 120];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

const PLATFORMS = [
  [/leetcode\.(com|cn)/i, 'LeetCode'], [/codeforces\.com/i, 'Codeforces'], [/geeksforgeeks\.org/i, 'GeeksforGeeks'], [/hackerrank\.com/i, 'HackerRank'],
  [/atcoder\.jp/i, 'AtCoder'], [/codechef\.com/i, 'CodeChef'], [/interviewbit\.com/i, 'InterviewBit'], [/cses\.fi/i, 'CSES'], [/spoj\.com/i, 'SPOJ'],
  [/hackerearth\.com/i, 'HackerEarth'], [/naukri\.com\/code360|codingninjas\.com/i, 'Code360'], [/kattis\.com/i, 'Kattis']
];

function platformOf(url) {
  for (const [rx, name] of PLATFORMS) if (rx.test(url || '')) return name;
  return url ? 'Other' : 'Offline';
}

const cap = (w) => (w ? w[0].toUpperCase() + w.slice(1) : w);
/** A readable title from a problem URL (best effort, user can edit). */
function titleFromUrl(url) {
  if (!url) return '';
  let u; try { u = new URL(url); } catch (e) { return ''; }
  const parts = u.pathname.split('/').filter(Boolean);
  const host = u.hostname;
  if (/codeforces/.test(host)) {
    // /problemset/problem/1872/B  or  /contest/1872/problem/B
    const n = parts.find((p) => /^\d+$/.test(p)); const letter = parts[parts.length - 1];
    if (n && /^[A-Z]\d?$/i.test(letter)) return `CF ${n}${letter.toUpperCase()}`;
  }
  if (/atcoder/.test(host)) { const t = parts[parts.length - 1]; if (t) return t.toUpperCase().replace(/_/g, ' '); }
  if (/cses/.test(host)) { const n = parts[parts.length - 1]; if (/^\d+$/.test(n)) return 'CSES ' + n; }
  const idx = parts.findIndex((p) => /^(problems?|challenges|practice)$/i.test(p));
  const slug = idx >= 0 && parts[idx + 1] ? parts[idx + 1] : parts[parts.length - 1] || '';
  return slug.replace(/[-_]+/g, ' ').replace(/\s+\d+$/, '').trim().split(' ').map(cap).join(' ');
}

/** Finds a problem link in the first lines of a solution file (any comment style). */
function findProblemUrl(text) {
  const head = String(text || '').split(/\r?\n/).slice(0, 15).join('\n');
  const m = head.match(/https?:\/\/[^\s"'<>)\]]+/);
  if (!m) return '';
  const url = m[0].replace(/[.,;]+$/, '');
  return platformOf(url) === 'Other' && !/problem|challenge|task|contest/i.test(url) ? '' : url;
}

// ------------------------------------------------------------------ dates
const pad = (n) => String(n).padStart(2, '0');
function dayOf(d) { const x = d instanceof Date ? d : new Date(d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; }
function parseDay(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(s, n) { const d = parseDay(s); d.setDate(d.getDate() + n); return dayOf(d); }
function diffDays(a, b) { return Math.round((parseDay(a) - parseDay(b)) / 864e5); }

// ------------------------------------------------------------------ entries
let seq = 0;
function newId() { seq = (seq + 1) % 1e4; return Date.now().toString(36) + seq.toString(36); }

function normalize(e, today) {
  const t = today || dayOf(new Date());
  const url = String(e.url || '').trim();
  const out = {
    id: e.id || newId(),
    title: String(e.title || titleFromUrl(url) || 'Untitled problem').trim().slice(0, 160),
    url,
    platform: e.platform || platformOf(url),
    difficulty: DIFFICULTIES.includes(e.difficulty) ? e.difficulty : (e.difficulty ? String(e.difficulty) : 'Medium'),
    topics: [...new Set((e.topics || []).map(String).filter(Boolean))].slice(0, 8),
    status: ['solved', 'attempted', 'revisit'].includes(e.status) ? e.status : 'solved',
    solvedAt: /^\d{4}-\d{2}-\d{2}$/.test(e.solvedAt || '') ? e.solvedAt : t,
    minutes: Math.max(0, Math.min(1440, Math.round(+e.minutes || 0))),
    language: String(e.language || ''),
    file: String(e.file || ''),
    notes: String(e.notes || '').slice(0, 4000),
    reviews: Array.isArray(e.reviews) ? e.reviews.filter((r) => r && r.at).map((r) => ({ at: r.at, ok: !!r.ok })) : [],
    step: Number.isInteger(e.step) ? Math.max(0, Math.min(INTERVALS.length - 1, e.step)) : 0
  };
  out.nextReview = /^\d{4}-\d{2}-\d{2}$/.test(e.nextReview || '') ? e.nextReview : addDays(out.solvedAt, INTERVALS[out.step]);
  return out;
}

function emptyLog() { return { version: 1, problems: [], goals: { daily: 2, weekly: 10 } }; }
function loadLog(json) {
  let d; try { d = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { d = null; }
  if (!d || !Array.isArray(d.problems)) return emptyLog();
  return { version: 1, problems: d.problems.map((p) => normalize(p, p.solvedAt)), goals: Object.assign({ daily: 2, weekly: 10 }, d.goals || {}) };
}

/** Adds a problem, or updates the existing entry with the same URL (or title when there is no URL). */
function upsert(log, entry, today) {
  const e = normalize(entry, today);
  const key = (p) => (p.url ? p.url.replace(/\/+$/, '').toLowerCase() : 't:' + p.title.toLowerCase());
  const i = log.problems.findIndex((p) => key(p) === key(e));
  const problems = log.problems.slice();
  if (i >= 0) { problems[i] = Object.assign({}, problems[i], entry.id ? e : Object.assign({}, e, { id: problems[i].id, reviews: problems[i].reviews })); }
  else problems.push(e);
  return { log: Object.assign({}, log, { problems }), existed: i >= 0, entry: i >= 0 ? problems[i] : e };
}
function remove(log, id) { return Object.assign({}, log, { problems: log.problems.filter((p) => p.id !== id) }); }

/** Spaced revision: recalled → next interval; struggled → back to 1 day and marked for revisit. */
function review(entry, ok, today) {
  const step = ok ? Math.min(INTERVALS.length - 1, entry.step + 1) : 0;
  return Object.assign({}, entry, {
    step, nextReview: addDays(today, INTERVALS[step]),
    reviews: entry.reviews.concat([{ at: today, ok: !!ok }]),
    status: ok ? (entry.status === 'revisit' ? 'solved' : entry.status) : 'revisit'
  });
}
function due(log, today) {
  return log.problems.filter((p) => p.status !== 'attempted' && p.nextReview <= today).sort((a, b) => (a.nextReview < b.nextReview ? -1 : 1));
}

// ------------------------------------------------------------------ stats
function activeDays(log) {
  const set = new Set();
  log.problems.forEach((p) => { set.add(p.solvedAt); p.reviews.forEach((r) => set.add(r.at)); });
  return set;
}
function streaks(log, today) {
  const days = [...activeDays(log)].sort();
  let longest = 0; let run = 0; let prev = null;
  for (const d of days) { run = prev && diffDays(d, prev) === 1 ? run + 1 : 1; longest = Math.max(longest, run); prev = d; }
  const set = new Set(days);
  let current = 0; let cur = set.has(today) ? today : addDays(today, -1);
  while (set.has(cur)) { current++; cur = addDays(cur, -1); }
  return { current, longest, activeDays: days.length, practicedToday: set.has(today) };
}
/** Weekday × week grid of solved counts for the last `weeks` weeks (columns oldest → newest). */
function heatmap(log, today, weeks) {
  const W = weeks || 26;
  const counts = {};
  log.problems.forEach((p) => { if (p.status !== 'attempted') counts[p.solvedAt] = (counts[p.solvedAt] || 0) + 1; });
  const t = parseDay(today); const dow = (t.getDay() + 6) % 7; // Monday = 0
  const start = addDays(today, -dow - (W - 1) * 7);
  const rows = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const cols = []; const values = rows.map(() => []);
  for (let w = 0; w < W; w++) {
    const monday = addDays(start, w * 7);
    cols.push(monday.slice(5));
    for (let r = 0; r < 7; r++) { const d = addDays(monday, r); values[r].push(d > today ? 0 : counts[d] || 0); }
  }
  return { rows, cols, values };
}
function countBy(list, fn) {
  const m = new Map();
  list.forEach((x) => [].concat(fn(x)).forEach((k) => { if (k) m.set(k, (m.get(k) || 0) + 1); }));
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value || (a.label < b.label ? -1 : 1));
}
function summary(log, today) {
  const solved = log.problems.filter((p) => p.status !== 'attempted');
  const week = solved.filter((p) => diffDays(today, p.solvedAt) < 7 && diffDays(today, p.solvedAt) >= 0).length;
  const todayN = solved.filter((p) => p.solvedAt === today).length;
  const timed = solved.filter((p) => p.minutes > 0);
  return {
    total: solved.length, attempted: log.problems.length - solved.length, week, today: todayN,
    due: due(log, today).length, avgMinutes: timed.length ? Math.round(timed.reduce((a, p) => a + p.minutes, 0) / timed.length) : 0,
    streak: streaks(log, today), byTopic: countBy(solved, (p) => p.topics), byDifficulty: countBy(solved, (p) => p.difficulty),
    byPlatform: countBy(solved, (p) => p.platform), goals: log.goals
  };
}

// ------------------------------------------------------------------ Premium: insights, roadmap, exports
/** Weak topics: little practice, many struggled reviews, or slow solves. */
function insights(log, today) {
  const solved = log.problems.filter((p) => p.status !== 'attempted');
  const stats = new Map();
  for (const p of solved) {
    for (const t of p.topics) {
      const s = stats.get(t) || { topic: t, solved: 0, struggled: 0, reviews: 0, minutes: 0, timed: 0, last: '' };
      s.solved++; s.reviews += p.reviews.length; s.struggled += p.reviews.filter((r) => !r.ok).length + (p.status === 'revisit' ? 1 : 0);
      if (p.minutes) { s.minutes += p.minutes; s.timed++; }
      if (p.solvedAt > s.last) s.last = p.solvedAt;
      stats.set(t, s);
    }
  }
  const rows = [...stats.values()].map((s) => {
    const struggleRate = s.struggled / Math.max(1, s.reviews + (s.struggled && !s.reviews ? 1 : 0));
    const stale = s.last ? diffDays(today, s.last) : 999;
    const score = Math.round(100 * Math.min(1, s.solved / 8) * (1 - 0.6 * Math.min(1, struggleRate)) * (stale > 30 ? 0.8 : 1));
    return Object.assign(s, { struggleRate: +struggleRate.toFixed(2), daysSince: stale, avgMinutes: s.timed ? Math.round(s.minutes / s.timed) : 0, strength: score });
  }).sort((a, b) => a.strength - b.strength);
  const untouched = PATTERNS.filter((p) => !p.topics.some((t) => stats.has(t))).map((p) => p.name);
  const tips = [];
  rows.filter((r) => r.strength < 50).slice(0, 3).forEach((r) => tips.push(`Practise ${r.topic}: ${r.solved} solved${r.struggled ? `, ${r.struggled} struggled review${r.struggled > 1 ? 's' : ''}` : ''}${r.daysSince > 30 ? `, last touched ${r.daysSince} days ago` : ''}.`));
  if (untouched.length) tips.push(`Not started yet: ${untouched.slice(0, 4).join(', ')}${untouched.length > 4 ? '…' : ''}.`);
  const hard = solved.filter((p) => p.difficulty === 'Hard').length;
  if (solved.length >= 20 && hard / solved.length < 0.1) tips.push('Less than 10% of your problems are Hard. Add one Hard problem a week.');
  return { topics: rows, untouched, tips };
}
function roadmap(log) {
  const solved = log.problems.filter((p) => p.status !== 'attempted');
  return PATTERNS.map((p) => {
    const n = solved.filter((x) => x.topics.some((t) => p.topics.includes(t))).length;
    return { name: p.name, done: n, target: p.target, pct: Math.min(100, Math.round((n / p.target) * 100)) };
  });
}
function goalProgress(log, today) {
  const s = summary(log, today);
  return { daily: { done: s.today, goal: log.goals.daily }, weekly: { done: s.week, goal: log.goals.weekly } };
}
const csvCell = (v) => { const t = String(v === undefined || v === null ? '' : v); return /[",\n\r]/.test(t) || /^[=+\-@]/.test(t) ? '"' + (/^[=+\-@]/.test(t) ? "'" : '') + t.replace(/"/g, '""') + '"' : t; };
function toCsv(log) {
  const head = ['Title', 'URL', 'Platform', 'Difficulty', 'Topics', 'Status', 'Solved on', 'Minutes', 'Language', 'Reviews', 'Next review', 'Notes'];
  const rows = log.problems.map((p) => [p.title, p.url, p.platform, p.difficulty, p.topics.join('; '), p.status, p.solvedAt, p.minutes || '', p.language, p.reviews.length, p.nextReview, p.notes]);
  return [head].concat(rows).map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
function toMarkdown(log, today, name) {
  const s = summary(log, today); const L = [];
  L.push(`# ${name || 'DSA'} practice report`, '', `_Generated ${today} with AlgoTrack_`, '');
  L.push('| Metric | Value |', '|---|---|', `| Problems solved | **${s.total}** |`, `| Current streak | ${s.streak.current} days |`, `| Longest streak | ${s.streak.longest} days |`, `| Active days | ${s.streak.activeDays} |`, `| Solved in the last 7 days | ${s.week} |`, '');
  L.push('## By difficulty', '', s.byDifficulty.map((d) => `- ${d.label}: ${d.value}`).join('\n') || '- none', '');
  L.push('## By topic', '', '| Topic | Solved |', '|---|---|', ...s.byTopic.map((t) => `| ${t.label} | ${t.value} |`), '');
  L.push('## Pattern roadmap', '', '| Pattern | Progress |', '|---|---|', ...roadmap(log).map((r) => `| ${r.name} | ${r.done}/${r.target} (${r.pct}%) |`), '');
  L.push('## Recent problems', '', ...log.problems.slice().sort((a, b) => (a.solvedAt < b.solvedAt ? 1 : -1)).slice(0, 30).map((p) => `- ${p.solvedAt} · ${p.url ? `[${p.title}](${p.url})` : p.title} · ${p.platform} · ${p.difficulty}${p.topics.length ? ' · ' + p.topics.join(', ') : ''}`));
  return L.join('\n') + '\n';
}

/** A realistic sample log for the demo (relative to today). */
function demoLog(today) {
  const t = today || dayOf(new Date());
  const P = [
    ['Two Sum', 'https://leetcode.com/problems/two-sum/', 'Easy', ['Arrays', 'Hashing'], 0, 12, [true, true]],
    ['Longest Substring Without Repeating Characters', 'https://leetcode.com/problems/longest-substring-without-repeating-characters/', 'Medium', ['Strings', 'Sliding Window'], 1, 28, [true]],
    ['Binary Search', 'https://leetcode.com/problems/binary-search/', 'Easy', ['Binary Search'], 2, 8, []],
    ['Koko Eating Bananas', 'https://leetcode.com/problems/koko-eating-bananas/', 'Medium', ['Binary Search'], 3, 35, [false]],
    ['Valid Parentheses', 'https://leetcode.com/problems/valid-parentheses/', 'Easy', ['Stack', 'Strings'], 3, 10, [true]],
    ['Daily Temperatures', 'https://leetcode.com/problems/daily-temperatures/', 'Medium', ['Stack'], 5, 25, [false]],
    ['Number of Islands', 'https://leetcode.com/problems/number-of-islands/', 'Medium', ['Graphs', 'DFS', 'BFS'], 6, 22, [true]],
    ['Course Schedule', 'https://leetcode.com/problems/course-schedule/', 'Medium', ['Graphs', 'Topological Sort'], 8, 40, []],
    ['Climbing Stairs', 'https://leetcode.com/problems/climbing-stairs/', 'Easy', ['Dynamic Programming'], 9, 9, [true, true]],
    ['Coin Change', 'https://leetcode.com/problems/coin-change/', 'Medium', ['Dynamic Programming'], 10, 45, [false, true]],
    ['CF 1872B', 'https://codeforces.com/problemset/problem/1872/B', '1100', ['Math', 'Greedy'], 12, 30, []],
    ['CF 1850D', 'https://codeforces.com/problemset/problem/1850/D', '1200', ['Sorting', 'Greedy'], 13, 26, [true]],
    ['Merge Intervals', 'https://leetcode.com/problems/merge-intervals/', 'Medium', ['Intervals', 'Sorting'], 15, 20, []],
    ['Kth Largest Element in an Array', 'https://leetcode.com/problems/kth-largest-element-in-an-array/', 'Medium', ['Heap', 'Sorting'], 16, 18, [true]],
    ['Lowest Common Ancestor of a BST', 'https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/', 'Medium', ['Trees', 'BST'], 18, 15, [true]],
    ['Median of Two Sorted Arrays', 'https://leetcode.com/problems/median-of-two-sorted-arrays/', 'Hard', ['Binary Search', 'Arrays'], 20, 75, [false]],
    ['Subsets', 'https://leetcode.com/problems/subsets/', 'Medium', ['Backtracking', 'Recursion'], 22, 24, []],
    ['Reverse Linked List', 'https://leetcode.com/problems/reverse-linked-list/', 'Easy', ['Linked List'], 24, 7, [true, true, true]],
    ['Dijkstra (CSES Shortest Routes I)', 'https://cses.fi/problemset/task/1671', 'Medium', ['Graphs', 'Shortest Path'], 27, 50, []],
    ['Container With Most Water', 'https://leetcode.com/problems/container-with-most-water/', 'Medium', ['Two Pointers', 'Arrays'], 30, 16, [true]],
    ['Top K Frequent Elements', 'https://leetcode.com/problems/top-k-frequent-elements/', 'Medium', ['Hashing', 'Heap'], 33, 21, []],
    ['Word Search', 'https://leetcode.com/problems/word-search/', 'Medium', ['Backtracking', 'Matrix'], 37, 38, [false]],
    ['Single Number', 'https://leetcode.com/problems/single-number/', 'Easy', ['Bit Manipulation'], 41, 6, [true]],
    ['Attempted: Trapping Rain Water', 'https://leetcode.com/problems/trapping-rain-water/', 'Hard', ['Two Pointers', 'Stack'], 2, 60, []]
  ];
  let log = emptyLog();
  P.forEach(([title, url, difficulty, topics, ago, minutes, revs], i) => {
    const solvedAt = addDays(t, -ago);
    let e = normalize({ id: 'demo' + i, title: title.replace('Attempted: ', ''), url, difficulty, topics, solvedAt, minutes, language: i % 3 ? 'Python' : 'C++', status: title.startsWith('Attempted') ? 'attempted' : 'solved' }, t);
    revs.forEach((ok, k) => { e = review(e, ok, addDays(solvedAt, INTERVALS[Math.min(k, 2)] + k)); });
    log.problems.push(e);
  });
  // a little extra history for the heatmap
  for (let k = 45; k < 150; k += 3) log.problems.push(normalize({ id: 'h' + k, title: 'Practice ' + k, difficulty: k % 4 ? 'Easy' : 'Medium', topics: [TOPICS[k % 12]], solvedAt: addDays(t, -k), status: 'solved' }, t));
  return log;
}

module.exports = {
  TOPICS, PATTERNS, INTERVALS, DIFFICULTIES, platformOf, titleFromUrl, findProblemUrl, dayOf, addDays, diffDays,
  normalize, emptyLog, loadLog, upsert, remove, review, due, streaks, heatmap, summary, insights, roadmap, goalProgress, toCsv, toMarkdown, demoLog
};
