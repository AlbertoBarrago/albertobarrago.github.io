# The agent's shell has no TTY: a password, TOTP or [y/N] prompt reads EOF
# and the command dies (Python's getpass raises EOFError), or it hangs.

# Never: run it in the agent's shell and hope.
#   ./scripts/login.sh

# Run it in a pane next to the session, where the human types, and keep it open.
tmux split-window -h './scripts/login.sh; read -r -p "done, press enter"'

# Read the result back without the secret: only the lines that say how it went.
tmux capture-pane -p -t '{right}' | grep -E 'logged in|error' | tail -n 5
