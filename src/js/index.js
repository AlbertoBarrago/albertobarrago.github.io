import { t } from './i18n.js';
import pkg from "../../package.json";
import claudeMdRules from "../content/agent-playbook/claude-md-verification-rules.md?raw";
import verifySkillTemplate from "../content/agent-playbook/verify-skill-template.md?raw";
import verifySkillMarkasso from "../content/agent-playbook/verify-skill-markasso.md?raw";
import verifySkillThemis from "../content/agent-playbook/verify-skill-themis.md?raw";
import verifiedTrailer from "../content/agent-playbook/verified-trailer.sh?raw";
import secondOpinion from "../content/agent-playbook/second-opinion.sh?raw";
import themisGates from "../content/agent-playbook/themis-gates.sh?raw";
import devServerFreePort from "../content/agent-playbook/dev-server-free-port.sh?raw";
import telemacoDomCheck from "../content/agent-playbook/telemaco-dom-check.txt?raw";
import verifySkillKickoff from "../content/agent-playbook/verify-skill-kickoff.sh?raw";
import verifySkillPlaywrightE2e from "../content/agent-playbook/verify-skill-playwright-e2e.md?raw";
import playwrightMcpSetup from "../content/agent-playbook/playwright-mcp-setup.sh?raw";
import languageIndependentSelectors from "../content/agent-playbook/language-independent-selectors.txt?raw";
import biomeTrackedFiles from "../content/agent-playbook/biome-tracked-files.sh?raw";
import verifyGateHook from "../content/agent-playbook/verify-gate-hook.sh?raw";
import reviewMdTemplate from "../content/agent-playbook/review-md-template.md?raw";
import secretKeyChecks from "../content/agent-playbook/secret-key-checks.sh?raw";
import improvementLog from "../content/agent-playbook/improvement-log.md?raw";
import globalSettingsGuard from "../content/agent-playbook/global-settings-guard.sh?raw";
import prChecksWait from "../content/agent-playbook/pr-checks-wait.sh?raw";
import agentShellAliases from "../content/agent-playbook/agent-shell-aliases.sh?raw";
import stableWorktrees from "../content/agent-playbook/stable-worktrees.sh?raw";
import memoryByFolder from "../content/agent-playbook/memory-by-folder.sh?raw";
import interactivePrompts from "../content/agent-playbook/interactive-prompts.sh?raw";
import orchestratorBrief from "../content/agent-playbook/orchestrator-brief.md?raw";
import verifierAgent from "../content/agent-playbook/verifier-agent.md?raw";
import oneRiskyAction from "../content/agent-playbook/one-risky-action.sh?raw";
import oneRiskyActionSettings from "../content/agent-playbook/one-risky-action-settings.json?raw";
import sharedInstructions from "../content/agent-playbook/shared-instructions.sh?raw";
import worktreeOwnBuild from "../content/agent-playbook/worktree-own-build.sh?raw";

const name = "Alberto Barrago";
const role = "Senior Software Engineer";
const location = t("Cagliari, Sardinia (Italy)");
const email = "albertobarrago@gmail.com";
const cv_filename = "albertobarrago_cv.pdf";

const profile = t("Senior Software Engineer with a product-builder mindset, turning ideas into scalable, production-ready tools that solve real-world problems.");

const skills = {
	frontend: ["Angular", "React", "Vanilla JS"],
	backend: ["Node.js", "Fastify", "FastAPI", "Flask", "Spring Boot"],
	apple: ["Swift", "SwiftUI", "SwiftData", "AppKit", "iOS/macOS"],
	database: ["MongoDB", "Oracle", "MySQL"],
	devops: ["Docker", "GitHub/GitLab CI", "Azure DevOps"],
	tools: ["Git", "Neovim", "tmux", "Zed"],
	ai: ["LLM Integration", "Prompt Engineering", "AI Agents"]
};

const experience = [
	{
		role: "Tech Leader / Senior Software Engineer",
		company: "C22 Consulting",
		period: t("2026 - Present"),
		highlight: t("Leading React, iOS, and Java architecture across active projects; mentoring developers and driving staff engineering practices. Researching and benchmarking custom LLM solutions and AI workflows with Claude and MCP")
	},
	{
		role: "Senior Software Engineer / DevOps",
		company: "Minsait/Indra",
		period: "2023 - 2025",
		highlight: t("Angular component library for 6+ teams, DevOps ownership, CI/CD optimization -30% deploy time")
	},
	{
		role: "Senior Software Developer",
		company: "Softfobia",
		period: "2022 - 2023",
		highlight: t("Led full-stack teams, 20% load time improvement")
	},
	{
		role: "Software Developer",
		company: "Accenture",
		period: "2021 - 2022",
		highlight: t("Kafka microservices architecture, Angular 12 apps")
	},
	{
		role: "Software Developer",
		company: "Sinossi",
		period: "2016 - 2021",
		highlight: t("Mobile apps for Deutsche Bank, TIM (Fortune 500)")
	}
];

/**
 * @typedef {{ href: string, src: string, alt: string }} ProjectBadge
 * An external badge image (e.g. a directory listing score) shown on a project card.
 */

/** @type {{ name: string, description: string, url: string, language: string, badges?: ProjectBadge[] }[]} */
const openSource = [
	{
		name: "Markasso",
		description: t("A fast, minimal, keyboard-first whiteboard engine for the browser. Marker + Picasso. No framework. No runtime. Just canvas."),
		url: "https://markasso.it",
		language: "TypeScript (0 deps)",
		badges: [
			{
				href: "https://mcprush.com/to/markasso-mcp?ref=badge",
				src: "https://mcprush.com/badge/markasso-mcp/score.svg",
				alt: t("Markasso MCP on mcprush")
			}
		]
	},
	{
		name: "Iris",
		description: t("A native macOS mail and calendar app with a Rust core: Gmail, Microsoft and any IMAP account in one inbox, with your mail kept on your Mac."),
		url: "https://github.com/AlbertoBarrago/iris",
		language: "Swift + Rust"
	},
	{
		name: "Telemaco",
		description: t("A headless browser engine in Rust: real JavaScript, real DOM, native layout and paint, speaking the Chrome DevTools Protocol. No Chromium required."),
		url: "https://github.com/AlbertoBarrago/telemaco",
		language: "Rust"
	},
	{
		name: "GitLab Alert",
		description: t("A native macOS menu bar companion for GitLab: merge requests, issues, failed pipelines and background notifications. Built with SwiftPM, no Xcode project."),
		url: "https://github.com/AlbertoBarrago/gitlab-alert",
		language: "Swift"
	},
	{
		name: "RSS-Reader",
		description: t("A lightweight, native macOS RSS Reader app built with Swift. Lives in your menu bar: clean, minimal, no bloat."),
		url: "https://github.com/AlbertoBarrago/RSS-Reader",
		language: "Swift"
	},
	{
		name: "Timelog",
		description: t("A lightweight time-tracking app for iOS and macOS built with SwiftUI and SwiftData."),
		url: "https://github.com/AlbertoBarrago/Timelog",
		language: "Swift"
	},
	{
		name: "DockDock",
		description: t("A native macOS utility that shows live window previews when you hover over Dock icons."),
		url: "https://github.com/AlbertoBarrago/DockDock",
		language: "Swift"
	},
	{
		name: "Sgommello",
		description: t("Break reminder for macOS: a monster breaks your screen until you take a real break."),
		url: "https://github.com/AlbertoBarrago/Sgommello",
		language: "Swift"
	}
];

/** @type {{ name: string, description: string, install: string, url: string, tap: string }[]} */
const brewFormulas = [
	{
		name: "wir",
		description: t("What Is Running - Port and Process Inspector."),
		install: "brew install AlbertoBarrago/tap/wir",
		url: "https://github.com/AlbertoBarrago/wir",
		tap: "AlbertoBarrago/tap"
	},
	{
		name: "jm",
		description: t("Switch between JDKs registered with macOS. Primary shell command: jm."),
		install: "brew install AlbertoBarrago/tap/jm",
		url: "https://github.com/AlbertoBarrago/jm",
		tap: "AlbertoBarrago/tap"
	},
	{
		name: "serval",
		description: t("Local-first CLI that estimates the blast radius of a code change. Primary shell command: serval."),
		install: "brew install AlbertoBarrago/tap/serval",
		url: "https://github.com/AlbertoBarrago/serval",
		tap: "AlbertoBarrago/tap"
	},
	{
		name: "otelma",
		description: t("A local LLM inference runtime, built from scratch in Go for Apple Silicon on top of llama.cpp. Smaller and more didactic than Ollama, with a configurable unified memory budget as an explicit constraint. v0.2."),
		install: "brew install AlbertoBarrago/tap/otelma",
		url: "https://github.com/AlbertoBarrago/otelma",
		tap: "AlbertoBarrago/tap"
	}
];

/** @type {{ category: string, items: { name: string, description: string, url: string }[] }[]} */
const utils = [
	{
		category: t("Free programming books"),
		items: [
			{
				name: "Free Programming Books (IT)",
				description: t("Curated list of free programming books in Italian."),
				url: "https://github.com/EbookFoundation/free-programming-books/blob/main/books/free-programming-books-it.md"
			},
			{
				name: "Free Programming Books (EN)",
				description: t("The full English-language list of free programming books."),
				url: "https://github.com/EbookFoundation/free-programming-books"
			},
			{
				name: "The Odin Project",
				description: t("Free, open-source full-stack curriculum (HTML/CSS, JS, Node, Rails)."),
				url: "https://www.theodinproject.com/"
			},
			{
				name: "freeCodeCamp",
				description: t("Free certifications and interactive courses for web development."),
				url: "https://www.freecodecamp.org/"
			}
		]
	},
	{
		category: t("Free courses & practice"),
		items: [
			{
				name: "Exercism",
				description: t("Free coding exercises and mentoring across 70+ languages."),
				url: "https://exercism.org/"
			},
			{
				name: "Roadmap.sh",
				description: t("Step-by-step roadmaps and guides for developer roles."),
				url: "https://roadmap.sh/"
			},
			{
				name: "Khan Academy",
				description: t("Free courses in math, science, and computer programming."),
				url: "https://www.khanacademy.org/"
			},
			{
				name: "MIT OpenCourseWare",
				description: t("Free lecture notes, exams, and videos from MIT courses."),
				url: "https://ocw.mit.edu/"
			}
		]
	},
	{
		category: t("Docs & references"),
		items: [
			{
				name: "MDN Web Docs",
				description: t("The definitive reference for web platform technologies."),
				url: "https://developer.mozilla.org/"
			},
			{
				name: "DevDocs",
				description: t("Fast, offline-capable API documentation browser."),
				url: "https://devdocs.io/"
			},
			{
				name: "Explain Shell",
				description: t("Paste a shell command to see what each part does."),
				url: "https://explainshell.com/"
			},
			{
				name: "Regex101",
				description: t("Online regex tester and debugger with live explanation."),
				url: "https://regex101.com/"
			}
		]
	},
	{
		category: t("Free tools & perks"),
		items: [
			{
				name: "Markasso",
				description: t("My own fast, minimal, keyboard-first whiteboard engine. Marker + Picasso. No framework. No runtime. Just canvas."),
				url: "https://markasso.it"
			},
			{
				name: "GitHub Student Pack",
				description: t("Free developer tools and credits for students."),
				url: "https://education.github.com/pack"
			},
			{
				name: "Coolors",
				description: t("Free color palette generator and contrast checker."),
				url: "https://coolors.co/"
			},
			{
				name: "TinyPNG",
				description: t("Compress PNG/WebP images for the web, free tier."),
				url: "https://tinypng.com/"
			}
		]
	}
];

/**
 * The "Agent Playbook" guide (command `playbook`, page /agent-playbook/):
 * practices for working with coding agents. When the advice in a section
 * changes, bump its `updated` date and add a changelog entry (newest first). Prose goes through t(); copyable blocks are raw files in
 * src/content/agent-playbook/ and stay in English. Public site: only my own open
 * projects, never client work, internal URLs, personal paths or contacts
 * (agent-playbook.test.js checks the blocks).
 * @type {import('./agent-playbook.js').AgentPlaybook}
 */
const agentPlaybook = {
	published: "2026-11-17",
	inspiration: { label: t("Verification loops, by the Claude Code team at Anthropic") },
	practices: [
		{
			id: "claude-md-rules",
			added: "2026-11-17",
			updated: "2026-11-30",
			status: "adopted",
			title: t("Verification rules in CLAUDE.md"),
			why: t("An agent does what its instructions make cheap. Without written rules it declares victory on a green build, retries a flaky test until it passes, or edits the test instead of the code. A few explicit lines in the global CLAUDE.md change the default for every session."),
			steps: [
				t("Put the rules in the global `~/.claude/CLAUDE.md`, so they apply to every repo, and keep project specifics in the repo's own CLAUDE.md."),
				t("Verify by running: the repo's `verify` skill when there is one, otherwise drive the real app."),
				t("Three rounds, then stop: after three failed fix attempts the agent hands over the failing output and what it tried."),
				t("Keep the checks out of reach: a change must never weaken the tests, lint config, `verify` skill or `REVIEW.md` that judge it in the same commit. One exception: an assertion on the exact old behavior being changed may change with it, never loosened and named in the commit message.")
			],
			snippets: [
				{ id: "claude-md-rules", title: t("Excerpt for your CLAUDE.md"), language: "markdown", code: claudeMdRules }
			],
			diagrams: [
				{
					src: "/agent-playbook/verification-loop.svg",
					source: "/agent-playbook/verification-loop.markasso",
					alt: t("Flowchart: the agent makes a change and verifies it by running the app. If it passes, the change is ready for testing with a Verified commit stamp. If not, the agent fixes the code and verifies again, up to three rounds, then stops and brings in the human."),
					caption: t("The loop these rules describe.")
				}
			]
		},
		{
			id: "verify-skill",
			added: "2026-11-17",
			status: "adopted",
			title: t("A verify skill in every repo"),
			why: t("\"Run the app\" means something different in every repo. A `verify` skill writes it down once: the cheap checks, how to boot the real thing, which flows to drive and what to expect, so the agent collects evidence instead of guessing."),
			steps: [
				t("Copy the template to `<repo>/.claude/skills/verify/SKILL.md` and replace every placeholder; delete the sections that do not apply."),
				t("Track it in git: ignore `.claude/*` but not `.claude/skills/`."),
				t("Run it twice in a row on a clean main before trusting it: it is your smoke test harness, it must be fast and deterministic."),
				t("Say what is out of scope (paid API calls, deploys, what the tools cannot see) and when to ask a human instead."),
				t("Every new project starts with `.claude/skills/verify` from the template, on day one."),
				t("In work or client repos you don't own, keep the skill local with `.git/info/exclude` and never commit it.")
			],
			snippets: [
				{ id: "verify-skill-template", title: t("Template"), language: "markdown", code: verifySkillTemplate },
				{ id: "verify-skill-kickoff", title: t("Kickoff, and local-only skills for repos you don't own"), language: "bash", code: verifySkillKickoff },
				{ id: "verify-skill-playwright-e2e", title: t("Section for an end-to-end Playwright suite"), language: "markdown", code: verifySkillPlaywrightE2e },
				{
					id: "verify-skill-markasso",
					title: t("Real example: Markasso, a web app driven through Playwright MCP"),
					language: "markdown",
					code: verifySkillMarkasso,
					origin: { label: "Markasso", url: "https://github.com/AlbertoBarrago/markasso" },
					collapsed: true
				},
				{
					id: "verify-skill-themis",
					title: t("Real example: Themis, a CLI driven in a temp project"),
					language: "markdown",
					code: verifySkillThemis,
					origin: { label: "Themis", url: "https://github.com/AlbertoBarrago/themis" },
					collapsed: true
				}
			]
		},
		{
			id: "verified-trailer",
			added: "2026-11-17",
			status: "adopted",
			title: t("A Verified trailer on every commit"),
			why: t("After the fact, nobody remembers whether a commit was run, tested or just built. A one-line trailer records it, and because `none` is allowed, unverified commits stay honest and easy to find."),
			steps: [
				t("End every commit message with `Verified: verify`, `tests`, `manual` or `none (<reason>)`."),
				t("Let the `verify` skill's report tell the agent which value to use."),
				t("Query it with `git log` trailers: no tooling needed.")
			],
			snippets: [
				{ id: "verified-trailer", title: t("Format and queries"), language: "bash", code: verifiedTrailer }
			]
		},
		{
			id: "verify-gate",
			added: "2026-11-18",
			status: "trial",
			title: t("A Stop hook that watches before it blocks"),
			why: t("Rules say \"verify before you are done\", but nothing tells you how often a session ends without it. A Stop hook can measure that. Blocking straight away would punish every false positive, so the first version only watches and writes down what it saw."),
			steps: [
				t("Run it at the end of every turn: it reads the session transcript and logs one verdict per edited repo, `verify`, `commands`, `docs-only` or `none`."),
				t("Count only the edits of the current session, so other sessions on the same repo cannot raise false alarms."),
				t("Never block, never print, always exit 0: a broken hook must not break the session."),
				t("Read the report after a week or two, fix the false positives, and only then decide whether to block turns that end on `none`.")
			],
			snippets: [
				{ id: "verify-gate-hook", title: t("Registration and report"), language: "bash", code: verifyGateHook }
			]
		},
		{
			id: "browser-tool",
			added: "2026-11-17",
			updated: "2026-11-20",
			status: "trial",
			title: t("Choosing the browser tool"),
			why: t("A verify skill is only as good as the browser that drives it. We ran one real test on Markasso's canvas: draw a rectangle, then check that it landed in localStorage. The results decided which tool does what."),
			steps: [
				t("Telemaco: FAIL. No layout engine, and `browser_evaluate` does not await Promises."),
				t("chrome-devtools-mcp: PASS only with synthetic events dispatched from a script, since it has no drag at coordinates; about 36 s."),
				t("Playwright MCP: PASS with real mouse input (`browser_mouse_drag_xy`), about 24 s. On the first try it even hit a panel lying over the canvas, exactly as a real user would."),
				t("Decision, written in the global CLAUDE.md: Telemaco stays for reading the web, search and stealth fetches; driving and verifying local apps moved to Playwright MCP, pinned, headless and isolated. Markasso's verify skill now draws on the canvas with real mouse input, and Telemaco 0.3.0 dropped everything else: no CDP server, no scrape, no remote.")
			],
			snippets: [
				{
					id: "playwright-mcp-setup",
					title: t("Playwright MCP for local apps"),
					language: "bash",
					code: playwrightMcpSetup,
					origin: { label: "Playwright MCP", url: "https://github.com/microsoft/playwright-mcp" }
				}
			]
		},
		{
			id: "second-opinion",
			added: "2026-11-17",
			updated: "2026-12-15",
			status: "adopted",
			title: t("A second opinion with Codex or opencode"),
			why: t("An agent reviewing its own diff shares its own blind spots. A second model with a fresh prompt finds a different set of bugs, as long as you give it the code, not your conclusion, and treat its output as input, not truth."),
			steps: [
				t("Codex is the default reviewer: the first choice for any non-trivial diff, plan check or stuck debug session, one call per review because its quota is limited. opencode's free models take light questions, delegated edits in a worktree, and parallel or control runs."),
				t("Size the model to the task: a small free model for a quick question, Codex for a diff, a branch, a plan or a debug session, and two free models in parallel, cross-checked, when you want a control run next to it."),
				t("A reviewer CLI launched from a script or an agent has no one at the keyboard: close its stdin, write its output to a log file, and run it in the background under a timeout. Left waiting for input, it hangs silently and the review never arrives."),
				t("Ask before running it, and say what you send and why."),
				t("When the repo has a `REVIEW.md`, send it read from the base branch and ask the reviewer to apply the rules whose trigger matches the diff."),
				t("Read-only by default: opencode's `plan` agent or Codex's `read-only` sandbox. Write access only inside a separate git worktree."),
				t("Read-only is not harmless: the `plan` agent blocks file edits, not shell commands. The prompt forbids build, clean, install and any other writing command, compiling uses a separate build directory, and no review runs while a build or test run is using the same tree."),
				t("A subagent that works on another repo creates its own worktree there with `git worktree add`: the agent tool's worktree isolation only covers the session's repo."),
				t("Use only models whose provider keeps no data and does not train on it, and never send secrets or client code you may not share."),
				t("Verify every finding against the code, fix what is real, and write down what you rejected and why.")
			],
			snippets: [
				{ id: "second-opinion", title: t("Commands"), language: "bash", code: secondOpinion }
			]
		},
		{
			id: "review-md",
			added: "2026-11-18",
			updated: "2026-12-15",
			status: "adopted",
			title: t("A REVIEW.md the change cannot rewrite"),
			why: t("A generic review prompt finds generic issues. A `REVIEW.md` tells the reviewer what breaks in this code, and because it is always read from the base branch, a change cannot soften the rules that judge it."),
			steps: [
				t("Give the reviewer the diff plus `git show <base>:REVIEW.md`, never the copy in the branch under review."),
				t("Every rule comes from a real bug, citing the fix commits, or from a stated project constraint. No generic advice."),
				t("Make each rule checkable from a diff: a trigger on paths, a concrete check, and why it exists."),
				t("Keep it under about 15 rules: add or sharpen one when a bug slips through review, delete the ones that never trigger or only produce noise."),
				t("No `REVIEW.md` yet? When the agent proposes a review, it also proposes a first version built from the `fix:` commits in `git log`, citing their hashes. It only proposes: the file is written after a human says yes."),
				t("When a fix corrects a bug that an earlier review missed, the agent proposes the rule to add or sharpen: trigger, check, and the fix commit."),
				t("Change `REVIEW.md` in its own commit, never together with the code it judges.")
			],
			snippets: [
				{ id: "review-md-template", title: t("Template"), language: "markdown", code: reviewMdTemplate }
			]
		},
		{
			id: "improvement-log",
			added: "2026-11-20",
			updated: "2026-11-26",
			status: "trial",
			title: t("An improvement log for the setup itself"),
			why: t("Rules get skipped, hooks miss a case, a release step stays manual until it breaks. Fixed on the spot, each lesson is lost; fixed in the middle of another task, it widens the diff. A short log keeps them in one place until each gets its own fix."),
			steps: [
				t("Keep one file next to the agent's rules, one entry per issue: what happened, the proposed fix, a status (`open`, `done <sha or PR>`, `dropped (<reason>)`)."),
				t("When something breaks, a rule gets skipped, or a step turns out manual and fragile, the agent proposes an entry in one line and writes it only after the human's yes."),
				t("Log only issues with the setup: a small slip during a personal, one-off task is not a lesson for the rules and stays out."),
				t("While working on a project, the agent asks before writing anything in the config repo, even when a rule seems to call for it, so setup changes never slip into an unrelated session."),
				t("Each fix is its own task and branch; close the entry with its commit or PR."),
				t("When there is time to improve the setup, start from the `open` entries instead of from memory."),
				t("Prefer fixes that make a rule enforced rather than remembered: a hook or a script check beats another line of instructions.")
			],
			snippets: [
				{ id: "improvement-log", title: t("Template"), language: "markdown", code: improvementLog }
			]
		},
		{
			id: "orchestrator-subagents",
			added: "2026-12-03",
			updated: "2026-12-20",
			status: "adopted",
			title: t("One session plans, subagents do the work"),
			why: t("A long task in one session fills the context with tool output and drifts from the plan. Subagents do the hands-on steps; the main session keeps the plan and the checks. A subagent knows only its brief: what the brief omits, it guesses. And the agent that wrote a change is the worst judge of it."),
			steps: [
				t("Several steps or repos: the main session plans and delegates, in parallel when steps are independent. Small checks stay inline."),
				t("Fan out only when a confirmed plan has two or more independent slices: separate files, separate goals, no shared state. Each slice runs in its own worktree. Never split slices that touch the same files, and if you cannot name each slice's files and definition of done, do the work in sequence."),
				t("A tight brief: one goal, the files in scope, what is already ruled out, what the report must contain."),
				t("Safety rules in every brief: its own worktree, no commit or push unless stated, stop on any doubt."),
				t("Check each report against the real diff and output before trusting it."),
				t("Maker/checker: after any non-trivial change, a separate `verifier` subagent gets the diff and the definition of done, runs the checks and answers `VERDICT: PASS`, `FAIL` or `INCOMPLETE` with evidence. It has no edit tools, but it does have Bash, so a test or build script could still write: it stays read-only by its rules, not by the harness. The maker fixes what it finds. It adds to the verify skill and the second-opinion review, it does not replace them."),
				t("On its first run the verifier judged the change that introduced it, a new allowlist of read-only commands, and failed it: `git grep -O<cmd>` runs any command, `git ls-remote --upload-pack=<cmd>` does too on local and SSH remotes, and `git diff --output` writes files. A second round caught an analyzer whose output flag writes any file and `cut`, which can print credential files. All of them left the list."),
				t("A bounded task with a measurable finish line, such as a number to reach or a check to turn green, runs as a `/goal` with that condition."),
				t("Long or autonomous work on a frontier model gets a time box of 15, 30 or 45 minutes, chosen by the human before it starts. The agent checks the clock between steps and gives background runs and subagents only the time left (45 minutes is the hard cap); when time is up it stops at the first safe point and reports what is done, what is missing and whether another window is worth it, without extending the window on its own."),
				t("The names come from Addy Osmani's \"Agentic Autonomy Levels\" and \"Practical Loop Engineering\": the links are at the end of the first block.")
			],
			snippets: [
				{ id: "orchestrator-brief", title: t("Rule and brief template"), language: "markdown", code: orchestratorBrief },
				{ id: "verifier-agent", title: t("A verifier subagent, for `~/.claude/agents/verifier.md`"), language: "markdown", code: verifierAgent }
			]
		},
		{
			id: "shared-instructions",
			added: "2026-12-20",
			status: "trial",
			title: t("One instruction file for every agent"),
			why: t("I work with Claude Code and Codex, and each had its own copy of the same rules: communication, git, code quality, security. Every fix landed in one file and not the other, so the two agents slowly stopped following the same rules."),
			steps: [
				t("Move the rules that hold for every agent into one shared file in the dotfiles."),
				t("Let each agent reach it its own way: Codex reads it through a link, Claude Code imports it with `@` at the top of its own CLAUDE.md."),
				t("Each agent's own file keeps only what is specific to it: its tools, its verification and review steps, its settings rules."),
				t("Settings, hooks and permissions stay per agent: they are configuration, not instructions."),
				t("After a change, open a fresh session and check what each agent really loaded: `/memory` in Claude Code, `codex debug prompt-input` in Codex.")
			],
			snippets: [
				{ id: "shared-instructions", title: t("Layout and checks"), language: "bash", code: sharedInstructions }
			]
		},
		{
			id: "themis-gates",
			added: "2026-11-17",
			status: "adopted",
			title: t("Themis: gates and a locked contract"),
			why: t("For larger work, rules are not enough: the agent must not be able to move the goalposts. Themis turns a spec into acceptance tests, locks them by digest, and only then lets agents write code that a separate verifier judges."),
			steps: [
				t("Write the spec: goal, verify steps, limits, acceptance criteria."),
				t("Approve the plan (gate 1) and the tests (gate 2): approving the tests records the digests of tests, spec, verifier and config in `.themis/lock.json`, and a guard rejects any change to them."),
				t("Run: each task works in its own worktree; the verifier's exit code says retry or blocked, and `max_iterations` caps the attempts."),
				t("Close with a retro (gate 3): misses become changes to the agents' instructions.")
			],
			snippets: [
				{
					id: "themis-gates",
					title: t("The gated flow"),
					language: "bash",
					code: themisGates,
					origin: { label: "Themis", url: "https://github.com/AlbertoBarrago/themis" }
				}
			],
			diagrams: [
				{
					src: "/agent-playbook/themis-pipeline.svg",
					source: "/agent-playbook/themis-pipeline.markasso",
					alt: t("Flowchart of the Themis pipeline: spec, plan, locked contract, worker, verifier with retries and a guard on the locked checks, failed or blocked after max iterations, reviewer on the committed diff, merge, retro."),
					caption: t("The Themis gated pipeline: the checks are locked before the worker starts.")
				}
			]
		}
	],
	pitfalls: [
		{
			id: "dev-server-port",
			added: "2026-11-17",
			updated: "2026-11-26",
			title: t("The dev server port belongs to someone else"),
			why: t("Several sessions and agents run at once. An agent that finds port 5173 busy may happily test the server another agent started, on different code, and report a pass that means nothing."),
			steps: [
				t("Pick a free port at runtime and start with `--strictPort`, so a race fails instead of silently moving."),
				t("Fail the wait loop if your own process dies."),
				t("Check a marker that proves the server is yours (the page title, a health payload) before testing, and never stop a server you did not start."),
				t("Playwright with a fixed port and `reuseExistingServer` has the same trap: check that the port is free before the suite runs."),
				t("Start it with `BROWSER=none`: a config with `server.open` opens a desktop tab on every start, and agents start many. Passing `--open false` to Vite is worse, it opens the path `/false`.")
			],
			snippets: [
				{ id: "dev-server-free-port", title: t("Free port, strict, checked"), language: "bash", code: devServerFreePort }
			]
		},
		{
			id: "telemaco-no-layout",
			added: "2026-11-17",
			title: t("Telemaco has a DOM, not a layout"),
			why: t("Telemaco runs real JavaScript and a real DOM but no layout engine: sizes are placeholders and computed styles come back as defaults. Canvas hit-testing and visual checks cannot be driven from it, `browser_evaluate` returns before a Promise settles, and pretending otherwise produces false passes."),
			steps: [
				t("Assert on structure and state: titles, element counts, text, console errors."),
				t("Drive forms through the DOM, for example `form.requestSubmit()`."),
				t("Cover canvas logic with unit tests, and ask a human for visual and phone-width checks (`Verified: manual`).")
			],
			snippets: [
				{
					id: "telemaco-dom-check",
					title: t("A DOM-only check"),
					language: "javascript",
					code: telemacoDomCheck,
					origin: { label: "Telemaco", url: "https://github.com/AlbertoBarrago/telemaco" }
				}
			]
		},
		{
			id: "ui-language",
			added: "2026-11-17",
			title: t("A real browser speaks the system language"),
			why: t("A real Chrome opens the app in the system language. On an Italian Mac a selector like `title^=\"Rectangle\"` finds nothing, because the button now reads \"Rettangolo\", and the check fails for a reason that has nothing to do with the change."),
			steps: [
				t("Prefer selectors that do not depend on the language: structure, roles, `data-*` hooks you own."),
				t("When the app has no stable hooks yet, force the `en-US` locale in the browser tool and say so in the verify skill.")
			],
			snippets: [
				{ id: "language-independent-selectors", title: t("Fragile and robust selectors"), language: "javascript", code: languageIndependentSelectors }
			]
		},
		{
			id: "lint-untracked",
			added: "2026-11-17",
			title: t("Untracked editor folders break the linter"),
			why: t("`biome check .` walks every folder in the working tree, including local editor settings and scratch directories that are not part of the project, and fails on them. The agent then \"fixes\" files nobody asked it to touch, or reports a red lint that is not real."),
			steps: [
				t("Lint exactly what git knows about: tracked files plus new, non-ignored ones."),
				t("Use that command in the verify skill, so humans and agents run the same check.")
			],
			snippets: [
				{ id: "biome-tracked-files", title: t("Lint only what git tracks"), language: "bash", code: biomeTrackedFiles }
			]
		},
		{
			id: "secrets-in-transcript",
			added: "2026-11-18",
			updated: "2026-12-02",
			title: t("A secret printed once is already gone"),
			why: t("Whatever an agent prints enters the transcript, and the transcript goes to the model provider. A quick `cat .env` or a loose `grep` to check that a key exists is enough to ship its value out of your machine, and deleting the message afterwards does not take it back."),
			steps: [
				t("Write the rule in the global CLAUDE.md: never print anything that can hold a secret, so no `cat`, `head`, `env`, `printenv`, `echo` or plain `grep` on it."),
				t("Check a key by name or count only: `grep -q`, `grep -c`, or the list of key names."),
				t("Anchor the pattern to the exact key: a loose one matches other keys and prints their values."),
				t("If a value does get printed, the agent says so at once and the secret is rotated, not just deleted from the chat."),
				t("A secret pasted from the clipboard is stripped of whitespace first: a token copied from a wrapped terminal line carries spaces, and a CI job fails on it with no visible error. Check its length and prefix without printing it, and smoke-test it locally before storing it as a CI secret.")
			],
			snippets: [
				{ id: "secret-key-checks", title: t("Checks that print no values"), language: "bash", code: secretKeyChecks }
			]
		},
		{
			id: "global-settings-drift",
			added: "2026-11-20",
			updated: "2026-11-26",
			title: t("Project settings leak into the global file"),
			why: t("Keeping the agent's global settings in a git repo, symlinked on every machine, gives you the same setup everywhere. It also means that a permission or an environment block written for one project silently lands in every session on every machine, and nobody notices until it gets in the way."),
			steps: [
				t("Write the rule in the global CLAUDE.md: project-specific settings go in the project's `.claude/settings.local.json`, never in the global file."),
				t("Check which scopes a setting is actually read from before moving it. Claude Code's auto mode reads its `autoMode` rules only from user settings: a block in a project's settings is ignored without a word. Keep a small user-wide block of facts true everywhere, and turn each project's risks into `permissions.ask` or `deny` rules in its `settings.local.json`, with the context the classifier needs in its CLAUDE.md."),
				t("Add a hook that warns when the shared settings file has uncommitted changes. Run it on `SessionStart`, `UserPromptSubmit` and `Stop`: a built-in command can rewrite the file mid-session without any tool call, so a start-only or tool-based check misses it."),
				t("The hook only warns and always exits 0: the human decides whether to commit the change or move it into the project."),
				t("A hook registered in the shared settings exits quietly when its script is missing: another machine pulls the settings before it has linked the script, and a failing hook on every prompt is worse than a missing check.")
			],
			snippets: [
				{ id: "global-settings-guard", title: t("Rule and hook"), language: "bash", code: globalSettingsGuard }
			]
		},
		{
			id: "pr-checks-not-a-pass",
			added: "2026-11-23",
			title: t("\"No checks reported\" is not a pass"),
			why: t("Right after a pull request is opened, its checks may not be registered yet. An agent that asks for their status at that moment gets an empty list and merges with no CI having run. A review job that errors out, or finishes in a few seconds without reviewing anything, is just as easy to read as green: one such job can keep failing silently for months."),
			steps: [
				t("Before merging, watch the checks until they have appeared and finished (`gh pr checks <n> --watch`)."),
				t("An empty list right after `gh pr create` means \"not registered yet\": retry for about a minute. Treat it as \"no CI\" only when the repo has no workflow that runs on pull requests."),
				t("A failing review, or one that ran without reviewing (seconds long, no output), is reported to the human and never merged past.")
			],
			snippets: [
				{ id: "pr-checks-wait", title: t("Wait for checks, then merge"), language: "bash", code: prChecksWait }
			]
		},
		{
			id: "agent-shell-aliases",
			added: "2026-11-30",
			title: t("Your aliases follow the agent into its shell"),
			why: t("Aliases like `ls` for eza or `grep` for ripgrep make an interactive shell nicer, but the agent's shell loads them too: Claude Code snapshots them from your shell config. Standard flags then mean something else (`ls -t` is a time field in eza), and every failed command costs a round or reads like a real error."),
			steps: [
				t("Wrap the replacement aliases in a guard on a variable the agent sets, such as `CLAUDECODE`."),
				t("A guard on interactive shells is not enough: the snapshot is taken from an interactive shell, so the aliases come along anyway."),
				t("Check both sides: the same config with the variable set gives the system commands, and without it your own.")
			],
			snippets: [
				{ id: "agent-shell-aliases", title: t("Aliases for humans only"), language: "bash", code: agentShellAliases }
			]
		},
		{
			id: "scratchpad-worktrees",
			added: "2026-11-30",
			title: t("Worktrees in the scratchpad die with the session"),
			why: t("Agents often create git worktrees in their session's temporary folder. A new session gets a new folder: the old worktrees are gone, their branches stay checked out in worktrees that no longer exist, and any uncommitted work there is lost."),
			steps: [
				t("Put a worktree that must outlive the session in a stable path next to the repo, for example `<repo>-wt/<name>`."),
				t("Keep the scratchpad for throwaway worktrees, and remove them with `git worktree remove` before the session ends."),
				t("When git says a branch is checked out in a folder that is gone, `git worktree prune` frees it.")
			],
			snippets: [
				{ id: "stable-worktrees", title: t("Stable worktrees and cleanup"), language: "bash", code: stableWorktrees }
			]
		},
		{
			id: "worktree-shared-build",
			added: "2026-12-20",
			title: t("A worktree is not a sandbox for the main checkout"),
			why: t("A worktree isolates the source, not what lives around it. In one session a worktree build shared the main checkout's build folder and overwrote its release binary with branch code. In the same session, to remove a merged worktree, the agent stopped the servers it had started for the human's tests while the human was still using them, and a long job died halfway."),
			steps: [
				t("Give every worktree its own build output: target dir, `dist` and caches. To skip a cold build, clone the main checkout's folder with a copy-on-write copy instead of pointing at it."),
				t("Servers started for the human's testing belong to the human: stop them only after asking, even when the agent started them."),
				t("Before removing a worktree, check what still runs from it and who is using it."),
				t("Write both rules in the instructions every agent reads, next to the rule on where worktrees live: a lesson that stays in a log does not change the next session.")
			],
			snippets: [
				{ id: "worktree-own-build", title: t("Rule, separate builds and a safe cleanup"), language: "bash", code: worktreeOwnBuild }
			]
		},
		{
			id: "memory-by-folder",
			added: "2026-12-02",
			title: t("Agent memory follows the folder you launch from"),
			why: t("Claude Code saves its auto memory per launch folder. Start sessions from a parent folder that holds all your repos and two things go wrong: facts about one project land in the parent's memory, out of reach when you later open that repo, and rules saved there for every project only load when a session starts in that same folder."),
			steps: [
				t("Rules meant for every project, like \"use this tool instead of that one\", go in the global CLAUDE.md, never in a memory."),
				t("Work on one project from inside its repo: when a session started in the parent folder turns out to be about one project, the agent says so first and proposes relaunching there."),
				t("Audit what the parent folder's memory has collected: move the general rules into the global CLAUDE.md, delete the ones it already covers, and keep only what really belongs to that folder.")
			],
			snippets: [
				{ id: "memory-by-folder", title: t("Where memory goes, and where rules belong"), language: "bash", code: memoryByFolder }
			]
		},
		{
			id: "interactive-prompts",
			added: "2026-12-02",
			title: t("The agent's shell has no keyboard"),
			why: t("Commands that ask for a password, a one-time code or a yes/no confirmation need a terminal. The agent's shell has none: the prompt reads end-of-file and the command dies with an error that looks like a bug, or it waits forever."),
			steps: [
				t("Run interactive commands in a terminal pane next to the session, where the human types, and keep the pane open when the command ends."),
				t("Read the outcome back from the pane, filtering for the lines that say how it went, and never print what the human typed or a secret the command shows."),
				t("Prefer a non-interactive path when the tool has one: a flag, a token from the keychain, or an environment variable set by the human.")
			],
			snippets: [
				{ id: "interactive-prompts", title: t("Prompts in a pane, results read back"), language: "bash", code: interactivePrompts }
			]
		},
		{
			id: "compound-commands",
			added: "2026-12-11",
			title: t("One risky step blocks the whole command"),
			why: t("Claude Code's auto mode classifier judges a shell command as a whole. Chain a commit or a merge after a few reads and the entire line is blocked for its riskiest part, while a `cd` outside the working folders adds a permission prompt of its own. Two weeks of my transcripts: 238 sessions, about 11,500 of 23,500 shell calls started with `cd`, and 56 classifier blocks, most of them on compound commands that bundled a commit or a merge with reads."),
			steps: [
				t("Give every risky action its own shell call: commit, push, creating or merging a pull request, tag, `rm`, `kill`, and any other write with effects outside the working tree. Reads, builds and tests can still be chained."),
				t("Drop the `cd <dir> &&` prefix: use `git -C <dir>`, the tool's own directory flag and absolute paths. A tool with no such flag is the exception: `cd` into the repo and chain nothing else."),
				t("When you move to `git -C`, your `ask` rules must follow. Permission rules match the command text by prefix, so `Bash(git commit *)` does not match `git -C <dir> commit`: add `git -C * commit*` and `git -C * push*` (and the `git -c` forms) to `ask`, or the checkpoint silently disappears."),
				t("Fewer prompts come from a small allowlist, but only for commands that are read-only in every flag form, not just in their usual use: several git subcommands that look harmless can run a command or write a file through a flag."),
				t("Keep the `ask` rules for secrets, commit, push, and creating or merging a pull request: those still wait for the human's ok.")
			],
			snippets: [
				{ id: "one-risky-action", title: t("Rule, split commands and what never to allowlist"), language: "bash", code: oneRiskyAction },
				{ id: "one-risky-action-settings", title: t("Settings: a read-only allowlist and ask rules that cover `git -C`"), language: "json", code: oneRiskyActionSettings }
			]
		}
	],
	roadmap: [
		{
			title: t("Stop hook in observe mode"),
			sectionId: "verify-gate",
			summary: t("Done: the hook runs in every session and only logs, so its false positives can be counted before it ever blocks.")
		},
		{
			title: t("A REVIEW.md per repo"),
			sectionId: "review-md",
			summary: t("Done: seven of my repos have one, always read from the base branch so a change cannot rewrite its own review rules.")
		},
		{
			title: t("Adopt Playwright MCP"),
			sectionId: "browser-tool",
			summary: t("Done: the verify skills that drive local apps moved from Telemaco to Playwright MCP, starting with Markasso.")
		},
		{
			title: t("Audit Telemaco"),
			sectionId: "browser-tool",
			summary: t("Done in Telemaco 0.3.0: it keeps what it does best, reading the web, search and stealth fetches through the CLI and the MCP server, and the CDP server, scrape and remote are gone.")
		},
		{
			title: t("When a test encodes the old behavior"),
			sectionId: "claude-md-rules",
			summary: t("Done: the rule in the CLAUDE.md excerpt allows that one case in the same commit, never loosened, with each changed check named in the message and the human told first.")
		},
		{
			title: t("A hook that asks before every commit"),
			sectionId: "compound-commands",
			summary: t("Done, as a permission rule rather than a hook: `git commit` joins `git push` and `gh pr create` in the `ask` list, so every commit waits for the human's ok instead of relying on the agent remembering.")
		},
		{
			title: t("Merges that ask instead of failing"),
			sectionId: "compound-commands",
			summary: t("Done: `gh pr merge` sits in the `ask` list next to `git push` and `gh pr create`, so a merge asks instead of being refused.")
		},
		{
			title: t("Guardrails for system-level changes"),
			summary: t("Done as a rule in the global CLAUDE.md: back up the defaults first, bind exact types only, probe a single change and check its real effect, never loop, and check the browser afterwards.")
		},
		{
			title: t("Pre-commit hooks that never widen a commit"),
			summary: t("Done in Markasso: the hook runs the linter in check mode and never stages anything, so a commit holds only what was staged.")
		},
		{
			title: t("One reviewer, several rounds"),
			summary: t("Tune a single reviewer and feed each round the findings and failures of the previous ones, instead of stacking parallel reviewers.")
		},
		{
			title: t("A diff-triggered reliability checklist"),
			summary: t("Checklist items with a trigger readable from a diff, matched through Serval's blast radius, so only the few relevant checks run on each change.")
		},
		{
			title: t("MCP servers kept in the dotfiles"),
			summary: t("A server that vanished from the agent's local config went unnoticed until a verify step needed it, because that file lives outside the dotfiles. The plan: a script that registers every pinned server, and a doctor that reports missing tools and broken links without fixing anything.")
		},
		{
			title: t("A stale checkout flagged at session start"),
			summary: t("A session started about 80 commits behind the remote while the startup status said clean. The plan: a session-start hook that fetches with a short timeout and says how far behind the branch is.")
		},
		{
			title: t("Look before touching a shared checkout"),
			summary: t("An agent pulled in a checkout that held another session's uncommitted work: an autostash saved it, a conflict would not have. The plan: check `git status` before any pull, checkout, reset or stash, and work in a fresh worktree when the changes are not the agent's own.")
		},
		{
			title: t("Config links that always point at main"),
			summary: t("Config files are linked from the checkout where setup branches are worked on, so merged changes stay off while it sits on a branch. The plan: link to a worktree that always tracks main.")
		}
	],
	changelog: [
		{
			date: "2026-12-20",
			summary: t("A new practice: Claude Code and Codex now read the same instruction file, and each keeps only its own extras. Work on frontier models gets a time box chosen up front. A new pitfall: a worktree that shares the main checkout's build folder, and servers stopped while the human was still using them."),
			sections: ["shared-instructions", "orchestrator-subagents", "worktree-shared-build"]
		},
		{
			date: "2026-12-15",
			summary: t("The index now opens on a short workflow (plan, delegate, review the diff) and groups everything else into four parts, with every old link still working. The second opinion, the REVIEW.md and the subagents practices move from trial to adopted."),
			sections: ["second-opinion", "review-md", "orchestrator-subagents"]
		},
		{
			date: "2026-12-11",
			summary: t("Subagents now fan out only on independent slices, and a verifier with no edit tools judges every change it did not write: on its first run it caught an allowlist that let read-only commands run or write anything. A new pitfall: one risky step in a chained command gets the whole command blocked, and `ask` rules must follow a move to `git -C`. The roadmap puts done items first, and seven repos now have a REVIEW.md."),
			sections: ["orchestrator-subagents", "compound-commands"]
		},
		{
			date: "2026-12-03",
			summary: t("A new practice: one session plans and checks, subagents with tight briefs do the work. The roadmap gains config links that always point at main."),
			sections: ["orchestrator-subagents"]
		},
		{
			date: "2026-12-02",
			summary: t("Two new pitfalls: agent memory that follows the launch folder, and interactive prompts the agent's shell cannot answer. Secrets pasted from the clipboard are stripped and checked before use, and the roadmap gains a check before touching a shared checkout."),
			sections: ["memory-by-folder", "interactive-prompts", "secrets-in-transcript"]
		},
		{
			date: "2026-11-30",
			summary: t("Two new pitfalls: aliases that follow the agent into its shell, and worktrees that die with the session's scratchpad. The CLAUDE.md excerpt allows one case where a check changes with the code. Seven roadmap items are done, among them commits and merges that ask first, and two new ones cover the agent's MCP config and stale checkouts."),
			sections: ["agent-shell-aliases", "scratchpad-worktrees", "claude-md-rules"]
		},
		{
			date: "2026-11-26",
			summary: t("Codex is now the default second opinion, and reviewer CLIs run with stdin closed, a log file and a timeout. Auto mode rules only work in user settings, so project risks become permission rules. The improvement log asks before writing, agent dev servers open no browser tabs, and the roadmap gains three items."),
			sections: ["second-opinion", "global-settings-drift", "improvement-log", "dev-server-port"]
		},
		{
			date: "2026-11-23",
			summary: t("A new pitfall: \"no checks reported\" right after opening a pull request is not a pass, and a review that ran without reviewing is not green. The roadmap gains guardrails for system-level changes made by an agent."),
			sections: ["pr-checks-not-a-pass"]
		},
		{
			date: "2026-11-20",
			summary: t("New name: How we build is now the Agent Playbook, at /agent-playbook/ with the `playbook` command. Old links and deep links still work: they redirect to the same section.")
		},
		{
			date: "2026-11-20",
			summary: t("The roadmap caught up with reality: Playwright MCP now drives the verify skills and Telemaco has been slimmed down, so both items point to the browser tool section, whose Markasso example is now the real Playwright skill."),
			sections: ["browser-tool"]
		},
		{
			date: "2026-11-20",
			summary: t("A new practice, an improvement log for the setup itself, and a pitfall on project settings leaking into the shared global file. Read-only reviews now forbid writing commands too, and a repo without a REVIEW.md gets a first version proposed from its fix commits."),
			sections: ["improvement-log", "global-settings-drift", "second-opinion", "review-md"]
		},
		{
			date: "2026-11-18",
			summary: t("Two new practices, a Stop hook in observe mode and a REVIEW.md read from the base branch, and a pitfall on secrets in the transcript. The second opinion now sizes the model to the task, the browser tool decision is in the global rules, and the Playwright setup matches the real one."),
			sections: ["verify-gate", "review-md", "secrets-in-transcript", "second-opinion", "browser-tool", "claude-md-rules"]
		},
		{
			date: "2026-11-17",
			summary: t("First edition: six practices, four pitfalls and a roadmap, on a page of its own with a link for every section.")
		}
	]
};

const links = {
	github: "https://github.com/AlbertoBarrago",
	email: `mailto:${email}`,
	bsky: "https://bsky.app/profile/albzoser.bsky.social"
};

/**
 * @typedef {{ label: string, href: string, text: string, external: boolean }} ContactLink
 * `text` is the display form of `href`; external links open in a new tab.
 */

/** @type {readonly ContactLink[]} */
const contactLinks = Object.freeze([
	{ label: "email", href: links.email, text: email, external: false },
	{ label: "github", href: links.github, text: "github.com/AlbertoBarrago", external: true },
	{ label: "bluesky", href: links.bsky, text: "@albzoser.bsky.social", external: true }
]);

/**
 * Tracks the `music` command rotates through, as [title, artist] pairs.
 * @type {readonly (readonly [title: string, artist: string])[]}
 */
const musicPicks = Object.freeze([
	["Beyond Beliefs", "Ben Böhmer"],
	["Father Ocean (Ben Böhmer Remix)", "Monolink, Ben Böhmer"],
	["Wicked Games", "Parra for Cuva, Anna Naklab"],
	["Mi Mujer", "Nicolas Jaar"],
	["Empty Floor", "Jan Blomqvist"],
	["Abu Simbel", "Adriatique, WhoMadeWho"],
	["Fingerprint", "Lane 8"],
	["Rej", "Âme"],
	["The Rapture Pt.III", "&ME"]
]);

/**
 * Home page meta description, in English: the client and the prerender
 * translate it with t(), so the Italian text lives only in i18n.js.
 */
const homeDescription = "Senior Software Engineer and product builder designing reliable systems and shipping production software across web, mobile, cloud, and AI.";

const version = pkg.version;

const downloadCv = () => {
	const link = document.createElement("a");
	link.href = `/${cv_filename}`;
	link.download = cv_filename;
	link.dispatchEvent(new MouseEvent("click"));
};

export {
	homeDescription,
	name,
	role,
	location,
	email,
	profile,
	skills,
	experience,
	openSource,
	brewFormulas,
	utils,
	agentPlaybook,
	links,
	contactLinks,
	musicPicks,
	version,
	downloadCv
};
