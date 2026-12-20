# Proposed rule, for the global CLAUDE.md (Workflow)
# - A worktree never shares a build output with the main checkout:
#   its own target dir, dist and caches.
# - Servers started for the human's testing are stopped only after asking,
#   even when the agent started them.

# A warm start without sharing: before the first build, while ./target does
# not exist yet, clone the main build on APFS (copy-on-write)
cp -Rc <main-checkout>/target ./target

# Rust: the worktree builds into its own target dir
CARGO_TARGET_DIR="$PWD/target" cargo build --release

# Before removing a merged worktree: what still runs from it, and who uses it?
wir --port <n> --short     # or lsof -i :<n>; identify the exact process, ask before stopping it
git worktree remove <path>
