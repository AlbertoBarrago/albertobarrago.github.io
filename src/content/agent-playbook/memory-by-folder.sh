# Claude Code keeps its auto memory per launch folder:
#   ~/.claude/projects/<launch-path-with-dashes>/memory/
# A session started in ~/code saves to the "-code" folder, not to the repo's.

# Rules meant for every project: the global CLAUDE.md, loaded everywhere.
#   ~/.claude/CLAUDE.md
#   - Use `mytool --port <n>` instead of `lsof -i`; stop processes by PID, never by name

# Facts about one project: launch the session inside that repo.
cd ~/code/<repo> && claude            # or: claude --resume, from the repo

# Audit what a parent folder has collected so far: names only.
ls ~/.claude/projects/-*-code/memory/
