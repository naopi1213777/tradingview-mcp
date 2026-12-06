# TradingView MCP Bridge

Personal AI assistant for your TradingView Desktop charts. Connects Claude Code to your locally running TradingView app via Chrome DevTools Protocol for AI-assisted chart analysis, Pine Script development, and workflow automation.

> [!WARNING]
> **This tool is not affiliated with, endorsed by, or associated with TradingView Inc.** It interacts with your locally running TradingView Desktop application via Chrome DevTools Protocol. Review the [Disclaimer](#disclaimer) before use.

> [!IMPORTANT]
> **Requires a valid TradingView subscription.** This tool does not bypass or circumvent any TradingView paywall or access control. It reads from and controls the TradingView Desktop app already running on your machine.

> [!NOTE]
> **The bridge runs locally; disclosure depends on the caller and operation.** Tool results can reach your configured AI provider, and page operations can make authenticated TradingView or other network requests. See [Security](SECURITY.md) and the [current architecture](docs/architecture.md).

> [!CAUTION]
> This tool accesses undocumented internal TradingView APIs via the Electron debug interface. These can change or break without notice in any TradingView update. Pin your TradingView Desktop version if stability matters to you.

## How It Works

The MCP server uses stdio and controls the locally running TradingView Desktop app through Chrome DevTools Protocol (CDP). It does not patch the installed app. The authenticated page still communicates with TradingView, and chart, Pine, alert, replay, layout and arbitrary JavaScript operations can change account or saved state. Local transport is not a read-only or security boundary.

CDP requires the app's `--remote-debugging-port=9222` flag. The guarded launcher can supply that flag; choose the launch or reuse deliberately.

## What This Tool Does Not Do

- Provide an isolated, read-only sandbox or a guarantee that data stays local
- Work without a valid TradingView subscription and installed Desktop app
- Bypass any TradingView paywall or access restriction
- Authorize trading or account changes on the caller's behalf; powerful page operations require deliberate trusted use
- Work if TradingView changes their internal Electron structure

## Research Context

This project explores an open research question: **how can LLM-based agents interact with professional trading interfaces to support human decision-making?**

Specifically it investigates:

- How structured tool APIs (MCP) can bridge LLMs and stateful desktop financial applications
- What latency, context, and reliability constraints emerge when an agent operates on live chart data
- How agents handle ambiguous financial UI state (e.g. interpreting Pine Script output, reading indicator tables)
- Whether natural language is an effective interface for chart navigation and Pine Script development
- The failure modes of LLM agents operating in real-time data environments

This is not a trading bot. It is an interface layer that makes a trading application legible to an LLM agent, allowing researchers and developers to study human-AI collaboration in financial workflows.

See [RESEARCH.md](RESEARCH.md) for open questions, findings, and related work.

## Prerequisites

- **TradingView Desktop app** (paid subscription required for real-time data)
- **Node.js 18.14.1+** (development linting has a higher Node requirement; see [dependency verification](docs/dependency-verification.md))
- **Claude Code** with MCP support (for MCP tools) or any terminal (for CLI)
- **macOS, Windows, or Linux**

## What It Does

Gives your AI assistant eyes and hands on your own chart:

- **Pine Script development** — write, inject, compile, debug, and iterate on scripts with AI assistance
- **Chart navigation** — change symbols, timeframes, zoom to dates, add/remove indicators
- **Visual analysis** — read your chart's indicator values, price levels, and annotations
- **Draw on charts** — trend lines, horizontal lines, rectangles, text annotations
- **Manage alerts** — create, list, and delete price alerts
- **Replay practice** — step through historical bars, practice entries/exits
- **Screenshots** — capture chart state for AI visual analysis
- **Multi-pane layouts** — set up 2x2, 3x1, etc. grids with different symbols per pane
- **Monitor your chart** — stream JSONL from your locally running chart for local monitoring scripts
- **CLI access** — every MCP tool is also a `tv` CLI command, pipe-friendly with JSON output
- **Launch TradingView** — auto-detect and launch with debug mode from any platform

## Install with Claude Code

For this fork, keep the existing canonical deployment:

> Use this fork's reviewed `main` and committed lock (`npm ci --ignore-scripts`). Keep an existing registration pointed at its canonical `src/server.js`; restart only the affected MCP client through its owner. Use `tv_launch` with `kill_existing:false`, then `tv_health_check`. Configuration, authentication and restart decisions remain with the operator.

Or follow the manual steps below.

## Quick Start

### 1. Install

```bash
git clone https://github.com/naopi1213777/tradingview-mcp.git
cd tradingview-mcp
npm ci --ignore-scripts
```

### 2. Launch TradingView with CDP

TradingView Desktop must be running with Chrome DevTools Protocol enabled on port 9222.

Use the MCP tool with explicit non-killing options:

```json
{"port":9222,"kill_existing":false}
```

Or use the same launcher through `node src/cli/index.js launch`. A running
non-debug instance is a conflict: let its owner close it normally after checking
unsaved state. A reused debug endpoint is reported as reuse, not a new spawn.
Check `success` and `cdp_ready`, not just a PID or CLI exit status.

The legacy `scripts/launch_tv_debug*` wrappers still terminate existing app
processes and do not provide the same guarded behavior. They are not the
recommended startup path. Manual startup remains available with the installed
app's `--remote-debugging-port=9222` option; preserve the existing user profile.

### 3. Add to Claude Code

Add to your Claude Code MCP config (`~/.claude/.mcp.json` or project `.mcp.json`):

```json
{
  "mcpServers": {
    "tradingview": {
      "command": "node",
      "args": ["/path/to/tradingview-mcp/src/server.js"]
    }
  }
}
```

Replace `/path/to/tradingview-mcp` with your actual path.

### 4. Verify

Ask Claude: *"Use tv_health_check to verify TradingView is connected"*

## CLI

Every MCP tool is also accessible as a `tv` CLI command. All output is JSON for piping with `jq`.

```bash
# Install globally (optional)
npm link

# Or run directly
node src/cli/index.js <command>
```

### Quick Examples

```bash
tv status                          # check connection
tv quote                           # current price
tv symbol AAPL                     # change symbol
tv ohlcv --summary                 # price summary
tv screenshot -r chart             # capture chart
tv pine compile                    # compile Pine Script
tv pane layout 2x2                 # 4-chart grid
tv pane symbol 1 ES1!              # set pane symbol
tv stream quote | jq '.close'      # monitor price changes
```

### All Commands

```
tv status / launch / state / symbol / timeframe / type / info / search
tv quote / ohlcv / values
tv data lines/labels/tables/boxes/strategy/trades/equity/depth/indicator
tv pine get/set/compile/analyze/check/save/new/open/list/errors/console
tv draw shape/list/get/remove/clear
tv alert list/create/delete
tv watchlist get/add
tv indicator add/remove/toggle/set/get
tv layout list/switch
tv pane list/layout/focus/symbol
tv tab list/new/close/switch
tv replay start/step/stop/status/autoplay/trade
tv stream quote/bars/values/lines/labels/tables/all
tv ui click/keyboard/hover/scroll/find/eval/type/panel/fullscreen/mouse
tv screenshot / discover / ui-state / range / scroll
```

## Streaming

The `tv stream` commands poll your locally running TradingView Desktop instance at regular intervals via Chrome DevTools Protocol on localhost.

The bridge reads through local CDP. The page retains its normal network access, and piping or returning output to an AI client can disclose the requested data.

> [!WARNING]
> Programmatic consumption of TradingView data may conflict with their Terms of Use regardless of the data source. You are solely responsible for ensuring your usage complies.

```bash
tv stream quote                          # price tick monitoring
tv stream bars                           # bar-by-bar updates
tv stream values                         # indicator value monitoring
tv stream lines --filter "NY Levels"     # price level monitoring
tv stream tables --filter Profiler       # table data monitoring
tv stream all                            # all panes at once (multi-symbol)
```

## How Claude Knows Which Tool to Use

Claude reads [`CLAUDE.md`](CLAUDE.md) automatically when working in this project. It contains a complete decision tree:

| You say... | Claude uses... |
|------------|---------------|
| "What's on my chart?" | `chart_get_state` → `data_get_study_values` → `quote_get` |
| "What levels are showing?" | `data_get_pine_lines` → `data_get_pine_labels` |
| "Read the session table" | `data_get_pine_tables` with `study_filter` |
| "Give me a full analysis" | `quote_get` → `data_get_study_values` → `data_get_pine_lines` → `data_get_pine_labels` → `data_get_pine_tables` → `data_get_ohlcv` (summary) → `capture_screenshot` |
| "Switch to AAPL daily" | `chart_set_symbol` → `chart_set_timeframe` |
| "Write a Pine Script for..." | `pine_set_source` → `pine_smart_compile` → `pine_get_errors` |
| "Start replay at March 1st" | `replay_start` → `replay_step` → `replay_trade` |
| "Set up a 4-chart grid" | `pane_set_layout` → `pane_set_symbol` for each pane |
| "Draw a level at 24500" | `draw_shape` (horizontal_line) |
| "Take a screenshot" | `capture_screenshot` |

## Tool Reference

### Chart Reading

| Tool | When to use | Output size |
|------|------------|-------------|
| `chart_get_state` | First call — get symbol, timeframe, all indicator names + IDs | ~500B |
| `data_get_study_values` | Read current RSI, MACD, BB, EMA values from all indicators | ~500B |
| `quote_get` | Get latest price, OHLC, volume | ~200B |
| `data_get_ohlcv` | Get price bars. **Use `summary: true`** for compact stats | 500B (summary) / 8KB (100 bars) |

### Custom Indicator Data (Pine Drawings)

Read `line.new()`, `label.new()`, `table.new()`, `box.new()` output from any visible Pine indicator.

| Tool | When to use | Output size |
|------|------------|-------------|
| `data_get_pine_lines` | Read horizontal price levels (support/resistance, session levels) | ~1-3KB |
| `data_get_pine_labels` | Read text annotations + prices ("PDH 24550", "Bias Long") | ~2-5KB |
| `data_get_pine_tables` | Read data tables (session stats, analytics dashboards) | ~1-4KB |
| `data_get_pine_boxes` | Read price zones / ranges as {high, low} pairs | ~1-2KB |

**Always use `study_filter`** to target a specific indicator: `study_filter: "Profiler"`.

### Chart Control

| Tool | What it does |
|------|-------------|
| `chart_set_symbol` | Change ticker (BTCUSD, AAPL, ES1!, NYMEX:CL1!) |
| `chart_set_timeframe` | Change resolution (1, 5, 15, 60, D, W, M) |
| `chart_set_type` | Change style (Candles, HeikinAshi, Line, Area, Renko) |
| `chart_manage_indicator` | Add/remove indicators. **Use full names**: "Relative Strength Index" not "RSI" |
| `chart_scroll_to_date` | Jump to a date (ISO: "2025-01-15") |
| `chart_set_visible_range` | Zoom to exact range (unix timestamps) |
| `symbol_info` / `symbol_search` | Symbol metadata and search |
| `indicator_set_inputs` / `indicator_toggle_visibility` | Change indicator settings, show/hide |

### Multi-Pane Layouts

| Tool | What it does |
|------|-------------|
| `pane_list` | List all panes with symbols and active state |
| `pane_set_layout` | Change grid: `s`, `2h`, `2v`, `2x2`, `4`, `6`, `8` |
| `pane_focus` | Focus a specific pane by index |
| `pane_set_symbol` | Set symbol on any pane |

### Tab Management

| Tool | What it does |
|------|-------------|
| `tab_list` | List open chart tabs |
| `tab_new` / `tab_close` | Open/close tabs |
| `tab_switch` | Switch to a tab by index |

### Pine Script Development

| Tool | Step |
|------|------|
| `pine_set_source` | 1. Inject code into editor |
| `pine_smart_compile` | 2. Compile with auto-detection + error check |
| `pine_get_errors` | 3. Read compilation errors if any |
| `pine_get_console` | 4. Read log.info() output |
| `pine_save` | 5. Save to TradingView cloud |
| `pine_get_source` | Read current script (**warning: can be 200KB+ for complex scripts**) |
| `pine_new` | Create blank indicator/strategy/library |
| `pine_open` / `pine_list_scripts` | Open or list saved scripts |

| `pine_analyze` | Offline static analysis (no chart needed) |
| `pine_check` | Server-side compile check (no chart needed) |

`pine_open` uses the native saved-script version opener. Prefer `script_id`
and `version` from `pine_list_scripts`; a name must match exactly and uniquely.
The Pine editor must already display a clean, saved script. Dirty buffers,
drafts, confirmations, missing native identity and ambiguous editors are refused.
The operation does not inject source, compile, save or create a new draft.
It verifies the actual editor ID/version and saved/editor source digests, and
returns the previous identity/view state for deliberate restoration. A failed
native operation can have partial effects: inspect the reported state before
retrying or restoring. It never automatically retries or overwrites a buffer.

CLI: `tv pine open --script-id '<saved-id>' --version '<saved-version>'`.

### Replay Mode

| Tool | Step |
|------|------|
| `replay_start` | Enter replay at a date |
| `replay_step` | Advance one bar |
| `replay_autoplay` | Auto-advance (set speed in ms) |
| `replay_trade` | Buy/sell/close positions |
| `replay_status` | Check position, P&L, date |
| `replay_stop` | Return to realtime |

### Drawing, Alerts, UI Automation

| Tool | What it does |
|------|-------------|
| `draw_shape` | Draw horizontal_line, trend_line, rectangle, text |
| `draw_list` / `draw_remove_one` / `draw_clear` | Manage drawings |
| `alert_create` / `alert_list` / `alert_delete` | Manage price alerts |
| `capture_screenshot` | Screenshot (regions: full, chart, strategy_tester) |
| `batch_run` | Run action across multiple symbols/timeframes |
| `watchlist_get` / `watchlist_add` | Read/modify watchlist |
| `layout_list` / `layout_switch` | Manage saved layouts |
| `ui_open_panel` / `ui_click` / `ui_evaluate` | UI automation |
| `tv_launch` / `tv_health_check` / `tv_discover` | Connection management |

## Context Management

Tools return compact output by default to minimize context usage. For a typical "analyze my chart" workflow, total context is ~5-10KB instead of ~80KB.

| Feature | How it saves context |
|---------|---------------------|
| Pine lines | Returns deduplicated price levels only, not every line object |
| Pine labels | Capped at 50 per study, text+price only |
| Pine tables | Formatted rows plus indexed cells, including returned blanks |
| Pine boxes | Deduplicated {high, low} zones only |
| OHLCV summary mode | Stats + last 5 bars instead of all bars |
| Indicator inputs | Encrypted/encoded blobs auto-filtered |
| `verbose: true` | Pass on any pine tool to get raw data with IDs/colors when needed |
| `study_filter` | Target one indicator instead of scanning all |

## Finding TradingView on Your System

Launch scripts and `tv_launch` auto-detect TradingView. If auto-detection fails:

| Platform | Common Locations |
|----------|-----------------|
| **Mac** | `/Applications/TradingView.app/Contents/MacOS/TradingView` |
| **Windows** | `%LOCALAPPDATA%\TradingView\TradingView.exe`, `%PROGRAMFILES%\WindowsApps\TradingView*\TradingView.exe` |
| **Linux** | `/opt/TradingView/tradingview`, `~/.local/share/TradingView/TradingView`, `/snap/tradingview/current/tradingview` |

The key flag: `--remote-debugging-port=9222`

## Testing

```bash
npm run test:unit
```

The unit suite uses synthetic inputs and local fake connections. It can run offline and is the suite used in CI.

- `npm run test:integration:pine` runs three direct API cases and two CLI cases against TradingView's live Pine compilation service.
- `npm run test:e2e` runs account-facing tests and requires a deliberately prepared TradingView Desktop target running with `--remote-debugging-port=9222`.

`npm test` and `npm run test:verbose` include the direct Pine cases and Desktop E2E. `npm run test:all` also includes the live CLI cases. `npm run test:cli` includes the live CLI cases alongside the CLI unit tests. See [dependency verification](docs/dependency-verification.md) for the focused checks and their scope.

## Architecture

```
Claude Code  ←→  MCP Server (stdio)  ←→  CDP (port 9222)  ←→  TradingView Desktop (Electron)
```

- **Transport**: MCP over stdio (84 tools observed at the reviewed child head) + CLI (`tv` command)
- **Connection**: Chrome DevTools Protocol on localhost:9222
- **Streaming**: Poll-and-diff loop with deduplication, JSONL output to stdout
- **Runtime dependencies**: pinned `@modelcontextprotocol/sdk`, `chrome-remote-interface` and `zod`; transitive closure is in the committed lock. See [dependency verification](docs/dependency-verification.md).

## Attributions

This project is not affiliated with, endorsed by, or associated with:
- **TradingView Inc.** — TradingView is a trademark of TradingView Inc.
- **Anthropic** — Claude and Claude Code are trademarks of Anthropic, PBC.

This tool is an independent MCP server that connects to Claude Code via the standard MCP protocol. It does not contain or modify any Anthropic software.

## Disclaimer

This project is provided **for personal, educational, and research purposes only**.

**How this tool works:** This tool uses Chrome DevTools Protocol (CDP), the standard debugging interface built into Chromium-based applications. It uses undocumented page APIs rather than a separate TradingView protocol client and does not bypass access controls. Page operations can cause normal authenticated requests. The debug port must be explicitly enabled by the user via a standard Chromium command-line flag (`--remote-debugging-port=9222`).

By using this software, you acknowledge and agree that:

1. **You are solely responsible** for ensuring your use of this tool complies with [TradingView's Terms of Use](https://www.tradingview.com/policies/) and all applicable laws.
2. TradingView's Terms of Use **restrict automated data collection, scraping, and non-display usage** of their platform and data. This tool uses Chrome DevTools Protocol to programmatically interact with the TradingView Desktop app, which may conflict with those terms.
3. **You assume all risk** associated with using this tool. The authors are not responsible for any account bans, suspensions, legal actions, or other consequences resulting from its use.
4. This tool **must not be used** for, including but not limited to:
   - Redistributing, reselling, or commercially exploiting TradingView's market data
   - Circumventing TradingView's access controls or subscription restrictions
   - Performing automated trading or algorithmic decision-making using extracted data
   - Violating the intellectual property rights of Pine Script indicator authors
   - Connecting to TradingView's servers or infrastructure (all access is via the locally running Desktop app)
5. Streaming reads the locally running app through CDP. The app retains its normal TradingView connection; consumers are responsible for their output destinations.
6. Market data accessed through this tool remains subject to exchange and data provider licensing terms. **Do not redistribute, store, or commercially exploit any data obtained through this tool.**
7. This tool accesses internal, undocumented TradingView application interfaces that may change or break at any time without notice.

**Use at your own risk.** If you are unsure whether your intended use complies with TradingView's terms, do not use this tool.

## License

MIT — see [LICENSE](LICENSE) for details.

The MIT license applies to the source code of this project only. It does not grant any rights to TradingView's software, data, trademarks, or intellectual property.


### Deliberate targets, launch and data reads

See [current architecture](docs/architecture.md) for implementation details,
dated application evidence and the pending actual T3 Claude-client check.

The supported runtime is Node **18.14.1 or later**. Install the committed lock
with `npm ci --ignore-scripts`; package scripts are not needed for this server.
The server remains stdio, with the existing local CDP endpoint (127.0.0.1:9222).
`TV_CDP_HOST`/`CDP_HOST` and `TV_CDP_PORT`/`CDP_PORT` aliases remain supported;
invalid ports are errors. Endpoint configuration is trusted operator input.

Only eligible HTTPS chart pages on exact `tradingview.com`,
`www.tradingview.com` or `jp.tradingview.com` are selectable. An ambiguous chart
list is an error: set `TV_CDP_TARGET_ID` to one exact eligible page ID or use an
explicit tab switch. IDs do not bypass URL checks. A cached target that navigates
or disappears is rejected; work is not silently replayed on another chart.
Desktop shell/landing pages are classified separately by installed resource
path and capability. Tab switching never hunts through unrelated ordinals;
when CDP cannot activate the exact tab, activate it manually and retry.

`tv_launch` / `tv launch` defaults to non-killing startup, reuses a verified
TradingView debug endpoint and reports a running non-debug instance as a conflict.
A spawned PID without CDP readiness returns `success:false`. The app child alone
has inherited `ELECTRON_RUN_AS_NODE` removed; the parent environment is unchanged.
`kill_existing:true` / `tv launch --kill-existing` is an explicit destructive
restart of existing TradingView instances. Windows Store local-copy fallback
also requires that explicit restart. Manual app use remains available.

Strategy responses use `metrics.net_profit`, `total_trades`,
`percent_profitable`, `profit_factor` and `max_drawdown`. Select exact `entity_id`
when multiple strategies exist. Reads make no preparation changes by default;
`prepare:true` / CLI `--prepare` explicitly opens the tester and may unhide only
that selected strategy. Results retain the selected ID and preparation effects
even when a later read fails. Effect booleans are `null` when an attempted call
has an unknown outcome (`effects.status: "unknown"`); `false` means confirmed
no effect. Inspect that state before another mutation: no retry or automatic
rollback is performed. CLI failure JSON can still have exit code 0; check
`success` and the preparation details.
Missing metrics/reports are unavailable, never manufactured as zero; missing
trade totals are `null`. Trade responses return at most 20 recent orders, and an
unavailable equity curve is reported rather than replaced with buy-and-hold data.

Labels default to 50 per study; a positive `max_labels` increases that limit.
Responses distinguish total, eligible and returned counts and truncation. Label
records are not deduplicated; use verbose IDs/coordinates when identity matters.
Prices retain existing eight-decimal rounding, which is not a tick-size guarantee.
Tables retain formatted rows and also expose table IDs and indexed cells,
including returned blank strings. Unreturned positions, decoration and timeframe
identity are not inferred from text.

`ui_evaluate` executes arbitrary same-account JavaScript. It can access
credential-bearing page state, make network requests and change saved state;
it is a trusted-caller escape hatch, not a sandbox or read-only interface.
Other chart, Pine, alert, replay and layout tools also have state effects.
Use the specific required operation and preserve user buffers and saved state.
