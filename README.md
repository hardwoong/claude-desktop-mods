# claude-desktop-mods

**A curated plugin marketplace of UI mods for Claude Desktop (Code tab)** — an animated pixel-art cat & mouse status bar, a daily auto-saving memo side pane, and a Night Owl / Light Owl theme.

[English](README.md) · [한국어](README.ko.md)

<p align="center">
  <img src="docs/previews/hero-sprint.svg" alt="cat-status sprint status bar preview" />
  <br />
  <img src="docs/previews/hero-home-snow.svg" alt="cat-status home commute mode with winter snow" />
</p>

## Included Mods

| Mod | Command | Description |
| --- | --- | --- |
| **`cat-status`** | `/cat` | Animated pixel-art cat & mouse above the prompt with context %, workday progress (or commute countdown), and 5h / 1w rate-limit usage & reset timers. |
| **`memo-pane`** | `/memo` | Side pane for daily notes (`<memoRoot>/YY/MM/YYMMDD.txt`) with ◀ ▶ date navigation and debounced auto-save. |
| **`night-owl-look`** | *(auto)* | Applies a Night Owl (dark) and Light Owl (light) color palette to Claude Desktop. |
| **`asap-usage-max`** | `/asap-usage` | Usage-reactive backdrop themes (`water`, `seoul`, `xmas`, `snow`, `kakao`, `apple`) using `max(5h, weekly)` usage, defaulting to `water` with no duplicate status bar above `cat-status`. Adapted from [`aiasapkr/ASAP-Lab`](https://github.com/aiasapkr/ASAP-Lab/tree/main/claude-code-asap-usage) (MIT). |

---

## Quick Install

### Inside Claude Code prompt

```text
/plugin install cat-status --marketplace hardwoong/claude-desktop-mods
/plugin install memo-pane --marketplace hardwoong/claude-desktop-mods
/plugin install night-owl-look --marketplace hardwoong/claude-desktop-mods
/plugin install asap-usage-max --marketplace hardwoong/claude-desktop-mods
```

### From your shell

```bash
claude plugin install cat-status --marketplace hardwoong/claude-desktop-mods
claude plugin install memo-pane --marketplace hardwoong/claude-desktop-mods
claude plugin install night-owl-look --marketplace hardwoong/claude-desktop-mods
claude plugin install asap-usage-max --marketplace hardwoong/claude-desktop-mods
```

### In Claude Desktop

Click **`+`** next to the prompt input → **Plugins** → **Add marketplace** → enter `hardwoong/claude-desktop-mods` → **Add plugin**.

---

## `cat-status` Showcase

While Claude works, the cat chases the mouse across the status bar — speeding up from **prowling → chasing → sprinting** based on recent tool call activity (last 20s). When a turn completes, the cat pounces and catches the mouse with a heart; if interrupted or errored, the mouse leaps away.

The 7-frame cat sprint animation is modeled on Eadweard Muybridge's *Animal Locomotion* Plate 720 (1887, public domain), with custom pixel-art characters drawn specifically for this mod.

### Dynamic Scenes

| High activity + 80% context | Lunchtime (12:00–13:00) | 50%+ context (idle) | 30m before clock-out |
| :---: | :---: | :---: | :---: |
| <img src="docs/previews/scene-sprint.svg" alt="Sprint with sweat" /> | <img src="docs/previews/scene-lunch.svg" alt="Lunch fish" /> | <img src="docs/previews/scene-sleep.svg" alt="Sleeping" /> | <img src="docs/previews/scene-happy.svg" alt="Almost off work" /> |

- **Commute mode (`/cat home`)**: Displays a progress bar for context, switches workday `%` to remaining time (`6h 20m` → `20m` → `Off`), and moves the cat & mouse toward a cozy house whose window lights up at clock-out.
- **Seasonal snow**: From December through February, snow gently falls across the scene and piles on the house roof in commute mode.
- **Responsive layout**: Automatically drops progress bars, track, and reset times first on narrow windows so key numbers stay readable. Does not render in terminal mode so your terminal statusline stays untouched.

### 6 Cat Coats

| `/cat cheese` | `/cat tabby` | `/cat tuxedo` |
| :---: | :---: | :---: |
| <img src="docs/previews/coat-cheese.svg" alt="Cheese coat" /> | <img src="docs/previews/coat-tabby.svg" alt="Tabby coat" /> | <img src="docs/previews/coat-tuxedo.svg" alt="Tuxedo coat" /> |
| **`/cat black`** | **`/cat white`** | **`/cat calico`** |
| <img src="docs/previews/coat-black.svg" alt="Black coat" /> | <img src="docs/previews/coat-white.svg" alt="White coat" /> | <img src="docs/previews/coat-calico.svg" alt="Calico coat" /> |

### `/cat` Commands

| Command | Effect |
| --- | --- |
| `/cat` | Cycle size (`normal` → `big` → `off`) |
| `/cat big` · `/cat normal` · `/cat off` | Set cat size explicitly |
| `/cat cheese` · `tabby` · `tuxedo` · `black` · `white` · `calico` | Change coat color (also supports `orange`, `silver`, and Korean names) |
| `/cat home` · `/cat classic` | Switch between commute mode and classic mode |
| `/cat limits` | Inspect current 5h / 1w rate-limit usage and reset timestamps |

---

## Configuration

All mods work out of the box with sensible defaults. To customize options (for example, switching UI language to English or setting your time zone and work hours), edit `~/.claude/settings.json` under `pluginConfigs` or run `/config` in Claude Code:

```json
{
  "pluginConfigs": {
    "cat-status@claude-desktop-mods": {
      "options": {
        "locale": "en",
        "utcOffset": -5,
        "workStart": "09:00",
        "workEnd": "18:00",
        "workDays": "Mon-Fri",
        "lunchStart": "12:00",
        "lunchEnd": "13:00",
        "seasonal": true
      }
    },
    "memo-pane@claude-desktop-mods": {
      "options": {
        "locale": "en",
        "memoRoot": "~/notes",
        "utcOffset": -5
      }
    }
  }
}
```

### Option Reference

| Mod | Option | Default | Description |
| --- | --- | --- | --- |
| `cat-status` | `locale` | `"ko"` | UI & command language (`"en"` or `"ko"`) |
| `cat-status` | `utcOffset` | `9` | UTC offset in hours (e.g. `9` KST/JST, `0` UTC, `-5` EST) |
| `cat-status` | `workStart` | `"08:00"` | Workday start (`HH:MM`, 24-hour) |
| `cat-status` | `workEnd` | `"17:00"` | Workday end (`HH:MM`, 24-hour); cat celebrates 30m prior |
| `cat-status` | `workDays` | `"월화수목금"` | Active workdays (supports `"Mon-Fri"`, `"Mon,Wed,Fri"`, or Korean `"월화수목금"`) |
| `cat-status` | `lunchStart` | `"12:00"` | Lunch start (`HH:MM`). Leave empty `""` to disable the fish scene |
| `cat-status` | `lunchEnd` | `"13:00"` | Lunch end (`HH:MM`). Fish shrinks whole → half → bones |
| `cat-status` | `seasonal` | `true` | Winter snow in December–February (`false` to disable) |
| `memo-pane` | `locale` | `"ko"` | UI language (`"en"` or `"ko"`) |
| `memo-pane` | `memoRoot` | `""` | Root directory for `YY/MM/YYMMDD.txt`. If empty, prompted on first `/memo` |
| `memo-pane` | `utcOffset` | `9` | UTC offset for determining today's date |

---

## Development & Testing

Every mod includes unit tests powered by `claude plugin test` and manifest validation via `claude plugin validate`:

```bash
claude plugin validate .
claude plugin test ./cat-status
claude plugin test ./memo-pane
claude plugin test ./night-owl-look
```

Contributions are welcome! Want to add a new cat coat (e.g., Siamese, Russian Blue, Scottish Fold), a new color theme, or another Claude Desktop mod? Check out [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Note: `night-owl-look/hooks/make-colors.js`, `asap-usage-max/hooks/make-colors.js`, and their `.d.ts` files are copied verbatim from Claude Code's `plugin-authoring` helper utilities and are excluded from this repository's MIT license. `asap-usage-max` is adapted from [`aiasapkr/ASAP-Lab`](https://github.com/aiasapkr/ASAP-Lab) (Copyright (c) 2026 ASAP, MIT; see [`asap-usage-max/LICENSE`](asap-usage-max/LICENSE)).
