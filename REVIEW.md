# Review guide: albz.it terminal portfolio

Check only the rules whose trigger matches a path in the diff. For each finding, name the rule (R1, R2, ...) or say "outside REVIEW.md" when it is a bug no rule covers. Report real defects with a concrete failure scenario; skip anything listed under "Do not flag".

## Rules

### R1: Visible strings go through t()
Trigger: `src/js/app.js`, `src/js/agent-playbook-view.js`, `src/js/i18n.js`
Check: every new or changed visible string (text, `aria-label`, `title`, meta description) is wrapped in `t()` and has an Italian entry in the `italian` map; no new `language === 'it' ? '...' : '...'` text ternaries. Italian wording that already existed stays word for word.
Why: Italian visitors otherwise see English, or the two languages drift. (fixes: 0ddc3c9 | source: CLAUDE.md, "Every visible string goes through t()")

### R2: No em or en dashes
Trigger: `src/content/**`, `src/js/**`, `scripts/**`, `index.html`
Check: no em dash (U+2014) or en dash (U+2013) in added lines (article prose, titles, UI strings, comments, generated pages). Use a comma, colon, parentheses or a period.
Why: house style; dashes slipped into articles and titles before. (fixes: 979d9c0, 596ab63)

### R3: A new command is wired everywhere
Trigger: `src/js/app.js` (`executeCommand`, `renderers`, `COMMAND_NAMES`, `helpHTML`, `FILESYSTEM_ENTRIES`, `MOBILE_COMMANDS`)
Check: a command added or renamed in `executeCommand` also appears in `COMMAND_NAMES` (Tab completion) and `helpHTML`, and in `FILESYSTEM_ENTRIES` when it is a section. Every help button runs exactly the command it shows.
Why: help buttons ran the wrong command and `ls` missed a file that `tree` showed. (fixes: 2c182fd, d4b7800 | source: CLAUDE.md, "Adding a command")

### R4: Overlays keep focus, inert state and history consistent
Trigger: `src/js/app.js` (any `open*`/`close*`/`remove*` overlay function, `popstate` handler, boot routing)
Check: opening or closing an overlay calls `syncOverlayInert()`, moves focus into the overlay and back to its origin on close, uses `pushState` when entering a view and `replaceState` for in-page fragments, and the `popstate` handler and boot routing handle the new URL. Listeners and observers attached on open are removed on every close path.
Why: focus was lost behind inert layers and reader observers leaked between articles. (fixes: 22e7c01, f402c28, 836b67a)

### R5: Heading ids are stable and accent safe
Trigger: `src/js/articles.js` (`slugifyHeading`), article TOC code in `src/js/app.js`
Check: ids are derived through `slugifyHeading` only, keep letters with diacritics (normalized, not dropped), and stay unique within an article.
Why: Italian headings lost letters, breaking chapter links. (fixes: 8964496)

### R6: Untrusted text is escaped
Trigger: `src/js/app.js`, `src/js/agent-playbook-view.js`
Check: anything typed by the visitor (command arguments, search query) or read from the URL or storage reaches `innerHTML` only through `escapeHTML`.
Why: the terminal echoes user input into HTML. (source: CLAUDE.md, "escape any user input with escapeHTML")

### R7: Scroll rows inside flex columns do not collapse
Trigger: `src/styles/page.css`
Check: an element given `overflow: auto` or `overflow-x: auto` inside a flex column (overlays, reader, blog index) also sets `flex: none` or an explicit height, so its min-height does not drop to 0.
Why: the mobile tag-chip row collapsed to 8px and hid the chips. (fixes: ec445ee)

### R8: Build-time public config is committed
Trigger: `src/js/now-playing.js`, any new `import.meta.env.VITE_*`, `.env*`
Check: a `VITE_*` value the deployed build needs is a public value committed in `.env.production`, never a secret; secrets never get a `VITE_` prefix (Vite inlines them into the bundle).
Why: the CI build shipped without the Spotify endpoint. (fixes: 14ff496)

### R9: Agent Playbook blocks stay public-safe and dated
Trigger: `src/content/agent-playbook/**`, `agentPlaybook` in `src/js/index.js`
Check: copyable blocks contain no personal paths, emails, hostnames or private config; a changed section sets its `updated` date and adds a `changelog` entry; diagram labels are English.
Why: the guide is public and its freshness badges come from these dates. (source: CLAUDE.md, "Agent Playbook" guide)

### R10: Markasso release notes page is regenerated
Trigger: `static/updates/markasso/**`
Check: a new Mac update ships with the regenerated `static/updates/markasso/index.html` (`node scripts/markasso-release-notes.mjs`) in the same change.
Why: the release notes page is generated and `npm test` fails while it is stale. (source: CLAUDE.md, "Markasso for Mac release notes")

## Do not flag

- Formatting and import order: there is no linter in this repo, follow the surrounding style instead.
- JSDoc types are checked only in the editor (`jsconfig.json`, no CLI type check): do not ask for a `tsc` step.
- The hidden `howwebuild` command alias: kept on purpose for people who learned the old name.
- Copyable blocks in `src/content/agent-playbook/` are English only, by design.
