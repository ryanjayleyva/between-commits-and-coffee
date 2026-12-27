---
title: "Rex Didn't Win, and Neither Did WezTerm"
description:
  "I rewrote my Rex launcher in Rust, renamed it agent-deck, and gave WezTerm
  the same chords. That answered the question I left open in my first Rex post.
  I don't have to pick one terminal, and here's why."
published: December 26, 2026
tags: ['rex', 'wezterm', 'terminal', 'agentic-workflow']
---

I ended
[my first Rex post](/posts/rex/will-rex-replace-my-wezterm-and-herdr-terminal-workflow/)
by saying I'd come back after a month, and that if Rex won, I'd say so. It's
been a month. Nothing won.

What happened in between is that I wrote
[a launcher for terminal coding agents](/posts/rex/i-built-a-rex-launcher-for-terminal-coding-agents/),
and I thought it was a side quest. It turned out to be the answer to the
question I started with, and I only saw it when I renamed the project.

## TL;DR

[agent-deck](https://github.com/ryanjayleyva/agent-deck) is the launcher from my
last Rex post, rewritten in Rust, renamed, and no longer tied to one terminal.
It starts Claude Code, OpenCode, or Pi in your current directory, and it hands a
session from one agent to another by copying a one-line prompt that points the
next agent at the old transcript. Two small Lua modules bind the same `ctrl+a`
chords in [Rex](https://www.superlogical.com/rex/docs) and in
[WezTerm](https://wezterm.org/), so I don't have to choose between them.

To try it, run `brew install ryanjayleyva/tap/agent-deck` and link it into Rex
or WezTerm. If you're coming from the zsh version, read
[the migration section](#if-youre-on-the-old-version) first, because the module
name and the chords changed.

## The Question I Left Open

My WezTerm config draws the window. My herdr config decides how I move around in
it. Rex is a terminal with panes and tabs built in, so it does both jobs in one
place, and I couldn't tell whether that made it a replacement or just a
different shape of the same stack. I kept WezTerm and herdr in my dotfiles and
Rex in a repo of its own, and I said I'd wait.

Then I built the launcher, and I built it for Rex. The module was written
against `rex.action` and `rex.session.new_layer`, and the repo was called
`rex-agent-launcher`. I didn't notice what that did. A launcher named after Rex
is a small bet on Rex, and the more I leaned on it, the bigger the bet got. I'd
wanted to leave the question open, and I'd been building an answer into my tools
anyway.

## The Name Was the Lock-In

The first sign was the name. `rex-agent-launcher` told anyone who read it which
terminal I was married to, and it was true. It couldn't run anywhere else.

I didn't port the zsh scripts to WezTerm. I moved the work out of the terminal
config and into a program the terminal calls. That program is `agent-deck`, and
a terminal only needs a few lines to call it.

```lua
-- ~/.config/rex/init.lua
require("agent-deck.integrations.rex").setup()
```

```lua
-- ~/.wezterm.lua
require("agent-deck.integrations.wezterm").apply_to_config(config)
```

Those are two thin Lua modules, two hundred and seventeen lines for Rex and a
hundred and twenty for WezTerm. Everything that matters happens in the binary,
which has four commands.

| Command               | What it does                                             |
| --------------------- | -------------------------------------------------------- |
| `agent-deck pick`     | filter the agents as you type, and start one right here  |
| `agent-deck sessions` | browse Claude Code, OpenCode, and Pi sessions            |
| `agent-deck handoff`  | copy a prompt that points the next agent at a transcript |
| `agent-deck export`   | copy an OpenCode session to a file an agent can read     |

The picker and the session browser are the ones from my last post, rewritten. A
terminal that has neither module can run the commands directly, and the
[reference](https://github.com/ryanjayleyva/agent-deck/blob/main/docs/reference.md)
has the arguments for each.

![Agent Deck: handoff notes on the left, Neovim in the middle, and the agent launcher on the right](../../../assets/agent-deck-layout.svg)

Rex and WezTerm get the same layout. The session browser opens at the far left,
the picker at the far right, and my editor stays in the middle.

## The Chords Match

I took a position on keybindings in both of my earlier posts. My hands already
know one set of keys, and I don't want a second set that works by accident. I
kept `ctrl+a` as my prefix in herdr, and I rebuilt it in fifty-five lines of
Rex.

So agent-deck uses `ctrl+a` in both terminals, and the chords match.

| After `ctrl+a` | In Rex                    | In WezTerm                   |
| -------------- | ------------------------- | ---------------------------- |
| `shift+1`      | session browser, far left | session browser, far left    |
| `shift+2`      | picker, far right         | picker, far right            |
| `shift+3`      | picker as a popup         | picker in a new tab          |
| `x`            | close the pane            | close the pane, no questions |

There are two differences, and neither is a choice I made for fun.

**WezTerm has no popup.** Rex can float the picker over your work, and WezTerm
can't, so `shift+3` opens it in a new tab there. The layout is otherwise the
same. In WezTerm the chords are the characters `!`, `@`, and `#`, which are
`shift+1`, `shift+2`, and `shift+3` on a US keyboard.

**WezTerm's `x` doesn't ask.** It closes the focused pane without a
confirmation, and it ends any agent running in that pane. If you don't want
that, set `close_key = false`.

WezTerm also only gets `ctrl+a` as its leader if your config doesn't define one
already, so a leader you set yourself wins.

Only these four chords match. My splits, focus, and resize keys are still
Rex-only, so I'm not claiming the two terminals feel identical.

## Fewer Agents, on Purpose

The zsh version listed twenty-one agents. agent-deck focuses on a few.

- Claude Code
- OpenCode
- Pi
- Codex, which is planned

That's a design decision, not a gap. agent-deck supports agent harnesses, the
terminal programs that drive a model, and not individual models or providers. A
harness works with different LLMs, so you still choose which model powers your
work, and agent-deck stays out of that choice. Keeping to a few harnesses is
what keeps the integration focused, maintainable, and consistent, because a
handoff has to read each one's session format. Other coding agents and
standalone AI tools that don't fit that model won't be supported.

There's one nuance. The picker starts any command you add to `agents.conf`, but
the session browser and `handoff` only read the harnesses above.

## Why I Rewrote It in Rust

The zsh version worked. I rewrote it because it had grown into a full-screen
program that parses three file formats I don't control, and I couldn't be
careful enough in shell. Speed wasn't the reason.

### A Screen That Has to Line Up

`src/tui/` handles raw terminal mode, key decoding, and box drawing. On top of
it, `src/picker/` and `src/browser/` do the filtering as you type, the preview
pane, and the layout planning.

A box only looks like a box if you know how wide each character is on screen. A
CJK character or an emoji takes two columns, and a wrong count pushes the right
border out of line. In Rust that's the `unicode-width` crate behind one function
called `display_width`. In shell I was never sure.

The terminal also has to come back clean. Raw mode has to be undone on `ctrl+c`,
and a resize has to redraw. `signal-hook` handles `SIGINT` and `SIGWINCH`, and a
`trap` in shell is fragile for that.

### Three Formats I Don't Control

Claude Code writes JSONL. Pi keeps a tree of messages in one file. OpenCode
keeps its sessions in SQLite. In shell, reading those meant `jq` and `sqlite3`
pipelines, and quoting bugs the moment a transcript contained a quote, a
newline, or a backtick.

Those transcripts are untrusted data. A parsing mistake can turn into command
injection, and in shell that's an `eval` or a word-splitting bug waiting to
happen. In Rust, `serde_json` parses real JSON, and a line that doesn't parse is
skipped, not run. OpenCode still goes through the `sqlite3` command, which macOS
includes, but now the call has a five-second deadline and a cap on how much
output it will read.

### Choosing the Binary Once

When you pick an agent, `src/picker/app.rs` finds the binary and then calls
`exec` on that path. It resolves the path once, so a changing `PATH` can't swap
the program at the last moment. `src/words.rs` rejects a NUL byte in the
arguments before `exec` would. `src/login_path.rs` asks your shell for its
`PATH` with a three-second limit and a cap on the output. The tests prove those
limits with stubs that hang or never stop printing.

I can test every one of those. In shell, argument splitting and `PATH` lookup
happen implicitly, so I had nothing to write a test against.

### Failures Have to Be Handled

`Cargo.toml` forbids `unsafe` code and denies `unwrap`, `expect`, and `panic`.
So every failure is a `Result` I have to deal with, not a crash halfway through
a handoff. Shell has `set -euo pipefail`, which has well-known gaps.

### One File, and a Real Terminal to Test In

It ships as one stripped binary, built with thin LTO, for Homebrew and for
tarballs. The old version needed `install.sh` plus
`lib/install/{core,linux,mac}.sh`, and it needed `zsh` and `jq` on your machine.

The tests got better too. `portable-pty` runs the picker in a real
pseudo-terminal, which my shell test scripts could never do reliably.

## How I Knew the Rewrite Was Right

A rewrite is only worth shipping if it does what the old one did. So I froze the
zsh version at a tag called `shell-final`, and I used it as an oracle. I ported
the Rust version one piece at a time, from the bottom up, and after each piece
there's a commit like "Compare folder names with the shell launcher."

Those tests run the frozen scripts through zsh and compare the output byte for
byte. CI pins the exact commit of `shell-final`, fails if any test is skipped,
and fails if there are fewer than ninety comparisons. I merged the rewrite on
December 25, and I tagged 1.0.0 the next day.

The two versions disagree about the width of some characters, so I wrote those
down as known differences, and a test checks that they still differ. Other
differences are on purpose, and the code says so. `handoff` refuses a transcript
path that has control characters in it, and the comment above that check begins
with "Decided difference from the shell."

## Installing It

agent-deck is macOS only. The Homebrew and tarball builds are for Apple silicon,
so on an Intel Mac you build from source, which needs Rust 1.88 or newer. It
doesn't install agents either, so have Claude Code, OpenCode, or Pi installed
first.

```bash
brew install ryanjayleyva/tap/agent-deck
agent-deck --version
```

Use the full name. Homebrew only runs code from a third-party tap that you
trust, and the full name trusts just this formula. If you added my
[tap](https://github.com/ryanjayleyva/homebrew-tap) before, run
`brew trust --formula ryanjayleyva/tap/agent-deck` first.

Then link the folder that holds the Lua modules into your terminal's config
directory. If you use both terminals, make both links. They point at the same
install.

```bash
# Rex
mkdir -p ~/.config/rex
ln -sfn "$(brew --prefix)/share/agent-deck" ~/.config/rex/agent-deck

# WezTerm
mkdir -p ~/.config/wezterm
ln -sfn "$(brew --prefix)/share/agent-deck" ~/.config/wezterm/agent-deck
```

For Rex, add the `require` line from earlier to `init.lua`. Then run
`rex config check`, which loads the file without applying it, and
`rex config reload`, which applies it.

For WezTerm, this is a minimal `~/.wezterm.lua`. Merge it into yours if you
already have one, and press `CTRL-SHIFT-R` to reload the config.

```lua
local wezterm = require("wezterm")
local config = wezterm.config_builder()

require("agent-deck.integrations.wezterm").apply_to_config(config)

return config
```

The [README](https://github.com/ryanjayleyva/agent-deck#install) covers the
tarball and building from source, and
[`docs/install.md`](https://github.com/ryanjayleyva/agent-deck/blob/main/docs/install.md)
has the quarantine step for a tarball you download in a browser. The options for
the keys, `ratio`, and the popup size are the same as before. I added `bin`, for
when a module can't find the binary.

## If You're on the Old Version

1.0.0 is a hard break, so read this section before you upgrade.

| What        | Before (zsh)                             | Now (1.0.0)                              |
| ----------- | ---------------------------------------- | ---------------------------------------- |
| Module      | `require("rex-agent-launcher")`          | `require("agent-deck.integrations.rex")` |
| Popup chord | `ctrl+a>shift+y`                         | `ctrl+a>shift+3`                         |
| Pane chord  | `ctrl+a>shift+u`                         | `ctrl+a>shift+2`                         |
| Sessions    | `ctrl+a>shift+[`                         | `ctrl+a>shift+1`                         |
| Agents file | the one in the cloned repo               | `~/.config/agent-deck/agents.conf`       |
| Last agent  | `~/.local/state/rex-agent-launcher/last` | `~/.local/state/agent-deck/last`         |

The old chords do nothing now, and the old `key` option is an error, not a
warning. The remembered agent isn't migrated, so your first launch starts with
an empty memory. The
[changelog](https://github.com/ryanjayleyva/agent-deck/blob/main/CHANGELOG.md)
has the full list and a step-by-step migration.

Some things didn't make the trip.

- **The install menu is gone.** agent-deck doesn't install agents. Install the
  ones you want yourself.
- **It's three harnesses for now.** Claude Code, OpenCode, and Pi, as I
  explained above. Codex is planned, but it isn't there yet.
- **Linux isn't supported in 1.0.0.** If you're on Linux, stay on the zsh
  version, at the `shell-final` tag. The
  [old post](/posts/rex/i-built-a-rex-launcher-for-terminal-coding-agents/)
  still describes it, and it now says so at the top.

## So, Which One Do I Pick?

Both. In my first post I said I'd gladly give up a file if one tool did both
jobs. I don't have to give up either terminal, and I don't need to abandon one
to keep the other.

What made me feel I had to choose was my own launcher, because it only ran in
one terminal. Now it doesn't care which one it's in. What I'd have missed most
is `ctrl+a`, then `shift+2`, then `1`, the same three presses to start my first
agent, and they work in both.

If a third terminal shows up, I expect it to be another small Lua module on the
same binary, but I haven't tried one.

If something is off, or you have an idea,
[open an issue](https://github.com/ryanjayleyva/agent-deck/issues) or
[send a pull request](https://github.com/ryanjayleyva/agent-deck/pulls).

## Related Posts

- [I Built a Rex Launcher for Terminal Coding Agents](/posts/rex/i-built-a-rex-launcher-for-terminal-coding-agents/)
- [Will Rex Replace my WezTerm and Herdr Terminal Workflow?](/posts/rex/will-rex-replace-my-wezterm-and-herdr-terminal-workflow/)
- [Forty-Eight Lines of WezTerm Configuration](/posts/wezterm/forty-eight-lines-of-wezterm-configuration/)
- [Setting Up herdr for Agentic Development](/posts/herdr/setting-up-herdr-for-agentic-development/)
- [From tmux to herdr in the Age of AI](/posts/herdr/from-tmux-to-herdr-in-the-age-of-ai/)
