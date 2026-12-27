---
title: 'I Built a Rex Launcher for Terminal Coding Agents'
description:
  "I built a Rex launcher that starts Claude Code, Pi, or OpenCode in your
  current directory, installs the ones you're missing, and hands a session from
  one to another. Here's the setup, and what to do if it looks broken."
published: December 1, 2026
updated: December 26, 2026
tags: ['rex', 'terminal', 'agentic-workflow']
---

> **IMPORTANT:** This post describes the zsh version, which only worked in Rex
> and which I froze at a tag called `shell-final`. The launcher has since been
> rewritten in Rust and renamed agent-deck, and it works in WezTerm too. The
> chords, the module name, and the install all changed. For the current version,
> read
> [Rex Didn't Win, and Neither Did WezTerm](/posts/rex/rex-didnt-win-and-neither-did-wezterm/).
> I'm leaving this post as it was, for anyone who stays on the zsh version, and I
> won't update it again.

I said at the end of
[my last post about Rex](/posts/rex/will-rex-replace-my-wezterm-and-herdr-terminal-workflow/)
that Rex has an agent story I hadn't set up. I still haven't. What I did instead
was fix a smaller annoyance, which is starting an agent.

Every agent is a different command, and I can never remember which binary lives
where. I also don't enjoy typing `cd` into a project before I type the agent's
name. So I wrote a launcher, one chord that opens a picker and starts the agent
in the directory I'm already in.

When I first published this, the setup could look broken when it wasn't, because
the picker couldn't see agents whose `PATH` was set in `~/.zshrc`. That's fixed
now, but I'll still cover it, since it's the first place to look if the list
seems wrong.

I've updated this post since I first published it. The diagram below shows the
current layout, installing a missing agent from the picker works, there's a
chord that opens a browser of your Claude Code, OpenCode, or Pi sessions, the
picker now reads your shell's `PATH`, the launcher binds a close key for you, so
setup is one line, and it now supports three agents instead of 21. The section
near the end covers what I'm working on next.

## TL;DR

[rex-agent-launcher](https://github.com/ryanjayleyva/rex-agent-launcher) puts
Claude Code, Pi, and OpenCode behind one keypress. It opens as a popup or as a
pane on the right, lets you filter by name, and starts the agent in the focused
pane's directory. After cloning it, you add one line to `init.lua`, reload, and
press `ctrl+a>shift+y`. `ctrl+a>x` closes the picker. Since the first version,
the picker can install an agent you don't have on macOS and Linux, it asks your
own shell for its `PATH` so your agents are found, and a third chord,
`ctrl+a>shift+[`, lets you hand a Claude Code, OpenCode, or Pi session to a
different agent.

## What It Is

![Three Rex panes: handoff notes on the left, Neovim in the middle, and the agent launcher on the right](../../../assets/rex-agent-launcher-layout.svg)

It's a Lua module for Rex's `init.lua` and a zsh script that draws the list. The
module registers two actions for the picker, and each one opens it in a
different place. A third action opens the session browser, which I cover later.

| View          | Key              | What it does                                    |
| ------------- | ---------------- | ----------------------------------------------- |
| Popup         | `ctrl+a>shift+y` | floats over your work                           |
| Pane on right | `ctrl+a>shift+u` | splits the focused pane, so you keep it in view |

The popup is for quick starts. The pane is for when you want your terminal to
stay on screen while the agent runs beside it, which is how I'd run several
sessions side by side.

Here is what the picker does once it's open.

- Installed agents are listed first. The rest sit in a collapsed "Not installed"
  group.
- Typing filters the list by name.
- The agent you launched last is preselected and tagged `(Last used)`.
- The directory the agent will start in is shown under the title.
- A short description shows under the list when an agent has one.
- Selecting an agent you don't have opens a menu with the ways to install it.

It runs on macOS and Linux, and it needs `zsh`. I'll be upfront that I've only
used it on macOS. The Linux support is untested on real machines, and I'd like
to hear about it if something is off.

## Before You Clone

Three things need to be true first.

- **Rex is installed**, and `rex` works in your shell. The picker is a Rex
  config module, so there's nothing for it to attach to otherwise.
- **zsh is installed.** It ships with macOS. On Linux, it's `apt install zsh`,
  `dnf install zsh`, or `pacman -S zsh`. If it's missing, the popup says so and
  waits for `enter` instead of closing silently.
- **At least one agent is installed.** Not strictly required, because the picker
  can install one for you, but it's a lot more fun when you already have one.

## What to Do First After Cloning

The setup is four small steps. If the agent list looks wrong afterwards, the
section after them covers the usual cause.

### 1. Clone It into Your Rex Config Directory

```bash
git clone --branch shell-final https://github.com/ryanjayleyva/agent-deck \
  ~/.config/rex/rex-agent-launcher
```

The location matters. Rex reads `~/.config/rex/init.lua`, and the next step is a
`require`, so the repo has to sit where that file can find it.

### 2. Add One Line to `init.lua`

```lua
require("rex-agent-launcher").setup()
```

That's the whole integration. `setup()` registers the three actions and binds
four keys: the popup, the pane, the session browser, and a close key. Everything
else is optional.

### 3. Check and Reload

```bash
rex config check
rex config reload
```

As I wrote in my first Rex post, reload is manual. `rex config check` loads the
file without applying it, and a Lua syntax error fails the load while the server
keeps the last good config. Check first, then reload.

### 4. Press the Key

`ctrl+a>shift+y` opens the popup, and `ctrl+a>shift+u` opens the pane. Select an
agent and press `enter`. The third chord, `ctrl+a>shift+[`, opens the session
browser, which has its own section below. `ctrl+a>x` closes the popup or pane,
so you can always leave.

One assumption is hiding in those defaults. All four keys start with `ctrl+a`,
because that's my prefix. Rex's own defaults are different, so if you didn't
rebind to `ctrl+a`, those chords might not feel natural, or might not do what
you expect. Change them. It's one option, and I cover it below.

## If Every Agent Shows as Not Installed

This was the step that tripped people up in the first version, and it's mostly
handled now. The picker runs as `zsh -l`, a login shell. A login shell reads
`~/.zshenv` and `~/.zprofile`, but it doesn't read `~/.zshrc`, which is where a
lot of installers put their `PATH` line. So the picker used to start with a
smaller `PATH` than your terminal, and agents that worked fine in your shell
showed as not installed.

Now, before the picker starts, `lib/login-path.sh` asks your own shell
(`$SHELL`, or zsh if that isn't set) to run as an interactive login shell and
report its `PATH`. It reads the answer between markers, so anything your startup
files print is ignored, and it sources `~/.bashrc` itself for bash, which only
reads it when `~/.bash_profile` does. If the shell can't be run or says nothing,
the picker keeps the `PATH` it has.

So in most setups there's nothing to do. If every agent still shows as not
installed, export the directories in a file a login shell reads.

```bash
# ~/.zprofile
export PATH="$HOME/.local/bin:$PATH"
```

Use whatever directories your agents live in. On Linux, Homebrew needs the same
treatment. Put its `brew shellenv` line in `~/.zprofile`, or the picker won't
offer the Homebrew method.

## Your First Launch

Once it's open, these are the keys I reach for.

| Key             | Action                                         |
| --------------- | ---------------------------------------------- |
| `j` / `k`       | move down and up (arrow keys work too)         |
| `enter`         | launch the agent, or open its install page     |
| `1`-`9`         | launch the Nth installed agent                 |
| `ctrl+e`        | launch with extra arguments                    |
| `?` / `tab`     | show or hide the agents that are not installed |
| `/` or a letter | filter the agents by name                      |

The number keys go to the first nine installed agents, so with a couple of
agents installed, launching one is `ctrl+a>shift+y` and then `1`. That's the
"one keypress" in the title, if you count the chord as one.

Any letter except `j` and `k` starts a filter and becomes its first character.
`j` and `k` are movement keys, so press `/` first to filter by a name that
starts with one of them. The filter matches the start of any word in the name,
so `pi` finds Pi, and `code` finds Claude Code but not OpenCode, because no word
in OpenCode starts with it.

While you filter, `up` and `down` move, `enter` launches, `backspace` deletes a
character (or stops filtering when it's empty), and `esc` clears the filter.

The last agent you launched is stored by name in
`~/.local/state/rex-agent-launcher/last`, which is why it's preselected next
time. Most people use one or two agents, so this probably helps more than any of
the visual parts.

## Launching with Arguments

Press `ctrl+e` on an agent to type extra arguments before it starts, for example
to resume a session. The text is split like a shell would, so quoted values stay
together. A hint line above the prompt lists the arguments that agent accepts,
and `enter` on an empty line (or `ctrl+d`) cancels back to the list.

The arguments go straight to the agent, so what works depends on the agent. They
don't share one flag. Here's the table:

| Agent       | Continue the last session | Pick a session   |
| ----------- | ------------------------- | ---------------- |
| Claude Code | `--continue`              | `--resume`       |
| OpenCode    | `--continue`              | `--session <id>` |
| Pi          | `--continue`              | `--resume`       |

The README has the same table, and it's built from each agent's official docs,
so it can drift between versions. `<agent> --help` is the source of truth.

### Resuming a Claude Code Session

Select Claude Code, press `ctrl+e`, type `--resume`, and press `enter`. Claude
Code opens its own session list for the project.

From that list:

- Type to search the sessions.
- `space` previews a session before you open it.
- `enter` continues the selected session.
- `ctrl+r` renames it.
- `ctrl+b` shows only the current branch's sessions.
- `ctrl+a` shows every project, with the catch below.

Those keys belong to Claude Code, not to the launcher, so they can change with
its version. Other agents have their own resume flags, and the table above has
them.

There's one catch worth knowing. The picker starts the agent in the focused
pane's directory, and a resume only works for sessions from that project, or
other worktrees of the same repo. In Claude Code, you can press `ctrl+a` in the
`--resume` list to see sessions from every project, but selecting one from
another project doesn't resume it. It copies a
`cd <dir> && claude --resume <id>` command to your clipboard instead, and may
exit. To resume it, open the picker in that project's directory.

## Continue a Session in Another Agent

Resuming only works inside the agent that started the session. Sometimes I want
a different agent to pick up where a Claude Code, OpenCode, or Pi session left
off, so I added a third chord for it. `ctrl+a>shift+[` opens a session browser
in a pane on the left, the same size as the picker's pane on the right.

```text
╭───────────────────────────────────────╮
│ Claude Sessions                       │
├─ ~/Developer/my-app (2) ──────────────┤
│ 2m   Add the session browser          │
│ 1d   fix the login redirect           │
├───────────────────────────────────────┤
│ Pi Sessions                           │
├─ ~/Developer/my-app (1) ──────────────┤
│ 2h   Fix login bug                    │
╰───────────────────────────────────────╯
```

Each agent has a section, in alphabetical order, and a section only shows up
when that agent has sessions. In a section, every project folder is a group,
with the focused pane's directory first. Each row shows how long ago the session
was last used and its title, which is the one the agent gave it, or else your
first message.

| Section     | Sessions are read from                                      | Title                                                      |
| ----------- | ----------------------------------------------------------- | ---------------------------------------------------------- |
| Claude Code | `~/.claude/projects` (`$CLAUDE_CONFIG_DIR/projects` if set) | the one Claude Code gave it, else your first message       |
| OpenCode    | the SQLite database `~/.local/share/opencode/opencode.db`   | the session title                                          |
| Pi          | `~/.pi/agent/sessions`                                      | the name you gave it with `/name`, else your first message |

A Pi session is a tree in one file, so the preview also shows a branch you went
back from. OpenCode keeps its sessions in a database, not in files, so the
browser reads it with `sqlite3`, which macOS includes, and `jq`.

| Key       | Action                                                  |
| --------- | ------------------------------------------------------- |
| `j` / `k` | move down and up (arrow keys work too)                  |
| `g` / `G` | jump to the first or the last session                   |
| `space`   | show or hide a preview of the session's latest messages |
| `enter`   | copy the prompt below and keep the browser open         |
| `esc`     | close the preview, or the browser when it's closed      |
| `q`       | close the browser                                       |

The prompt it copies is one line.

```text
Read /Users/you/.claude/projects/<project>/<session-id>.jsonl for context on the previous task.
```

For Pi the path is
`/Users/you/.pi/agent/sessions/--<project>--/<timestamp>_<session-id>.jsonl`.
For OpenCode it's
`/Users/you/.cache/rex-agent-launcher/opencode/<session-id>.jsonl`, a copy of
the session that the browser writes when you press `enter`, because there's no
file to point at otherwise.

The browser stays open, so the flow I use is to open the picker on the right
with `ctrl+a>shift+u`, start any agent that can read files, paste the prompt,
and go back to the browser for another session. The path is absolute because an
agent's file reader may not expand `~`.

Two things to know. The titles and the preview need [`jq`](https://jqlang.org),
and without it the rows show the session ID. And the prompt only holds the path,
but the transcript it points to has everything that was shown in that session,
including any tokens or secrets. For Claude Code and Pi that's the transcript
the agent already keeps. For OpenCode it's the copy in
`~/.cache/rex-agent-launcher/opencode`, which only you can read, and it stays
there until you delete it. Nothing leaves your machine unless the agent you
paste it into sends it to its model.

Without Rex, `bin/handoff` prints and copies the same prompt. It uses the Claude
Code session it runs in, or else the most recent one for the current directory,
or the session ID or `.jsonl` file you pass. Add `--agent pi` or
`--agent opencode` to look in their sessions instead. Neither sets a session ID
in its environment, so they use the most recent session for the directory, or
the ID or file you pass.

Those three are the agents whose sessions you can browse today. Any agent that
can read a file can receive the prompt.

## Adding Your Own Agent

Agents live in
[`agents.conf`](https://github.com/ryanjayleyva/rex-agent-launcher/blob/main/agents.conf),
one per line, with `|` between fields.

```text
Display name|binary[,alt-binary]|install url[|description[|args hint]]
```

For example:

```text
My Agent|my-agent,ma|https://example.com/install|A short description|--continue  --model <name>
```

- The first binary found on `PATH` wins, so you can list alternates.
- The description is optional and shows under the list.
- The args hint is optional and shows when `ctrl+e` asks for arguments. Leave
  the description empty to give a hint without one: `Name|bin|url||hint`.
- Blank lines and lines that start with `#` are ignored. The picker sorts the
  list alphabetically, so the order in the file doesn't matter.

If you edit the file that ships with the repo, `git pull` will eventually
conflict with you. The module takes an `agents` option for a different path, so
I'd copy `agents.conf` somewhere of your own and point to it.

```lua
require("rex-agent-launcher").setup({
  agents = os.getenv("HOME") .. "/.config/rex/my-agents.conf",
})
```

## Changing the Keys

Each of the four keys is an option you pass to `setup()`.

| Option         | Default          | Opens                   | Action              |
| -------------- | ---------------- | ----------------------- | ------------------- |
| `popup_key`    | `ctrl+a>shift+y` | picker as a popup       | `launch_agent`      |
| `pane_key`     | `ctrl+a>shift+u` | picker in a right pane  | `launch_agent_pane` |
| `sessions_key` | `ctrl+a>shift+[` | session browser         | `browse_sessions`   |
| `close_key`    | `ctrl+a>x`       | closes the focused pane | `pane.close`        |

Set the ones you want to change and leave out the rest.

```lua
require("rex-agent-launcher").setup({
  popup_key = "ctrl+space>a",
  pane_key = "ctrl+space>u",
  sessions_key = "ctrl+space>s",
  close_key = "ctrl+space>x",
})
```

To bind them yourself, pass `false` and bind the action. Here every key is bound
by hand.

```lua
require("rex-agent-launcher").setup({
  popup_key = false,
  pane_key = false,
  sessions_key = false,
  close_key = false,
})

rex.bind("ctrl+b>a", "launch_agent")
rex.bind("ctrl+b>u", "launch_agent_pane")
rex.bind("ctrl+b>s", "browse_sessions")
rex.bind("ctrl+b>x", "pane.close")
```

You can mix both ways. Turn off only the keys you want to bind yourself and
leave the rest at their defaults. If you already bind `pane.close` yourself, set
`close_key = false` so the launcher doesn't add a second one.

`popup_key` used to be called `key`. The old name still works through February
2027 and is removed in March 2027. If your `init.lua` still sets `key`, rename
it before then, or the popup falls back to the default `ctrl+a>shift+y`.

Two more options are worth knowing. `ratio` is the share of the width the
existing pane keeps when the picker opens on the right, from 0 to 1, and it
defaults to `0.65`, so the picker takes the right 35%. `bounds` is the popup's
size as `{ x, y, width, height }` fractions, and it defaults to
`{ 0.1, 0.1, 0.8, 0.8 }`.

## Updating

`shell-final` is a tag and won't change, so there's nothing to pull for a clone
made the way the setup above shows. If you cloned the old `main` branch earlier,
pull and reload.

```bash
git -C ~/.config/rex/rex-agent-launcher pull
rex config reload
```

If it's a submodule of your dotfiles, this moves it forward, and then you commit
the new pointer.

```bash
git submodule update --remote rex-agent-launcher
```

Nothing tells you when there's an update, so watch the repo's releases or check
back now and then.

## How It Works

I like knowing what a config module does before I put it in my `init.lua`, so
here's the short version.

`init.lua` in the repo registers three actions with `rex.action`. Each one
builds a terminal block that runs a script, and they differ in which script and
where it opens. `launch_agent` calls `rex.session.new_layer`, which gives you
the popup. `launch_agent_pane` and `browse_sessions` call
`rex.session.new_split`, which gives you a pane, on the right for the picker and
on the left for the session browser. All three start their script through a
small `sh` wrapper that checks for zsh, asks `lib/login-path.sh` for your
shell's `PATH`, and then `exec`s `zsh -l`. `setup()` also binds the close key to
Rex's own `pane.close`, so there's no launcher code behind that one.

The directory is the interesting part. Rex's `pwd` only knows about a directory
the shell has announced, so it's empty for shells without that integration. When
that happens, the module asks the OS where the foreground program is, and then
where the shell is. If neither is known, the picker just starts where it starts.

The picker is a zsh script in `bin/agent-picker`. It reads `agents.conf`, looks
for each binary with zsh's `$commands`, draws the list, and `exec`s the agent
when you pick one. Because it `exec`s, the picker is replaced by the agent and
doesn't sit in the background. The session browser is another zsh script,
`bin/session-browser`, and the parts that are specific to an agent, like where
its sessions live, are in a reader per agent, `sessions/claude.zsh`,
`sessions/opencode.zsh`, and `sessions/pi.zsh`. The browser loads all of them,
and each one gets a section.

## Installing from the Picker

In the first version of this post, picking an agent you didn't have opened its
install page, and I said I was building something better. That's merged now.
Pressing `enter` on an agent you don't have opens a small menu with the ways to
install it.

```text
 Install OpenCode with
   Homebrew     brew install opencode
   curl         curl -fsSL https://opencode.ai/install | bash
   Install page https://opencode.ai/docs/
 j/k move  enter install  esc cancel
```

Pick one and the installer's own output shows in the terminal. Then `enter`
takes you back to the list, and the agent now sits under "Installed". `esc`
cancels without installing anything.

It's `bin/install.sh` and a script per OS in `lib/install/`.

- **`install.sh`** is the dispatcher. It looks at `uname`, picks `mac.sh`,
  `linux.sh`, or `windows.sh` from `lib/install/`, and `exec`s it. If an OS has
  no installer, it exits with status `3` and the picker falls back to the
  install page. That means nothing gets worse on a system I haven't written for
  yet.
- **`mac.sh` and `linux.sh`** know how each of the three agents installs on that
  OS, which is Homebrew or the vendor's curl installer, with the install page as
  the fallback. The steps they share live in `core.sh`.

A few choices in there matter to me.

- **The commands are shown before they run.** Each row of the menu has the
  command next to it, so you can see what you're about to start.
- **Homebrew only shows up when it's installed.** The install page is always the
  last row.
- **curl downloads first.** The vendor's script goes to a temporary file and
  then runs, so a dropped connection can't run half a script.
- **The names are a table, not a guess.** Pi is `pi-coding-agent` in Homebrew,
  and Claude Code is a cask called `claude-code`, so I looked each one up and
  kept them in the scripts. I checked them on November 30, and they can drift.
- **Linux has no casks.** Homebrew on Linux only has formulae, so Claude Code,
  which macOS installs with a cask, is curl-only there.

You can also run the scripts yourself.

```sh
bin/install.sh opencode --options        # list the ways, as "method|command"
bin/install.sh opencode --method brew    # install with one of them
```

An exit status of `1` means an unknown agent, `2` means the agent has no
automated install, and `3` means your OS has no installer yet.

## What I'm Working On

Two things are still open.

- **Codex.** It's the last agent I plan to add. The launcher part is a few
  lines, but the session reader needs a real Codex session on disk to read the
  format from, and I haven't set up an account for it yet.
- **`install-windows.sh`.** It doesn't exist yet, and `install.sh` already
  points at it.

The `PATH` hint I wanted turned into a real fix. Instead of telling you to move
an export, the picker now asks your shell for its `PATH` itself, and a test for
that runs in CI on Linux and macOS.

## When Something Looks Wrong

| What you see                       | What's probably going on                                           |
| ---------------------------------- | ------------------------------------------------------------------ |
| Every agent shows as not installed | Your shell couldn't report its `PATH`. Export it in `~/.zprofile`. |
| The key does nothing               | You didn't `rex config reload`, or the chord isn't your prefix.    |
| "needs zsh" in the popup           | Install zsh, then try again.                                       |
| Session rows show IDs, no preview  | Install `jq`. OpenCode sessions need `sqlite3` too.                |
| An install page didn't open        | No graphical session. The picker prints the URL instead.           |
| "Skipped N malformed line(s)"      | A line in `agents.conf` doesn't have three to five fields.         |
| Can't get out of the popup         | You set `close_key = false` and bound no `pane.close` of your own. |

## Contributing

I'm keeping the agent list small on purpose, so I'm not looking for support for
more agents. A bug report is the most useful help right now, especially from
Linux, where I haven't watched it work.

If you want to hack on it, `tests/run.sh` runs every `tests/test-*.sh`, and CI
calls it. Also enable the pre-commit hook after cloning.

```sh
git config core.hooksPath .githooks
```

It runs `rex config check` against the repo's own `init.lua` and blocks the
commit if it fails. It's the same instinct as the hook in my own config repo.

## What I Can't Say Yet

- **Linux is untested.** I've used it on macOS only. The code handles Linux
  differences like the locale and `xdg-open`, but I haven't watched it work.
- **Installing from the picker has no Windows installer.** It works on macOS and
  Linux. The Linux installer is untested on real machines like the rest.
- **Windows isn't supported.** It's on my list, and not started.
- **OpenCode is lightly tested.** Its reader passes its tests and works on the
  one small session on my machine, and that's all I've tried it on.
- **Session browsing covers three agents.** Other agents' sessions aren't read,
  and I don't plan to add more after Codex.
- **The argument table can drift.** It comes from each agent's docs, and agents
  change their flags.

## Wrapping Up

Setup is a clean `require` line and a reload. If every agent shows as not
installed, put your `PATH` in `~/.zprofile`. After that, it's `ctrl+a>shift+y`,
a number, and you're in your agent. When you want a different one to pick up an
old session from Claude Code, OpenCode, or Pi, it's `ctrl+a>shift+[`.

If something is off, or you have an idea,
[open an issue](https://github.com/ryanjayleyva/rex-agent-launcher/issues) or
[send a pull request](https://github.com/ryanjayleyva/rex-agent-launcher/pulls).

## Related Posts

- [Will Rex Replace my WezTerm and Herdr Terminal Workflow?](/posts/rex/will-rex-replace-my-wezterm-and-herdr-terminal-workflow/)
- [Setting Up herdr for Agentic Development](/posts/herdr/setting-up-herdr-for-agentic-development/)
- [From tmux to herdr in the Age of AI](/posts/herdr/from-tmux-to-herdr-in-the-age-of-ai/)
