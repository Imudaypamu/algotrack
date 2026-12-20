# AlgoTrack: DSA Practice Tracker

> Your data-structures-and-algorithms practice, tracked where you write the code: streaks, topic coverage and spaced-repetition revision for LeetCode, Codeforces, GeeksforGeeks, AtCoder, CSES and more.

**© 2026 Imudaypamu** · Source: [github.com/Imudaypamu/algotrack](https://github.com/Imudaypamu/algotrack) · MIT licence

Placement and contest prep is a long game. Solving 300 problems helps far less if you forget 200 of them. AlgoTrack logs each solution, brings it back for revision at the right time, and shows where your practice is thin.

## How it works

1. Put the problem link in the first comment of your solution file:
   ```python
   # https://leetcode.com/problems/two-sum/
   ```
2. Click **✓ Log as solved in AlgoTrack** above it (or press **Ctrl+Alt+L**). Pick the difficulty and topics, say how it went, and optionally add the minutes spent.
3. The problem comes back for revision after **1, 3, 7, 14, 30, 60 and 120 days**. When one is due, the CodeLens shows **👍 Recalled it** and **👎 Struggled**. A struggled answer starts the cycle again.
4. The status bar shows your streak and how many revisions are due: `🔥 12 · 3 due`.

## Dashboard

- **Overview:** a 26-week practice heatmap, problems by topic, difficulty and platform, and the topics you have not touched yet.
- **Revise:** today's revision queue, with *Open solution*, *Recalled* and *Struggled* buttons.
- **Problems:** a searchable, sortable table with notes, status, time spent and next review date.
- **Insights ✦** and **Roadmap ✦:** see Premium below.

Run **AlgoTrack: Open Demo Dashboard** to explore every view with sample data.

## Where your data lives

By default the log is a JSON file in VS Code's private storage. Set `algotrack.logFile` to a workspace-relative path such as `.algotrack/log.json` to keep your progress inside your solutions repo and version it with git. Nothing is sent anywhere.

| Setting | Default | Description |
|---|---|---|
| `algotrack.logFile` | *(private storage)* | Where the log is saved |
| `algotrack.codeLens` | `true` | Show log and review buttons on solution files |
| `algotrack.showStatusBar` | `true` | Show the streak and due count |
| `algotrack.reportName` | | Name used in the exported report |

Supported platforms are detected from the link: LeetCode, Codeforces, GeeksforGeeks, HackerRank, AtCoder, CodeChef, InterviewBit, CSES, SPOJ, HackerEarth, Code360 and Kattis. Codeforces and AtCoder problems can use rating-style difficulties (800–2200+).

<!-- plans:start -->
## Basic & Premium

**Basic is free.** Premium unlocks the power tools and supports development. Run **AlgoTrack: Basic & Premium…** to compare plans, buy, or enter a licence key.

| Feature | Basic | Premium |
|---|:-:|:-:|
| Log problems from 12 platforms, CodeLens on solution files | ✓ | ✓ |
| Streaks and 26-week heatmap | ✓ | ✓ |
| Topic, difficulty and platform dashboards | ✓ | ✓ |
| Spaced-revision queue | ✓ | ✓ |
| Problem table with notes | ✓ | ✓ |
| **Weak-topic insights**: a strength score per topic and what to practise next |  | ✦ |
| **Pattern roadmap**: 20 core patterns with practice targets |  | ✦ |
| **Daily and weekly goals** in the status bar and dashboard |  | ✦ |
| **Portfolio export**: Markdown progress report and CSV |  | ✦ |

- Buy **AlgoTrack Premium**, or **All-Access Pro**, which unlocks Premium in every extension in this collection with one key.
- Keys are sold through Lemon Squeezy or Gumroad. The key is kept in VS Code's secure storage, checked about once a week, and keeps working offline for up to 30 days.
- No account and no telemetry. The only network call is the licence check to the store you bought from.
<!-- plans:end -->

<!-- common:start -->
## Installation

**From a release (recommended)**

1. Download `algotrack-x.y.z.vsix` from the [Releases](https://github.com/Imudaypamu/algotrack/releases) page.
2. In VS Code, open the Extensions view → `⋯` menu → **Install from VSIX…** and pick the file.
   Or from a terminal: `code --install-extension algotrack-1.0.0.vsix`

**From source**

```bash
git clone https://github.com/Imudaypamu/algotrack.git
cd algotrack
code .        # then press F5 to launch an Extension Development Host
```

The extension is written in plain JavaScript with **zero runtime dependencies**. There's no `npm install` and no build step.

## Development

| Task | Command |
|---|---|
| Run unit tests | `node test/run.js` (or `npm test`) |
| Debug the extension | Open the folder in VS Code and press **F5** |
| Build a `.vsix` | `npx @vscode/vsce package` |
| Publish to the Marketplace | `npx @vscode/vsce publish` (requires a publisher + PAT) |

Project layout:

```
extension.js      # activation, commands, providers
lib/              # analysis engine (unit-tested, no VS Code dependency) + webview helper
media/            # dashboard UI: app.js, ui.css and charts.js (self-contained SVG charts, no CDN)
samples/          # example inputs to try the extension instantly
test/             # zero-dependency unit tests
```

## Branching model

| Branch | Purpose |
|---|---|
| `main` | Stable, released code. Every commit is tagged and shippable. |
| `develop` | Integration branch. Feature branches merge here first. |
| `release` | Release staging: version bumps, changelog and final QA before merging into `main`. |

Workflow: `feature/*` → `develop` → `release` → `main` (tagged `vX.Y.Z`).

## License

[MIT](LICENSE) · © 2026 Imudaypamu · Source: [github.com/Imudaypamu/algotrack](https://github.com/Imudaypamu/algotrack)
<!-- common:end -->
