# A worktree that must outlive the session: stable path next to the repo
git worktree add ../<repo>-wt/<name> -b <branch>

# A throwaway one in the session scratchpad: remove it before the session ends
git worktree add <scratchpad>/<name> -b <branch>
git worktree remove <scratchpad>/<name>

# A branch "already checked out" in a folder that no longer exists
git worktree list      # shows it as prunable
git worktree prune
