# ~/.zshrc: modern replacements for humans only. Claude Code sets CLAUDECODE,
# also while it snapshots this file, so agent shells keep POSIX ls/grep/find.
# A guard on interactive shells is not enough: the snapshot is interactive.
if [[ -z $CLAUDECODE ]]; then
  alias ls='eza --icons --git'
  alias ll='eza -la --icons --git'
  alias grep='rg'
  alias find='fd'
fi

# Check both sides against the edited file
CLAUDECODE=1 ZDOTDIR=<dir with .zshrc> zsh -ic 'type ls'   # system ls
env -u CLAUDECODE ZDOTDIR=<dir with .zshrc> zsh -ic 'type ls'   # eza
