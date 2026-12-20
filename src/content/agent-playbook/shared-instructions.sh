# One file for the rules every agent follows, kept in your config repo
agents/AGENTS.md        # communication, workflow, git, code quality, security

# Each agent reaches it its own way
ln -s ../agents/AGENTS.md codex/AGENTS.md          # Codex reads ~/.codex/AGENTS.md
ln -s <config-repo>/agents/AGENTS.md ~/.claude/shared.md
# and ~/.claude/CLAUDE.md starts with an import, then keeps only what is Claude's:
#   @~/.claude/shared.md
#   ## Claude verification / Claude settings / My Tools / Second opinion

# Settings, hooks and permissions stay per agent: they are not instructions

# After a change, check what each agent really loaded, in a fresh session
#   Claude Code:  /memory
#   Codex:        codex debug prompt-input   (keep the output private)
