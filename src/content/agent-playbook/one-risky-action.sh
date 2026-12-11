# The rule, in the global CLAUDE.md:
#   One risky action per command: git commit, git push, PR create or merge,
#   tag, rm, kill and any other write with effects outside the working tree go
#   in a Bash call of their own, never chained with reads, builds or other
#   steps. No `cd <dir> &&` prefixes: use git -C, tool flags, absolute paths.

# Blocked: the classifier judges the whole line by its riskiest part
# cd ../other-repo && git status && npm test && git commit -am "fix: ..." && git push

# Allowed: reads and checks run freely, each risky step gets its own call
git -C ../other-repo status --short
npm --prefix ../other-repo test
git -C ../other-repo commit -am "fix: ..."     # own call, asks first
git -C ../other-repo push                       # own call, asks first

# Those two only ask if your `ask` rules match the git -C form. Permission
# rules match the command text by prefix, so `Bash(git commit *)` does not
# match `git -C <dir> commit`. When you move to git -C, your ask rules must
# follow (see the settings block), or the checkpoint silently disappears.
# Prefix rules narrow the gap, they do not close it: a global option before
# -C (git --no-pager -C . push), --git-dir, aliases and sh -c still slip past.

# Allowlist only commands that are read-only in every flag form, not in their
# usual use. These look harmless and are not:
#   git grep -O<cmd>                   opens matches with any command
#   git ls-remote --upload-pack=<cmd>  runs any command (local and SSH remotes)
#   git diff --output=<file>           writes any file
#   cut -c1- <file>                    prints credential files your ask rules miss
#   <tool> -o <file>                   an output flag writes any file
# Low risk, still worth knowing: gh pr view --web and gh pr checks --web open
# a browser.
