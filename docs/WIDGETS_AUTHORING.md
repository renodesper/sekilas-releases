# Writing a widget for Sekilas

A widget is a folder with a `widget.json` and, if it needs one, a script in any language. The script pushes what the
card should show with the `sekilas` command. The surfaces a widget has (card, glyph, peek, settings, actions), how an
update gets to the island and what Sekilas checks on the way are in [WIDGETS.md](WIDGETS.md). This page is the how-to
and the reference.

Three working examples are in [`Examples/Widgets`](../Examples/Widgets): `disk-space` (zsh, a gauge, no network),
`ci-status` (Python, a list, uses the network) and `release-countdown` (TypeScript on Node, a countdown). Start from
the one closest to what you want.

Not sure which field changes which part of the app? This map shows every field of the manifest, the state and a peek
against the five surfaces. Each surface is drawn in full in [WIDGETS.md](WIDGETS.md#which-part-of-the-app-each-thing-changes).

<img src="images/widget-map.png" width="820" alt="Every widget field against the card, glyph, peek, settings page and actions it changes">

## Quick start

1. Make a folder with a `widget.json` (the smallest one is below) and a script.
2. Check it with `sekilas validate path/to/folder`. It prints every problem it finds, or a line starting with `OK`.
3. In the Widgets pane of Settings, choose "Install Widget…" and pick the folder or a .zip of it, or choose "Install
   from URL…" and paste the https address of a .zip (a GitHub archive such as
   `https://github.com/you/widget/archive/refs/heads/main.zip` works). Read what the dialog says the widget can run,
   and confirm. The rules for a .zip are in [WIDGETS.md](WIDGETS.md#installing-and-turning-on).
4. The widget is installed off. Turn on "Show on the island".
5. In the Screens pane, put the widget in a slot. Its card says "No data yet" until the script pushes something.

The smallest widget has no script at all, and anything can push to it by hand:

```json
{ "manifestVersion": 1, "id": "dev.example.hello", "name": "Hello", "version": "1.0.0",
  "card": { "template": "value" } }
```

```sh
sekilas set dev.example.hello --value "Hi" --caption "from the Terminal"
```

## The command

`sekilas` is inside Sekilas.app (`Contents/Helpers/sekilas`). Scripts that Sekilas starts find it on their `PATH`. To
use it from the Terminal, choose "Link the sekilas Command…" in the Widgets pane, which links it into `~/.local/bin` or
`/usr/local/bin`.

```sh
sekilas set <id> --json '<state json>'
sekilas set <id> --value "3 failing" --caption "main" [--active] [--tint red] [--glyph-text 3]   # the value template
sekilas peek <id> "main is red" [--action open]...
sekilas clear <id>
sekilas validate <widget folder>
```

- `<id>` is your widget's id. Inside a script it is `$SEKILAS_WIDGET_ID`.
- The command checks the state against your manifest before sending and says what is wrong. Exit code 0 means the link
  was handed to Sekilas, 1 is a problem with what you asked, and 2 is a usage mistake.
- When Sekilas refuses a link (a wrong token, a widget that is off, a state that does not fit) it says nothing and logs
  why: `log show --last 5m --info --predicate 'subsystem == "id.halobosan.Sekilas"'`.
- Updates and peeks are rate limited, and a link never brings Sekilas to the front. The limits are in
  [WIDGETS.md](WIDGETS.md#how-an-update-reaches-the-island).
- `sekilas` finds your widget's token in `~/Library/Application Support/Sekilas/Widgets/<id>/.sekilas-token`, so it works
  for you and your scripts and not for a web page. See [the token](WIDGETS.md#the-token) for what that does and does
  not protect.

## The manifest, `widget.json`

```json
{
  "manifestVersion": 1,
  "id": "dev.example.ci-status",
  "name": "CI status",
  "version": "1.0.0",
  "minSekilas": "1.6.0",
  "author": "Example",
  "description": "Latest GitHub Actions runs for one repository.",
  "card": { "template": "list", "sizes": ["two", "four"] },
  "glyph": { "symbol": "hammer.fill" },
  "peek": true,
  "network": true,
  "runtime": "python3",
  "run": { "command": ["./update.py"], "on": ["launch", "wake", "open"] },
  "settings": [
    { "key": "repo", "type": "text", "label": "Repository", "placeholder": "owner/name" },
    { "key": "branch", "type": "text", "label": "Branch", "default": "main" }
  ],
  "actions": [
    { "id": "open", "label": "Open", "open": "https://github.com/{repo}/actions" },
    { "id": "rerun", "label": "Re-run", "run": ["./rerun.py"] }
  ]
}
```

Unknown keys are ignored. A missing required key or a bad value makes the widget invalid, and `sekilas validate` and
the Widgets pane say why.

| Key | Required | Meaning |
|---|---|---|
| `manifestVersion` | yes | Always `1`. A larger number means a newer Sekilas is needed. |
| `id` | yes | Reverse-DNS in lowercase: at least two parts of letters, digits and hyphens (`dev.example.ci-status`), up to 100 characters. The widget lives in a folder with this name. |
| `name` | yes | Up to 40 characters; the card's title. |
| `version` | yes | Numbers and dots, like `1.0.0`. |
| `minSekilas` | no | The oldest Sekilas that can run it, like `1.6.0`. An older Sekilas rejects the widget and says which version it needs. |
| `author`, `description` | no | Shown in the Widgets pane and when installing. |
| `card.template` | yes | `value`, `gauge`, `list`, `countdown` or `buttons`. |
| `card.sizes` | no | `one` (a wide card), `two` and `four` (half-width cards). Decides where the Screens pane offers the widget. `two` and `four` are the same size. Default: all. |
| `glyph.symbol` | no | An [SF Symbol](https://developer.apple.com/sf-symbols/) name for the card and the glyph beside the notch. |
| `peek` | no | `true` if the widget may ask for peeks. |
| `network` | no | `true` if its scripts use the network. See [Rules](#rules). |
| `runtime` | when anything runs | `zsh`, `bash`, `python3`, `node` or `exec` (a compiled program). |
| `run` | no | `command`: the program, then its arguments; `on`: any of `launch`, `wake`, `open`. |
| `settings` | no | A list of fields, below. |
| `actions` | no | A list of buttons, below. |

### Commands

`run.command` and an action's `run` are argument lists, started without a shell, with the widget's folder as the working
directory. For every runtime but `exec`, Sekilas adds the interpreter in front, so `["./update.py"]` runs
`python3 ./update.py`. The first item must be a file in the widget's folder, written like `./update.py`, with no `/` at
the start and no `..`. Sekilas looks for the interpreter in `/usr/bin`, `/opt/homebrew/bin`, `/usr/local/bin`,
`~/.local/bin`, and the shims or bin folders of Volta, mise, asdf and nvm. If it is missing, the install dialog says
"This widget needs Node" (or whichever runtime). `/usr/bin/python3` counts only when the Command Line Tools are
installed, because without them it is a stub.

### Settings

Each setting has a `key` (lowercase letters, digits and `_`, starting with a letter, up to 32 characters), a `label` (up
to 40 characters) and a `type`:

| `type` | Extra keys |
|---|---|
| `text` | `placeholder`, `default` (text) |
| `toggle` | `default` (`true` or `false`) |
| `choice` | `options`: a list of values, or of `{ "value", "label" }`; `default` (one of the values) |

A script reads setting `repo` as `$SEKILAS_SETTING_REPO`. A toggle is `"true"` or `"false"`. Without a default, a text
setting is empty, a toggle is `"false"` and a choice is its first option. Changes apply the next time the script runs.

The widget's page in Settings shows its name, description and `settings` rows, then an About group with the author,
version, card, network and the programs it runs.

<img src="images/widget-settings.png" width="720" alt="A widget Settings page with each part tied to the manifest field that makes it">

### Actions

Each action has an `id` (lowercase letters, digits, `-` and `_`, up to 32 characters), a `label` (up to 20 characters)
and at least one of:

- `open`: an `http` or `https` address. `{key}` is replaced by that setting's value, encoded for where it sits: a `/`
  stays in the path, and anything else is encoded. A `{key}` may not be in the site's name, so a setting cannot send
  the link to another site. Every `{key}` must name a setting.
- `run`: a command like `run.command`, started with `SEKILAS_EVENT=action:<id>`.

Where an action shows is decided by the state or the peek, not the manifest:

<img src="images/widget-actions.png" width="720" alt="The four places an action can appear, and the two kinds of action">

## Templates

Send state with `sekilas set`. Every state has a `template` that matches the manifest's, and these optional fields:

| Field | Meaning |
|---|---|
| `active` | `true` shows the widget's glyph beside the notch. |
| `glyphText` | Up to 6 characters, like `3` or `12m`, shown on the right of the notch when no official time needs the space. |
| `tint` | `orange`, `green`, `cyan`, `purple`, `red`, `blue` or `gray`. |
| `actions` | Up to 2 action ids, shown as tinted pills in the free space under the card's content. |

| Template | Fields | Drawn like |
|---|---|---|
| `value` | `value` (up to 24 characters), `caption` (up to 40) | A big number or word, as on the Pomodoro card. |
| `gauge` | `percent` (0 to 100), `label` (up to 40), `resetsAt` (optional date) | An AI Usage row: the number, a bar and when it starts over. |
| `list` | `rows`: up to 4 of `{ title, subtitle?, time?, tint? }` (text up to 60 characters, `time` a date) | Calendar rows. The card draws 3 and says "+N more". |
| `countdown` | `endsAt` (a date), `label` (up to 40) | The Pomodoro countdown. Sekilas ticks it, so send it once. With more than a day left it reads in days and hours ("18d 20h"), then as a clock for the last day. It says "Done" when the time comes. |
| `buttons` | `actions`: 1 to 4 action ids | Tinted capsule buttons, two to a row. |

Dates are ISO 8601, like `2026-12-01T09:30:00Z` (fractional seconds are fine). A state may weigh at most 16 KB. The card
shows its last state after Sekilas restarts, until `sekilas clear` or a new `sekilas set`.

How the card is laid out, the five templates and the empty state:

<img src="images/widget-card.png" width="720" alt="The parts of a card and every template">

How `active` and `glyphText` look beside the notch (one community glyph at a time, wings 64 to 120 pt wide):

<img src="images/widget-glyph.png" width="720" alt="A widget glyph beside the notch in three states">

A peek, from `sekilas peek`. The first `--action` is the main button, filled with the tint; the rest are dark grey:

<img src="images/widget-peek.png" width="720" alt="A peek under the notch with the parts you control">

## When your script runs

Sekilas starts `run.command` on the events you list, and never on a timer. Nothing watches your widget's folder.

| Event | When | `SEKILAS_EVENT` |
|---|---|---|
| `launch` | Sekilas starts, or the owner turns the widget on | `launch` |
| `wake` | 5 seconds after the Mac wakes (so the network is back) | `wake` |
| `open` | The island opens, at most once a minute per widget | `open` |
| action | A button with `run` is pressed | `action:<id>` |

- A run is stopped after 15 seconds (SIGTERM, then SIGKILL two seconds later, for the whole process group).
- Two runs of one widget never overlap, and a request that arrives during a run is skipped. At most 3 widgets run at
  once.
- The environment has `SEKILAS_WIDGET_ID`, `SEKILAS_EVENT`, `SEKILAS_SETTING_<KEY>` for each setting, and a `PATH`
  that starts with the folder of the `sekilas` command, then `/opt/homebrew/bin` and `/usr/local/bin`, then the `PATH`
  Sekilas itself has.
- Standard output and error go to `.sekilas-log.txt` in the widget's folder ("Show Log" in the Widgets pane). When a
  run leaves it over 64 KB, the oldest part is dropped to leave 32 KB.
- For a longer job, push a first state, finish, and let the next event update it. Background processes do not outlive
  the script, because Sekilas ends the whole process group when it exits.
- A script that exits with a code other than 0, or runs too long, puts a warning on the card and in the Widgets pane.

## Rules

- Do not poll and do not leave a process running. Update when Sekilas starts your script, or when something happens
  that you can react to.
- If your script uses the network, the manifest must say `"network": true`. Sekilas shows it when installing. It is a
  declaration the owner reads, not a sandbox.
- A widget runs as the person who installed it, with access to their files and accounts. Ask for nothing you do not
  need, never read other apps' data, and never send what is on the Mac anywhere. Say in `description` what the widget
  does.
- Do not put secrets in a manifest or a state. A `text` setting is stored as plain text in Sekilas's preferences.
- You choose a template, a tint and a symbol, and Sekilas does the drawing. A widget cannot show its own UI.

## Testing

- `sekilas validate <folder>` checks the manifest offline.
- Run your script by hand from the installed folder to see what it prints, with the environment Sekilas gives it:

  ```sh
  cd "$HOME/Library/Application Support/Sekilas/Widgets/dev.example.ci-status"
  SEKILAS_WIDGET_ID=dev.example.ci-status SEKILAS_EVENT=open SEKILAS_SETTING_REPO=owner/name \
    PATH="/Applications/Sekilas.app/Contents/Helpers:$PATH" ./update.py
  ```
- Sekilas reads the widgets folder when it starts and when the Widgets pane opens. Install through the pane, or put the
  folder in `~/Library/Application Support/Sekilas/Widgets/<id>` and open the pane. Opening the pane is also what makes
  the widget's token, and a push only works once the widget is turned on.
- "Show Log" has your script's output, and Sekilas's log (the command above) has the pushes it refused.
- A page in a browser cannot push to your widget. A `sekilas://widget/set?...` link without your widget's token is
  refused.

## TypeScript

`Examples/Widgets/release-countdown/sekilas-widget.ts` is a small typed wrapper around `sekilas set`, `sekilas peek`
and `sekilas clear`, with the state types for every template. It needs Node 22.18 or newer, which runs `.ts` files as
they are. Write only syntax that can be erased (no enums, no parameter properties) and import with the `.ts`
extension. Copy it next to your script.
