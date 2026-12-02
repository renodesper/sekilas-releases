# Widgets

Calendar, Pomodoro, Keep Awake and AI Usage are built-in widgets. Anyone can add more. A community widget is a folder
with a `widget.json` and, if it needs one, a script in any language. The script pushes its state to Sekilas with the
`sekilas` command, and Sekilas draws that state with its own templates in the island's palette and type. A widget
never draws anything itself, and no widget code runs inside Sekilas's process.

This page is the overview: what a widget can show, how an update gets from a script to the island, what Sekilas
checks, and where the code lives. To write one, read [WIDGETS_AUTHORING.md](WIDGETS_AUTHORING.md), which has the
manifest and state reference. The format described here is the one in Sekilas 1.6.0.

## What a widget can show

| Surface | What it is |
|---|---|
| Card | One of five templates (`value`, `gauge`, `list`, `countdown`, `buttons`) in a slot of an open-island screen. |
| Glyph | A symbol, and up to 6 characters of text, beside the notch while the island is closed. |
| Peek | A short banner that drops from the island with a title and up to two buttons. |
| Settings | Text, toggle and choice fields on the widget's own page in Settings, which the script and the links read. |
| Actions | Buttons that open a web page or run one of the widget's programs. |

A card with nothing pushed yet shows the widget's name and "No data yet". After a restart it shows the last state the
widget pushed.

## Which part of the app each thing changes

Two files drive everything. The manifest (`widget.json`) says who the widget is and what it may do. The state, pushed
with `sekilas set`, says how it looks right now. Read a row of this map left to right to see which surfaces a field
touches.

<img src="images/widget-map.png" width="820" alt="A table of every manifest, state and peek field against the five surfaces it changes: card, glyph, peek, settings page and actions">

Content, colour, glyph and buttons come from the state, so change them as often as you like. Name, symbol, template,
what may peek and what the script may run come from the manifest, and the state cannot widen any of them. One symbol
and one tint reach the card, the glyph and the peek, so changing either moves all three together.

### Card

Sekilas draws the frame (symbol, title, tint) and your template fills the middle. A half card is 295 × 164 pt.

<img src="images/widget-card.png" width="820" alt="A list card and a value card with numbered parts, then all five templates and the empty state">

### Glyph

The glyph is a symbol, and up to 6 characters of text, beside the notch while the island is closed. It shows only
while `active` is true and the owner's live activities setting is on. Only one community glyph shows at a time, the one
from the widget that became active most recently, and it sits after the official glyphs. Each side of the notch is 64 pt
wide for one glyph, then 76, 92, 106 and 120 for five or more. `glyphText` takes the right side only when no official
widget has a time to show there.

<img src="images/widget-glyph.png" width="820" alt="The closed island with a widget glyph and short text beside the notch, and the three states of a glyph">

### Peek

A peek drops from the notch as a 448 pt wide banner: the widget's symbol in a tinted tile, the peek's title, the
widget's name under it, and up to two buttons. The first button is filled with the tint, the second is dark grey.
Tapping the banner opens the island, and pressing a button runs it and ends the peek.

<img src="images/widget-peek.png" width="820" alt="A peek under the notch with its icon tile, title, subtitle and two buttons, and the numbered parts you control">

### Settings page

Every installed widget gets a page under "Your widgets" in the Settings sidebar. The tile is the first letter of the
widget's name. Each entry in `settings` becomes a row, and "Allow its peeks" appears when the manifest says
`"peek": true`. About lists the author, version, card template, network, and the programs the widget can run.

<img src="images/widget-settings.png" width="820" alt="A widget's Settings page with its header, settings rows, About group and buttons, with each part tied to a manifest field">

### Actions

An action is defined once in the manifest and then shown where each push says: under a card's content, as a `buttons`
card, in About › Runs, or on a peek.

<img src="images/widget-actions.png" width="820" alt="The four places an action can appear, and the two kinds of action, open a link and run a script">

## How an update reaches the island

1. A script (or you, in a Terminal) runs `sekilas set <id> ...`.
2. The command reads the widget's manifest and token from its folder, checks the state against the manifest with the
   same `SekilasCore` code the app uses, and opens a `sekilas://` link with `NSWorkspace`, without activating Sekilas.
3. Sekilas parses the link and looks up the widget. It must be installed and turned on, and the token must match.
4. Sekilas checks the state again, saves it to `.sekilas-state.json` in the widget's folder, and redraws the card.

The links are `sekilas://<command>?<query>`, and the parser is general so that other commands can use the scheme later.
Today there are three:

| Link | Meaning |
|---|---|
| `sekilas://widget/set?id=<id>&token=<t>&state=<base64url JSON>` | Replace the widget's state |
| `sekilas://widget/peek?id=<id>&token=<t>&title=<text>&actions=<a,b>` | Ask for a peek |
| `sekilas://widget/clear?id=<id>&token=<t>` | Clear the state: the card shows its empty text and the glyph hides |
| `sekilas://widget/install?url=<address>` | Offer to install a widget .zip (see [Installing and turning on](#installing-and-turning-on)). No token: it only asks |

Sekilas refuses an unknown command, an unknown or turned-off widget, a wrong token, a state that does not fit the
manifest, a peek from a widget that did not declare `"peek": true`, a link longer than 32,768 characters and a state
over 16 KB. A refused link is logged with `os_log` and never shown. Opening a link does not activate Sekilas or open a
window. The command's exit code 0 only means the link was handed over, so a refusal is something to look for in the log
(the command is in [WIDGETS_AUTHORING.md](WIDGETS_AUTHORING.md#the-command)).

Updates are applied at most once a second per widget, and the latest one wins. A held update waits in a single sleeping
task, so nothing runs when nothing is held. Peeks are limited to one a minute per widget. A peek that arrives while the
island is open or already showing another peek waits in a queue of at most three and is dropped after a minute. A
peek from an official widget, such as a meeting starting or Focus ending, is never replaced by a widget's peek. Each widget's peeks can be muted on
its page in Settings.

### The token

When Sekilas first sees a widget folder it writes 32 random bytes, as 64 hex characters, to `.sekilas-token` in that
folder (mode 0600). The `sekilas` command reads it and puts it in the link. A web page or another app that can open a
URL but cannot read your files cannot push to your widget. It does not protect against code that already runs as you.
A token or state file that comes inside a folder or .zip being installed is deleted, and the widget gets its own.

## Where widgets live

Widgets are in `~/Library/Application Support/Sekilas/Widgets/<id>/`, and the folder must be named after the widget's
id. Sekilas reads that folder when it starts and when the Widgets pane opens. Nothing watches it. A folder whose
manifest is invalid is skipped, with the reason listed under "Skipped folders" in the pane.

Ids are reverse-DNS in lowercase, like `dev.example.ci-status`. The official widgets have plain ids (`calendar`,
`pomodoro`, `keepAwake`, `usage`), so the saved screens of every earlier version still load. A screen that names a
widget that is turned off or removed shows something else in that slot.

## Scripts

Sekilas runs a widget's script only on `launch`, `wake` and `open` (the events its manifest lists) and when one of its
buttons is pressed. It never runs one on a timer, and a run is stopped after 15 seconds. The full rules, with the
environment a script gets, are in [When your script runs](WIDGETS_AUTHORING.md#when-your-script-runs).

## Installing and turning on

The Widgets pane has two ways in. "Install Widget…" takes a folder or a .zip, and "Install from URL…" takes the https
address of one .zip, such as a GitHub archive. Sekilas downloads that one file when you press Download and makes no
other request. Redirects are followed only to https, and the file may be at most 25 MB.

A .zip is unpacked into a temporary folder that is deleted afterwards. The unpacker refuses paths that climb out of the
folder, absolute paths, links and other special files, encrypted files, Zip64, more than 2,000 files, a file over 10 MB
and more than 20 MB in all. The widget is the folder that holds `widget.json`, at the top or one folder down, as in a
GitHub archive. Nothing in a downloaded or unpacked file runs before you confirm.

A web page can also link to `sekilas://widget/install?url=<address>`, which is how the widgets page on the Sekilas site
offers one-click installs. The link opens a dialog that names the address and asks before downloading anything, then
continues as above. It takes no token, and it only accepts an https address of a .zip under
`github.com/renodesper/sekilas-releases/`; any other address is refused and logged. The widget is still off after it
is installed.

For a folder or a .zip alike, Sekilas then validates the manifest, checks that the runtime exists on this Mac ("This
widget needs Node"), and shows what the widget is, which programs it can run, which web pages its buttons can open, what
it says about the network, and its settings. You confirm before it is copied in. A widget that is already installed has
to be removed first.

An installed widget is off. Turning it on is a separate step, and until then it has no card, glyph or peek, takes no
links and runs nothing. The Widgets pane is where you install and manage them: the install buttons, a "Needs attention" list when a
widget's last run failed, one row per widget with its description, a switch and a chevron that opens the widget's page,
any skipped folders, and the `sekilas` command. It says so when nothing is installed yet. Every installed widget also has a page of its own in the Settings sidebar,
under a "Your widgets" label, with its settings, an About group and "Show in Finder", "Show Log" and "Remove…".
Removing deletes its folder and everything Sekilas kept about it: its settings, its last state and its place on the screens.

Once on, a widget appears in the slot pickers of the Screens pane. A slot only offers a widget whose card supports that
layout (the `sizes` in the manifest).

The same pane links the `sekilas` command into `~/.local/bin` or `/usr/local/bin` for use in the Terminal, after asking
which. The app has to be in an Applications folder first. Scripts that Sekilas starts find the command without the
link.

## What Sekilas does and does not promise

- Idle means idle. Sekilas does not poll, does not watch the widgets folder and does not run a script on a timer. A
  widget updates by pushing.
- Sekilas itself makes no network requests, apart from the update check and the .zip download above, which happen only
  when you press their buttons. A widget's script may use the network if its manifest says `"network": true`, and
  Sekilas shows that before the widget is installed. This is a declaration you read. Sekilas cannot check or stop what
  a script does.
- A widget's programs run as you, with access to your files and accounts. Sekilas says so in the install dialog.
- No private APIs, and everything a widget shows is drawn by Sekilas.

## Examples

`Examples/Widgets` has three widgets that work as they are, and [WIDGETS_AUTHORING.md](WIDGETS_AUTHORING.md) points to
them as starting points.

| Folder | Runtime | Card | Network | Notes |
|---|---|---|---|---|
| `disk-space` | zsh | `gauge` | no | Percent of the start-up disk used, on launch and when the island opens. |
| `ci-status` | python3 | `list` | yes | Latest GitHub Actions runs for a public repository, with an Open button and a peek when a new run fails. |
| `release-countdown` | node | `countdown` | no | Counts down to a date set in the widget's settings. Includes `sekilas-widget.ts`, a typed wrapper around the command. |

## Manual checks

These need a Mac with the app running.

- `sekilas set` updates a card while another app is in front, without activating Sekilas.
- A widget's glyph shows beside the notch on every display when `active` is true, and hides when the state is cleared.
- A widget peek waits behind a meeting peek.
- A script that hangs is stopped after 15 seconds and the island stays responsive.
- With no widget running, Sekilas's idle CPU stays near 0% in Activity Monitor.
- A page in Safari that opens `sekilas://widget/set...` without the token is refused.
- `sekilas://widget/install?url=https%3A%2F%2Fgithub.com%2Frenodesper%2Fsekilas-releases%2Freleases%2Flatest%2Fdownload%2Fdisk-space.zip`
  opened from Safari shows the download question first, then the install dialog, and nothing is requested before
  Download. The same link with another address shows nothing and logs a refusal.
- Removing a widget removes it from the screens and from Settings, and its folder is gone.
