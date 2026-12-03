# Excerpt for your CLAUDE.md
- Orchestrator: for multi-step or multi-repo work, delegate the hands-on steps
  to subagents with tight briefs, in parallel when independent. Keep the plan,
  the check of their reports and the summary. Small checks stay inline.

# A subagent brief
Goal: <one outcome>
Scope: <repo and files it may touch>, nothing else.
Known: <what is already ruled out>
Rules: own worktree; no commit, push or merge unless stated; stop on doubt.
Report: what changed and how it was checked, what was skipped, open doubts.
