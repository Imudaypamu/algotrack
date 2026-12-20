'use strict';
/** Basic / Premium plan for AlgoTrack (used by lib/premium.js and the dashboard). */
module.exports = {
  id: 'algotrack',
  name: 'AlgoTrack',
  prefix: 'algotrack',
  basic: [
    'Log problems from LeetCode, Codeforces, GFG, AtCoder, CSES and more',
    'CodeLens “Log as solved” on solution files with a problem link',
    'Streaks and a 26-week practice heatmap',
    'Topic, difficulty and platform dashboards',
    'Spaced-revision queue (1 → 3 → 7 → 14 → 30 days)',
    'Problem table with search and notes'
  ],
  premium: [
    { id: 'insights', label: 'Weak-topic insights', detail: 'Strength score per topic from practice volume, struggled reviews and staleness, with what to practise next' },
    { id: 'roadmap', label: 'Pattern roadmap', detail: '20 core interview and contest patterns with progress towards a practice target each' },
    { id: 'goals', label: 'Daily and weekly goals', detail: 'Set targets, see progress in the status bar and on the dashboard' },
    { id: 'export', label: 'Portfolio export', detail: 'Markdown progress report for your GitHub profile, and CSV for spreadsheets' }
  ],
  messages: { exportCsv: 'export', exportMarkdown: 'export', setGoals: 'goals', saveSvg: 'export' }
};
