# Excerpt for your CLAUDE.md
- Orchestrator: for multi-step or multi-repo work, delegate the hands-on steps
  to subagents with tight briefs, in parallel when independent. Keep the plan,
  the check of their reports and the summary. Small checks stay inline.
- When to fan out: once a confirmed plan has two or more independent slices
  (separate files, separate goals, no shared state), run them as parallel
  subagents, each in its own worktree. Never split overlapping slices. If you
  can't name each slice's files and its definition of done, don't fan out.
- Maker/checker: the agent that wrote a change does not judge it. After any
  non-trivial change, hand the diff and the definition of done to the
  `verifier` subagent and act on its verdict. It complements the verify skill
  and the second-opinion review, it does not replace them.
- For a bounded task with a measurable finish line (a number, a passing
  check), propose `/goal` with that condition.

# A subagent brief
Goal: <one outcome>
Scope: <repo and files it may touch>, nothing else.
Known: <what is already ruled out>
Rules: own worktree; no commit, push or merge unless stated; stop on doubt.
Report: what changed and how it was checked, what was skipped, open doubts.

# Further reading (Addy Osmani)
- Agentic Autonomy Levels: https://addyo.substack.com/p/agentic-autonomy-levels
- Practical Loop Engineering: https://addyosmani.com/blog/practical-loop-engineering/
