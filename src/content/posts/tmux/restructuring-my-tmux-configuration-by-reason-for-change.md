---
title: 'Restructuring My Tmux Configuration by Reason for Change'
description:
  'A walkthrough of my small, plugin-free tmux configuration on macOS with tmux
  3.8 from Homebrew, split into six files by reason for change, now back on
  stock keys with one agent pane toggle, plus a short look at what I used to
  have.'
published: September 11, 2026
updated: December 13, 2026
tags: ['tmux', 'shell', 'macos']
---

> **Update, December 2026:** I reset my bindings to stock tmux. The `C-a`
> prefix, the no-prefix Neovim navigation, the wrapper session and the pi popup
> are gone, and the post below describes what replaced them. I'm still working
> out how I'll do agentic coding in 2027. WezTerm alone might be enough, I might
> keep WezTerm and tmux, or I might move to herdr or Rex. Until that settles, I
> want tmux close to stock. The old setup lives on in
> [What I Used to Have](#what-i-used-to-have).

This used to be a single `~/.tmux.conf`. It is now six small files, split by
reason for change. Keys live in `bindings.conf`, looks in `statusline.conf`,
behavior in `options.conf`. When I want to change how a key behaves I know the
file before I open an editor. The edit loop is find the file, change a line,
press `C-b r`.

This is not a big config. The six files add up to 118 lines, comments and blank
lines included, and about forty of those are a reference comment I'll get to
below. It is short enough to read top to bottom in one sitting. Splitting it is
not about escaping an unmanageable file. It is a structure I carry through
`~/dotfiles-macos`, where the Neovim config and the shell config follow the same
rule. Small files, one concern each, linked with `stow`.

This runs on macOS with tmux 3.8 from Homebrew. Where something is
version-dependent or machine-specific, I say so. There is no plugin manager
involved and no plugin at all.

## TL;DR

There isn't much to my tmux configuration. A six-line `tmux.conf` sources five
files (options, terminal, bindings, agent session, status line), and
`~/.config/tmux` is a symlink to the `.config/tmux` directory in my dotfiles
repo, so tmux finds it through its normal config discovery.

I don't use a plugin manager, and there are no plugins. The bindings are close
to stock now. The prefix is `C-b` again, `h`, `j`, `k` and `l` move between
panes, and `H`, `J`, `K` and `L` resize them. One extra binding, `Y`, opens a
coding agent pane on the right, jumps to it when it exists and jumps back when
I'm already in it.

It's not meant to be a universal tmux setup. It's a small baseline I can read in
one sitting, and the files are split so it stays easy to edit.

## Configuration Layout

The source of truth lives in my `~/dotfiles-macos` repo.

```bash
~/dotfiles-macos/.config/tmux/
├── tmux.conf          # thin orchestrator
├── options.conf       # session and input behavior
├── terminal.conf      # terminal capabilities
├── bindings.conf      # keys
├── agent-sessn.conf   # agent pane toggle
└── statusline.conf    # status line
```

`~/.config/tmux` is a symlink to that directory, created by running `stow .`
from the repo root. There is no `~/.tmux.conf`, and `XDG_CONFIG_HOME` is not
set. tmux also looks for `~/.config/tmux/tmux.conf`, and on this machine that is
the only location that exists, so the symlink is the config tmux reads.

The orchestrator is the whole config set.

```conf
# Load shared portable config files
source-file -F "#{d:current_file}/options.conf"
source-file -F "#{d:current_file}/terminal.conf"
source-file -F "#{d:current_file}/bindings.conf"
source-file -F "#{d:current_file}/agent-sessn.conf"
source-file -F "#{d:current_file}/statusline.conf"
```

The orchestrator does nothing but list the files in order. `current_file` is the
file tmux is reading right now, and `d:` takes its directory, so each line finds
its sibling without a hardcoded path. The directory could move and `tmux.conf`
wouldn't care. The reload binding below isn't as clean, and I'll say why when I
get there.

## Configuring Options

`options.conf` sets session and input behavior.

```conf
# Number windows and panes from 1, to match the keyboard
set -g base-index 1
setw -g pane-base-index 1
set -g renumber-windows on

# The default is 2000 lines
set -g history-limit 1000

# How long a repeatable binding (bind -r) stays active after a keypress
set -g repeat-time 1000

# Disable mouse
set -g mouse off

# Turn tmux extended-keys on
set -g extended-keys on
set -g extended-keys-format csi-u
```

Windows and panes start at 1 with `base-index` and `pane-base-index`, not the
default 0, so the numbers match the row on the keyboard. `renumber-windows`
closes the gap when you kill a window, so your `C-b <number>` habit stays
accurate.

`history-limit` is how many lines of scrollback each pane keeps. The default is
2000, and I lowered it to 1000.

`repeat-time` is the one that connects to another file. It is how long, in
milliseconds, a `bind -r` binding stays live after you press it. The default is
500, and I raised it to a full second. The resize keys in `bindings.conf` are
the ones that read it.

`mouse off` is the tone of the whole config. Everything is keyboard-driven.
Panes are resized, selected, and copied entirely by key, so the mouse is dead
weight once it is off. It is also the default on tmux 3.8, so this line is
explicit rather than corrective, and it keeps the config from depending on that.

`extended-keys` needs a recent tmux, and `extended-keys-format` is a later
addition. With the `csi-u` format, terminal apps get distinct key events instead
of losing modifiers. On a bare tmux 3.8 I checked that `extended-keys` is off
and the format is `xterm`, so both lines change behavior.

## Configuring the Terminal

`terminal.conf` is about what the terminal underneath can actually do. It used
to be eight lines and it is now two.

```conf
# 24-bit color in terminals whose TERM is xterm-256color
set -as terminal-features ",xterm-256color:RGB"
```

`terminal-features` is the newer way to tell tmux what a terminal supports, and
it replaces the `terminal-overrides` strings I used to write by hand. This line
says that a terminal reporting `xterm-256color` can do 24-bit color, so tmux
passes truecolor through. Without it, colors can degrade to the 256-color
palette.

That is the whole file. The undercurl entries and the explicit
`default-terminal` are gone, and I'll come back to them later.

## Configuring Bindings

`bindings.conf` is where the muscle memory lives, and it is now close to stock.

```conf
# Default prefix
set -g prefix C-b
bind C-b send-prefix

# Prefix + r reloads the config
bind r source-file ~/.config/tmux/tmux.conf \; display-message "Config reloaded"

# Pane navigation: prefix + h/j/k/l
bind h select-pane -L
bind j select-pane -D
bind k select-pane -U
bind l select-pane -R

# Resize panes: prefix + H/J/K/L (repeatable, keep pressing without prefix)
bind -r H resize-pane -L 5
bind -r J resize-pane -D 5
bind -r K resize-pane -U 5
bind -r L resize-pane -R 5
```

The prefix is `C-b`, the tmux default. The `set` and the `bind` are redundant on
a stock install, and I keep them so the file says what the prefix is without
making you remember it. Splits are stock too. `%` goes left and right, and `"`
goes top and bottom. I don't bind anything for them.

`C-b r` re-sources `tmux.conf`, which pulls all five files again, and it now
prints "Config reloaded" so I know it landed. Editing `bindings.conf` then
reloading once is the entire edit loop. No server restart, no plugin manager, no
rehash. This is the one place the path is still hardcoded to
`~/.config/tmux/tmux.conf`, which means the orchestrator is portable and the
reload key is not.

Pane navigation swaps the arrow keys for `h`, `j`, `k` and `l`, which is the
only real deviation from stock besides reload. The cost is that `l` used to be
last-window, and it isn't any more.

Resize is the capital version of the same four keys. The `-r` makes the binding
repeatable, so after one `C-b L` I can keep tapping `L` without the prefix, for
as long as `repeat-time` allows. Each press moves the pane five cells.

### The Reference Comment

About forty lines of `bindings.conf` are a comment, and none of it is active.

```conf
# REFERENCE ONLY (nothing below is active config): default tmux keys, all
# pressed after the prefix (Ctrl-b). Use as the checklist when setting up the
# same keybinding style in herdr, rex, and wezterm.
#
# Windows (tabs)
#   c        new window
#   ,        rename window
#   ...
```

It lists the default tmux keys for windows, sessions, panes and a few
miscellaneous ones, and it ends with a note on the only places I deviate from
stock. I wrote it as a checklist. When I set up the same key style in WezTerm,
herdr or Rex, I read this and ask whether each key has an equivalent. It counts
toward the 118 lines and does nothing for tmux itself, which is why I called it
out at the top.

## Configuring the Agent Pane

`agent-sessn.conf` is the only file here that does something stock tmux doesn't.
One binding, `Y`, with three behaviors.

```conf
bind Y {
  set -gF @agent_pane '#{P:#{?#{@agent},#{pane_id},}}'
  if -F '#{@agent_pane}' {
    if -F '#{@agent}' {
      select-pane -l
    } {
      select-pane -t '#{@agent_pane}'
    }
  } {
    if -F '#{==:#{window_panes},1}' {
      split-window -v -d -l 26% -c '#{pane_current_path}'
    }
    split-window -h -f -l 32% -c '#{pane_current_path}' 'if command -v pi >/dev/null; then exec pi; else exec claude; fi'
    set -p @agent 1
  }
}
```

The trick is a pane option called `@agent`. When the binding opens an agent pane
it tags that pane with `@agent`, and the next press finds it by looking for the
tag. The first line walks every pane in the current window and stores the id of
the tagged one, if there is one.

From there it is three cases.

- **No agent pane in this window.** It opens one, full height and 32% wide on
  the right. If the window is a single pane, it first adds a blank pane below,
  26% tall, with `-d` so focus stays put. It runs `pi` if it is installed and
  falls back to `claude`.
- **An agent pane exists and I'm somewhere else.** It jumps to it.
- **I'm already in the agent pane.** It jumps back to the previous pane with
  `select-pane -l`.

That is the whole replacement for the wrapper session and the popup I used to
have. It builds the layout when I ask for it, it keeps the agent next to the
work and not over it, and one key gets me there and back. The braces and the
`-F` flag are why this config needs a recent tmux.

## Configuring the Status Line

`statusline.conf` keeps the chrome honest.

```conf
# Configure status line and window styling
set -g status-position top
set -g status-justify absolute-centre
set -g status-style "bg=default"
set -g window-status-current-style "fg=blue bold"
set -g status-right ""
set -g status-left ""
```

The status line sits at the top, not the bottom. `bg=default` makes it
transparent, which means it blends with the terminal background instead of
drawing a bar. The current window is bold blue, and the left and right sides
carry no clock, no hostname, and no session name. The only thing on screen is
which window you are in. It used to be yellow, and I changed it to blue.

## What I Used to Have

The first version of this post had more in it. I removed all of it when I reset
the bindings to stock, and I'd rather list it than let it disappear.

**A `C-a` prefix.** `C-b` is a stretch and `C-a` sits under the left hand. The
cost was that a literal Ctrl-A in an app needed two presses. I paid that for
years. I now run the default, because I'm still exploring other tools for
agentic coding and I'd rather not carry a prefix I'd have to rebuild in each
one.

**`|` and `-` for splits.** Both matched the shape of the split. I unbound `%`
and `"` to make room for them. I'm back on `%` and `"` now.

**Neovim pane navigation without the prefix.** This was the tmux half of
`vim-tmux-navigator`. `C-h`, `C-j`, `C-k` and `C-l` were bound with `-n`, and an
`is_vim` check looked at the processes on the pane's tty.

```conf
is_vim="ps -o state= -o comm= -t '#{pane_tty}' | grep -iqE '^[^TXZ ]+ +(\\S+/)?g?\\.?(view|l?n?vim?x?|fzf)(diff)?(-wrapped)?$'"
bind -n C-h if-shell "$is_vim" 'send-keys C-h' 'select-pane -L'
```

If the pane was running vim, nvim or fzf, tmux sent the key through and the
plugin on the Neovim side decided whether to move between splits or hand control
back. If not, tmux selected the pane itself. The same four keys worked across
Neovim splits and tmux panes. The price was that `C-l` stopped clearing the
screen everywhere else.

**A wrapper session.** A `tmux-s` alias ran a script that built a `dev` session
with a big main pane, a 10% strip on the right and a 10% strip below. It used
`=` on the session name so tmux matched it exactly.

**A pi popup.** `C-a y` hashed the current directory into a session name,
`pi-<hash>`, started pi in a detached session on the first press, and attached
to it in an 80% popup on every press after that. State survived and nothing was
spawned into the working pane. The cost was a detached session per directory
that stayed around until I killed it by hand.

**A longer options and terminal file.** `mode-keys vi`, `escape-time 10` and
`focus-events on` were in `options.conf`. `terminal.conf` set `default-terminal`
to `tmux-256color` and carried the `Smulx` and `Setulc` strings for undercurl,
which is how Neovim got curly diagnostic underlines through tmux. I dropped
these when I simplified the files, and I'd put them back the day something
misbehaves.

The two scripts, `tmux-sessionaire.sh` and `pi-launcher.sh`, are still in my
dotfiles repo, and nothing calls them any more. Depending on where the
exploration lands, they may get deleted to keep the repo clean.

## Tradeoffs and Caveats

**Mouse is entirely off.** No drag-selecting, no mouse wheel scrollback inside
panes, no click-to-focus. Keyboard only. That is a deliberate choice, and some
people will rightly hate it.

**The agent pane depends on pi or claude.** It runs `pi` if it exists and
`claude` if not, and it does nothing sensible if neither is installed. The sizes
are hardcoded, 32% and 26%, because they are the ones I want.

**The agent pane dies with the agent.** The pane runs the agent directly, so
when the agent exits the pane closes with it. Pressing `Y` again starts a fresh
one. That is the opposite of the old popup, which kept state around. Nothing
survives here, and nothing is left behind either.

**The agent pane is per window.** The lookup only walks the current window, so
each window gets its own.

**`l` no longer jumps to the last window.** Pane navigation took it.

**The reload key is hardcoded.** `tmux.conf` finds its siblings from wherever it
lives, and `C-b r` still points at `~/dotfiles-macos/.config/tmux/tmux.conf`.
Move the directory and reload breaks first.

**The status line tells you almost nothing.** No clock, no hostname, no session
name. The only glanceable data is the highlighted current window. Useful signals
were traded away for a quiet screen.

## Where I Landed

The load order is this.

```text
1. options
2. terminal
3. bindings
4. agent-sessn
5. statusline
```

Nothing here reads a value that an earlier file wrote. `terminal.conf` used to
be the exception, when the overrides had to build up in order, and it is now a
single line. Even `repeat-time` is only read when a key is pressed, not when the
files load. Every file would survive reordering.

I won't pretend the split is required. tmux would load a single `~/.tmux.conf`
with the same result, and at 118 lines, forty of them a comment, you could read
it all in one sitting. One file is the reasonable default, and I have no
argument against it for a config that small.

I keep six files anyway, for three reasons that hold even at this size.

The first is diff scoping. A change to keys touches `bindings.conf` and nothing
else, so every commit and every git log entry names the concern that moved. This
paid off when I reset the bindings. The whole thing was a handful of commits to
one file, and the history reads like what happened.

The second is consistency with the rest of `~/dotfiles-macos`. The Neovim config
and the shell config follow the same shape, small files, one concern each,
linked through stow. When the tmux files follow the same rule, the structure of
the whole environment is learnable once.

The third is that the split is nearly free. Reloading re-parses all six files in
a blink, and the orchestrator is five obvious lines, so the cost is the tiny
mental jump from one file to another. I would merge the files back if the
equation ever flips. If the config shrank further or I stopped editing keys, the
extra structure might no longer be worth it. So far, the seams keep paying.

This is small enough to understand, structured enough that I know where to edit
it, and close enough to stock that I'm not fighting it.

That's really the point of the configuration. The files aren't necessary, and
the split doesn't remove the thinking. I still have to stop and ask which file a
change belongs in. What it does is shrink the question. The answer is one of six
names, and the concern usually points straight at it.

## Related Posts

- [The Zsh Configuration I Can Reason About](/posts/zsh/the-zsh-configuration-i-can-reason-about/)
- [Forty-Eight Lines of WezTerm Configuration](/posts/wezterm/forty-eight-lines-of-wezterm-configuration/)
- [Setup Neovim from Scratch with Native vim.pack and LSP](/posts/neovim/setup-neovim-from-scratch-with-native-vim-pack-and-lsp/)
