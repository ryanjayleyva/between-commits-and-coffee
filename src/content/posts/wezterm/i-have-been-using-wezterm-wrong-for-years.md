---
title: 'I Have Been Using WezTerm Wrong for Years'
description:
  'I treated WezTerm as a window for years. Then I read the docs, found a
  multiplexer, and built my own tmux-style leader and Lua workspace switcher on
  it, and I explain why I stopped before persistence.'
published: December 13, 2026
tags: ['wezterm', 'terminal', 'macos']
---

Today I added two hundred and twenty-one lines to a file I had promised to keep
small. None of them describe the window.

The file was
[forty-eight lines of configuration](/posts/wezterm/forty-eight-lines-of-wezterm-configuration/),
and it bound no keys. It is now 269 lines, and most of the growth is behavior.
There is a leader key, a set of pane bindings, a resize mode and a workspace
switcher written in Lua. I did not plan it. I opened the WezTerm docs to look
something up and kept reading.

## TL;DR

WezTerm has always had panes, tabs and workspaces. I never used them, and I have
now wired them up myself. I built a tmux-style `Ctrl-a` leader, kept apart from
tmux's `C-b` so the two can run together or alone, that drives splits, pane
navigation, tabs and workspaces. The keys follow stock tmux where they can. A
short Lua function builds a fuzzy workspace switcher on top of `wezterm.mux`. I
stopped before persistence, because Rex ships that out of the box and I did not
want to rebuild it by hand. The tradeoff is that the file stopped being a set of
preferences, and I'm fine with that for now.

## Why I Kept Reading

For years the terminal was a window to me. It showed text, and it stayed out of
the way. That is what the forty-eight lines were for, and I stand by them as a
description of how I used it.

What changed is that I'm exploring how I want to do agentic coding in 2027. I
have been trying herdr and Rex, and I reworked my tmux config to sit close to
stock. Somewhere in that pile, the question became obvious. If I'm going to
choose one tool to hold my panes and sessions, I should know what the tool I
already have can do.

So I read the [WezTerm docs](https://wezterm.org/index.html) properly, from the
top. The surprise was how much was already there. Panes, workspaces, key tables,
a command palette, a copy mode, all in the terminal, all driven from Lua. I had
been using one-tenth of it.

## The Leader Key

```lua
leader = {
	key = "a",
	mods = "CTRL",
	timeout_milliseconds = 1000,
},
```

The leader is `Ctrl-a`, held for one second after the press. The docs don't hand
me a tmux-style setup. I built this one on purpose, because I have used tmux for
years and I want to manage things the same way here. Splits are `%` and `"`,
panes move with `h`, `j`, `k` and `l`, `z` zooms, `x` closes, `c` opens a tab,
and `1` through `9` jump to one. The digits are a loop at the bottom of the file
instead of nine copied entries.

![A WezTerm window with a focused shell pane on the left, two dimmed panes on the right, and the Ctrl-a key bindings below](../../../assets/wezterm-panes-layout.svg)

I still run WezTerm and tmux together, so the two prefixes must not clash. tmux
is back on `C-b`, and WezTerm takes `C-a`. That also leaves the choice open. I
can use WezTerm alone on a given day, or put tmux inside it, and neither setup
needs a key changed. Pressing the leader twice sends a literal `Ctrl-a` to the
program underneath, the same trade I used to make in tmux.

Resize is the one place WezTerm does it differently, and I like it better. `r`
enters a key table, and inside it `h`, `j`, `k` and `l` move the pane edge by
five cells at a time. `Escape` or `Enter` leaves. The table times out after
three seconds, so forgetting to leave costs nothing.

The tab bar is still hidden, and I have not missed the strip yet.

## Workspaces

This is the part that pulled me in. A WezTerm workspace is a named group of
windows, tabs and panes, and `wezterm.mux` is the Lua API that lists and
switches them. That gave me what I used to build with a shell script, without a
shell script.

```lua
local show_workspace_switcher = wezterm.action_callback(function(window, pane)
	local current_workspace = window:active_workspace()
	local choices = {}
	local workspace_names = wezterm.mux.get_workspace_names()
	table.sort(workspace_names)

	for _, workspace_name in ipairs(workspace_names) do
		local is_current = workspace_name == current_workspace
		local text_color = is_current and "#FFFF60" or "#40FFFF"

		table.insert(choices, {
			id = workspace_name,
			label = wezterm.format({
				{ Foreground = { Color = text_color } },
				{ Attribute = { Intensity = is_current and "Bold" or "Normal" } },
				{ Text = is_current and ("● " .. workspace_name) or workspace_name },
			}),
		})
	end

	window:perform_action(
		act.InputSelector({
			title = "Workspaces",
			description = "Enter = switch, / = filter, Esc = cancel",
			fuzzy = true,
			fuzzy_description = wezterm.format({
				{ Foreground = { Color = "#80A0FF" } },
				{ Attribute = { Intensity = "Bold" } },
				{ Text = "RJ Leyva Dev Workspaces: " },
			}),
			choices = choices,
			action = wezterm.action_callback(function(inner_window, inner_pane, workspace_id)
				if workspace_id then
					inner_window:perform_action(act.SwitchToWorkspace({ name = workspace_id }), inner_pane)
				end
			end),
		}),
		pane
	)
end)
```

`leader s` opens it. The names are sorted, the current workspace is bold yellow
with a dot in front, and the rest are cyan. Typing filters, and `enter`
switches. `leader N` prompts for a name and creates a workspace, `leader $`
renames the current one, and `leader (` and `leader )` step through them.

The prompt says "RJ Leyva Dev Workspaces", and that is on purpose. A generic
"Workspaces" would work, but this is my picker on my machine, and I want the
file to say so. It is a small thing, and it is the sort of thing a configuration
file is allowed to have.

## Where I Stopped

WezTerm does not remember workspaces across a restart. Quit the app and the
layout is gone. There is a third-party plugin for it,
[resurrect.wezterm](https://github.com/MLFlexer/resurrect.wezterm), which saves
and restores windows, tabs and panes and takes its inspiration from
tmux-resurrect. I read through it and I think it would work.

I stopped there on purpose. Rex has persistence built in, out of the box, and
that is a feature I would otherwise be wiring up myself, with a plugin, a
save-state hook and a restore key. I can see the path. I'm not walking it today,
because the thing I'm trying to find out is whether WezTerm alone is enough, and
a plugin I maintain is a partial answer.

## The Panes Look Different Now

`inactive_pane_hsb` dims every pane that isn't focused to 70% brightness. Once
splits live in the terminal, knowing which pane has the cursor is the one cue I
cannot lose.

The palette changed too. I moved Neovim to the built-in `:colorscheme vim` to
depend less on my own config, so the terminal follows. It is a black background
with bright, saturated colors, plain and close to vim classic, and I'm fine with
the default.

## What Became of `tmux-s`

The alias is gone. In tmux, `C-b Y` now opens an agent pane on the right, jumps
to it when it exists and jumps back when I'm already in it. It replaced both
`tmux-sessionaire` and the `pi` launcher, two scripts that did separate jobs. It
does a different thing and keeps the same idea, with less code and almost
nothing to maintain.

The cost is that it is tmux, and only tmux. It does not travel to WezTerm, to
Rex or to herdr. I wrote that tradeoff up in
[the tmux post](/posts/tmux/restructuring-my-tmux-configuration-by-reason-for-change/),
and I won't repeat it here.

## Tradeoffs

The file is no longer a set of preferences. I said the real payoff of the
forty-eight lines was that changing any of them was a line edit. That is not
true of a function with a nested callback, and I'd be lying if I kept the claim.

I'm also keeping two sets of bindings, one in tmux and one here. They agree
where they can, and they will drift. The leader is the only part I would call
stable.

And everything in the file is WezTerm. If I land on Rex or herdr, the Lua goes
with it. That is a real cost, and I'm paying it knowingly.

What changed my mind about paying it is the goal. I'm not looking for a nicer
window. I'm looking for one tool that could replace several, and a tool like
that is worth testing at full size, not at forty-eight lines. If it doesn't fit,
I'll know exactly where it stopped, and the file will be easy to throw away.

## Related Posts

- [Forty-Eight Lines of WezTerm Configuration](/posts/wezterm/forty-eight-lines-of-wezterm-configuration/)
- [Restructuring My Tmux Configuration by Reason for Change](/posts/tmux/restructuring-my-tmux-configuration-by-reason-for-change/)
- [Setup Neovim from Scratch with Native vim.pack and LSP](/posts/neovim/setup-neovim-from-scratch-with-native-vim-pack-and-lsp/)
