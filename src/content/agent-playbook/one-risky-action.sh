# The rule, in the global CLAUDE.md:
#   One risky action per command: git commit, git push, PR create or merge,
#   tag, rm, kill and any other write with effects outside the working tree go
#   in a Bash call of their own, never chained with reads, builds or other
#   steps. No `cd <dir> &&` prefixes: use git -C, tool flags, absolute paths.

# Blocked: the classifier judges the whole line by its riskiest part
cd ../other-repo && git status && npm test && git commit -am "fix: ..." && git push

# Allowed: reads and checks run freely, each risky step gets its own call
git -C ../other-repo status --short
npm --prefix ../other-repo test
git -C ../other-repo commit -am "fix: ..."     # own call, asks first
git -C ../other-repo push                       # own call, asks first

# Allowlist only commands that are read-only in every flag form, not in their
# usual use. These look harmless and are not:
#   git grep -O<cmd>                   opens matches with any command
#   git ls-remote --upload-pack=<cmd>  runs any command
#   git diff --output=<file>           writes any file
#   cut <file>                         prints credential files your ask rules miss
#   <tool> -o <file>                   an output flag writes any file
# Keep secrets, commit, push and PR create/merge in the `ask` list:
{
  "permissions": {
    "allow": ["Bash(git rev-parse:*)", "Bash(git worktree list:*)", "Bash(gh pr view:*)", "Bash(gh pr checks:*)"],
    "ask":   ["Bash(git commit *)", "Bash(git push *)", "Bash(gh pr create *)", "Bash(gh pr merge *)"]
  }
}
