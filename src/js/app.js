import { language, locale, homePath, articlePath, articlesIndexPath, guidePath, privacyPath, t, formatDate } from './i18n.js';
/**
 * @file Interactive terminal portfolio
 * @description Keyboard-first portfolio shell with command history, shortcuts,
 * accessible output, and embedded retro games.
 */

import {
	homeDescription, name, role, location, profile, skills, experience,
	openSource, brewFormulas, utils, agentPlaybook, contactLinks, musicPicks, version, downloadCv, email,
} from './index.js';
import { inlineMarkup, guideDiagrams, guideSections, isoDay, resolveSectionId, wrapIndex } from './agent-playbook.js';
import { guideArticleHTML, guideCardHTML, guideContentsHTML, FLOW_IDS, ROADMAP_ID, CHANGELOG_ID } from './agent-playbook-view.js';
import { initSpaceInvaders } from './games/spaceInvaders.js';
import { initTetris } from './games/tetris.js';
import { initPong } from './games/pong.js';
import { initFlappyBird } from './games/flappyBird.js';
import { printConsoleBanner } from './console-banner.js';
import { escapeHTML, prefersReducedMotion } from './utils.js';
import { startNowPlaying } from './now-playing.js';
import { createContactChat } from './contact-chat.js';
import { createMagicWand, readWandPreference, writeWandPreference } from './magic-wand.js';
import {
	articles, getArticleHTML, sortArticlesByDateAscending, sortArticlesByDateDescending,
	filterArticles, articleTags, articleExcerpt,
} from './articles.js';
import { uniqueHeadingId } from './heading-ids.js';
import { launchConfetti } from './confetti.js';
import { isHolidaySeason, isLaunchHour, holidayHTML, countdownRowsHTML, snowfallHTML } from './holiday.js';

/** @typedef {'space' | 'tetris' | 'pong' | 'flappy'} GameName */
/** @typedef {{ label: string, key: string }} GameControl */

const PROMPT = 'alberto@portfolio:~';
/** Page load timestamp: the shell's uptime origin, and the date the New Year launch is decided on. */
const BOOT_TIME = Date.now();
/** The chat needs both the Worker and the Turnstile site key; without them `contact` stays links only. */
const CONTACT_CHAT_ENABLED = Boolean(import.meta.env.VITE_CONTACT_ENDPOINT && import.meta.env.VITE_TURNSTILE_SITE_KEY);
/** Seasonal decorations (1 Dec - 6 Jan), decided once per page load. */
const HOLIDAY_SEASON = isHolidaySeason(new Date(BOOT_TIME));
const COMMAND_NAMES = Object.freeze([
	'help', 'about', 'skills', 'experience', 'projects', 'articles', 'playbook', 'utils', 'contact',
	...(CONTACT_CHAT_ENABLED ? ['contact chat', 'contact message'] : []), 'cv', 'privacy',
	'games', 'play', 'ls', 'tree', 'neofetch', 'history', 'date', 'clear', 'rss', 'music', 'wand',
	...(HOLIDAY_SEASON ? ['xmas'] : []),
]);
const MOBILE_COMMANDS = Object.freeze([
	['help', 'help'], ['about', 'about'], ['projects', 'projects'], ['articles', 'articles'],
	['playbook', 'playbook'], ['experience', 'experience'], ['skills', 'skills'],
	['utils', 'utils'], ['games', 'games'], ['contact', 'contact'],
]);

/** @type {Readonly<Record<GameName, string>>} */
const GAME_TITLES = Object.freeze({
	space: 'SPACE INVADERS', tetris: 'TETRIS', pong: 'PONG', flappy: 'FLAPPY BIRD',
});

/** @type {Readonly<Record<GameName, readonly GameControl[]>>} */
const GAME_CONTROLS = Object.freeze({
	space: [
		{ label: 'START', key: 'Enter' }, { label: '←', key: 'ArrowLeft' },
		{ label: 'FIRE', key: ' ' }, { label: '→', key: 'ArrowRight' },
	],
	tetris: [
		{ label: 'START', key: 'Enter' }, { label: '←', key: 'ArrowLeft' },
		{ label: 'ROT', key: 'ArrowUp' }, { label: '→', key: 'ArrowRight' },
		{ label: '↓', key: 'ArrowDown' },
	],
	pong: [
		{ label: 'START', key: 'Enter' }, { label: '↑', key: 'ArrowUp' },
		{ label: '↓', key: 'ArrowDown' },
	],
	flappy: [{ label: 'START', key: 'Enter' }, { label: 'FLAP', key: ' ' }],
});

/** @type {Readonly<Record<GameName, (canvas: HTMLCanvasElement, onExit: () => void) => (() => void)>>} */
const GAME_INIT = Object.freeze({
	space: initSpaceInvaders, tetris: initTetris, pong: initPong, flappy: initFlappyBird,
});

const SECRET_ART = Object.freeze([
	"        /\\_/\\",
	"       ( o.o )",
	"        > ^ <",
	"       /|   |\\",
	"      (_|   |_)",
	"         W W",
	"",
	"      I LOVE CAT",
]);
const ALBZ_ART = Object.freeze([
	"    _    _     ____   _____",
	"   / \\  | |   | __ ) |__  /",
	"  / _ \\ | |   |  _ \\   / /",
	" / ___ \\| |___| |_) | / /_",
	"/_/   \\_\\_____|____/ /____|",
]);
const GLITCH_CHARS = '#%@*+=-<>/\\|';

const REPEATING_CONTROL_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowDown']);
/** @type {Map<number, { key: string, button: HTMLElement, delayId?: number, intervalId?: number }>} */
const activeControlPointers = new Map();
/** @type {string[]} */
const commandHistory = [];
let historyIndex = 0;
let lastTabPrefix = null;
/** @type {(() => void) | null} */
let gameCleanup = null;
/** @type {IntersectionObserver | null} */
let tocObserver = null;
/** @type {{ container: HTMLElement, handler: () => void } | null} */
let tocScrollFallback = null;
/** @type {(() => void) | null} */
let readerProgressCleanup = null;

const app = /** @type {HTMLDivElement} */ (document.getElementById('app'));


function metaLanguage(slug) {
	return articles.find((article) => article.slug === slug)?.language ?? 'en';
}

/**
 * What the document head and the language selector need to know about the
 * view on screen. `alternates.it` is null when the view has no Italian
 * version: the IT link then falls back to the Italian home.
 * @typedef {{
 *   path: string,
 *   title: string,
 *   description: string,
 *   type: 'article' | 'website',
 *   alternates: { en: string, it: string | null },
 * }} PageMeta
 */

/** @param {PageMeta['alternates']} alternates */
function languageSelectorHTML(alternates) {
	return `<nav class="language-selector" aria-label="${t('Language')}">
		<a href="${alternates.it ?? '/it/'}" hreflang="it" ${language === 'it' ? 'aria-current="page"' : ''} ${alternates.it ? '' : `title="${t('Italian version not available: go to the Italian portfolio')}"`}><span lang="it">IT</span></a>
		<span aria-hidden="true">|</span>
		<a href="${alternates.en}" lang="en" hreflang="en" ${language === 'en' ? 'aria-current="page"' : ''}>EN</a>
	</nav>`;
}

const homeTitle = 'Alberto Barrago | Senior Software Engineer & Product Builder';

/** @returns {PageMeta} */
function homePage() {
	return { path: homePath, title: homeTitle, description: t(homeDescription), type: 'website', alternates: { en: '/', it: '/it/' } };
}

/** @returns {PageMeta} */
function blogIndexPage() {
	return {
		path: articlesIndexPath(),
		title: `${t('Articles')} | Alberto Barrago`,
		description: t('Technical articles and notes by Alberto Barrago.'),
		type: 'website',
		alternates: { en: articlesIndexPath('en'), it: articlesIndexPath('it') },
	};
}

/** @param {string} slug @returns {PageMeta} */
function articlePage(slug) {
	const meta = articles.find((article) => article.slug === slug);
	if (!meta) return homePage();
	return {
		path: articlePath(meta.slug, meta.language),
		title: `${meta.title} | Alberto Barrago`,
		description: (getArticleHTML(meta.slug) ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 155),
		type: 'article',
		alternates: { en: articlePath(slug, 'en'), it: meta.hasItalian ? articlePath(slug, 'it') : null },
	};
}

/** @returns {PageMeta} */
function guidePage() {
	return {
		path: guidePath(),
		title: `${t('Agent Playbook')} | Alberto Barrago`,
		description: t('A practical guide to how I work with coding agents. Each practice says why it matters, how to do it, and gives you a block to copy.'),
		type: 'article',
		alternates: { en: guidePath('en'), it: guidePath('it') },
	};
}

/** @param {PageMeta} [page] */
function updatePageMetadata(page = homePage()) {
	const url = `${window.location.origin}${page.path}`;
	document.title = page.title;
	document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
	for (const [selector, value] of [
		['meta[name="description"]', page.description], ['meta[property="og:description"]', page.description],
		['meta[name="twitter:description"]', page.description], ['meta[property="og:title"]', page.title],
		['meta[name="twitter:title"]', page.title], ['meta[property="og:url"]', url],
		['meta[property="og:type"]', page.type],
	]) document.querySelector(selector)?.setAttribute('content', value);
	document.querySelectorAll('link[hreflang]').forEach((link) => link.remove());
	/** @type {[string, string | null][]} */
	const alternates = [['en', page.alternates.en], ['it', page.alternates.it], ['x-default', page.alternates.en]];
	for (const [hreflang, path] of alternates) {
		if (!path) continue;
		const link = document.createElement('link');
		link.rel = 'alternate';
		link.hreflang = hreflang;
		link.href = `${window.location.origin}${path}`;
		document.head.appendChild(link);
	}
}

function terminalHTML() {
	const shortcuts = MOBILE_COMMANDS.map(([label, command]) =>
		`<button class="mobile-command" type="button" data-command="${command}">${label}</button>`
	).join('');

	return `<main class="terminal" aria-label="${t('Alberto Barrago portfolio terminal')}">
		<div class="terminal-topbar">
			<a class="terminal-link muted terminal-privacy" href="${privacyPath()}">${t('Privacy: no cookies')}</a>
			${languageSelectorHTML(homePage().alternates)}
		</div>
		<div class="terminal-glow" aria-hidden="true"></div>
		<section class="terminal-output" id="terminal-output" role="log" aria-live="polite" aria-relevant="additions"></section>
		<div class="terminal-bottom">
			<form class="terminal-input-line" id="terminal-form" autocomplete="off">
				<label class="sr-only" for="terminal-input">${t("Terminal command")}</label>
				<span class="prompt" aria-hidden="true"><span class="prompt-user">${PROMPT}</span><span class="prompt-symbol">$</span></span>
				<input id="terminal-input" class="terminal-input" name="command" type="text"
					autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"
					aria-describedby="terminal-hint" autofocus>
			</form>
			<p class="sr-only" id="terminal-hint">${t("Type help to list available commands. Use up and down arrows for command history.")}</p>
			<nav class="mobile-commands" aria-label="${t('Quick terminal commands')}">${shortcuts}</nav>
		</div>
	</main>
	<div class="crt-overlay" aria-hidden="true"></div>`;
}

function bannerHTML() {
	return `<div class="ascii-banner accent" role="img" aria-label="ALBZ">${ALBZ_ART.join('\n')}</div>
<div class="boot-copy"><span class="muted">Portfolio shell v${version}</span>
<span>${role} · Product Builder</span>

${t("15+ years: from INPS distribution systems to products for global brands.")}
${t("Technical leadership · Architecture · Web · Mobile · Cloud · AI")}

${t("I turn ambiguity into reliable systems and useful products.")}
<span class="muted">${t('Based in')} ${location}</span>
${articles.length ? `
<span class="muted">${t("Latest write-up:")}</span> <button class="inline-command command" data-command="cat ${articles[articles.length - 1].slug}.md">${articles[articles.length - 1].title} →</button>${language === 'it' && articles[articles.length - 1].language === 'en' ? ` <span class="muted">(${t('in English')})</span>` : ''}` : ''}<span class="muted" data-now-playing hidden></span>

${t('Type')} <button class="inline-command command" data-command="help">help</button> ${t('to explore, or')} <button class="inline-command command" data-command="contact">contact</button> <span class="boot-hint-desktop">${t('to get in touch.')}</span><span class="boot-hint-mobile">${t('to get in touch. The shortcuts below work too.')}</span></div>`;
}

function dailyMusicHTML() {
	// Rome's calendar day keeps the selection identical across visitor time zones.
	const parts = new Intl.DateTimeFormat('en-GB', {
		timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit',
	}).formatToParts(new Date());
	const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
	const day = Math.floor(Date.UTC(Number(date.year), Number(date.month) - 1, Number(date.day)) / 86400000);
	const start = day % musicPicks.length;
	const picks = Array.from({ length: 3 }, (_, index) => musicPicks[(start + index * 4) % musicPicks.length]);
	return `<p class="output-title">${t("Today's recommendations")}</p>
<ul class="music-picks">${picks.map(([title, artist]) => `<li><a class="terminal-link" href="https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`)}" target="_blank" rel="noopener noreferrer">${escapeHTML(title)}</a> <span class="muted">· ${escapeHTML(artist)}</span></li>`).join('')}</ul>
<p class="output-note">${t('Three picks from my listening rotation, changing daily. Links open Spotify search.')}</p>`;
}

/**
 * One row of the help listing. A row may expose several commands (`ls / tree`):
 * each gets its own button, so the label shown is never parsed to find the
 * command it runs.
 * @typedef {{ commands: readonly { label: string, command: string }[], description: string }} HelpEntry
 */

/** @param {string} name @returns {{ label: string, command: string }} */
const helpCommand = (name) => ({ label: name, command: name });

function helpHTML() {
	/** @type {readonly HelpEntry[]} */
	const entries = [
		{ commands: [helpCommand('about')], description: t("Short profile and current role") },
		{ commands: [helpCommand('skills')], description: t("Technical toolbox by area") },
		{ commands: [helpCommand('experience')], description: t("Professional timeline") },
		{ commands: [helpCommand('projects')], description: t("Selected open-source work and Homebrew formulae") },
		{ commands: [helpCommand('articles')], description: t("Technical articles and notes") },
		{ commands: [helpCommand('playbook')], description: t("A practical guide to working with coding agents") },
		{ commands: [helpCommand('rss')], description: t("Subscribe to the articles feed") },
		{ commands: [helpCommand('music')], description: t("Listen to a track I've picked") },
		{ commands: [helpCommand('utils')], description: t("Useful free resources and links") },
		{ commands: [helpCommand('contact')], description: t("Ways to get in touch") },
		...(CONTACT_CHAT_ENABLED ? [
			{ commands: [helpCommand('contact chat')], description: t("Tell my assistant what you need, and it passes it on") },
			{ commands: [helpCommand('contact message')], description: t("Send me a message directly, no AI involved") },
		] : []),
		{ commands: [helpCommand('cv')], description: t("Download my resume") },
		{ commands: [helpCommand('privacy')], description: t("Read the privacy policy") },
		{ commands: [helpCommand('games')], description: t("List embedded retro games") },
		// `play` needs a game name: the button lists the games, whose entries launch them.
		{ commands: [{ label: 'play &lt;game&gt;', command: 'games' }], description: t("Launch space, tetris, pong, or flappy") },
		{ commands: [helpCommand('ls'), helpCommand('tree')], description: t("Browse the portfolio filesystem") },
		{ commands: [helpCommand('neofetch')], description: t("Compact system profile") },
		{ commands: [helpCommand('wand')], description: t("Toggle the magic wand cursor (wand on / wand off)") },
		{ commands: [helpCommand('history'), helpCommand('date'), helpCommand('clear')], description: t("Terminal utilities") },
		...(HOLIDAY_SEASON ? [{ commands: [helpCommand('xmas')], description: t("Holiday greetings, for everyone") }] : []),
	];

	return `<div class="output-title">${t("Available commands")}</div>
<div class="command-list">${entries.map(({ commands, description }) =>
		`<div><span class="command">${commands.map(({ label, command }) =>
			`<button class="inline-command command" data-command="${command}">${label}</button>`
		).join(' / ')}</span><span class="muted">${description}</span></div>`
	).join('')}</div>
<div class="output-note">${t('Tip: press')} <span class="key">Tab</span> ${t('to autocomplete and')} <span class="key">↑</span>/<span class="key">↓</span> ${t('for history.')}</div>`;
}

function aboutHTML() {
	return `<div class="output-title">${name}</div>
<div class="key-value"><span class="label">${t("role")}</span><span>${role}</span>
<span class="label">${t("location")}</span><span>${location}</span>
<span class="label">${t("focus")}</span><span>${t("Product engineering · architecture · technical leadership")}</span>
<span class="label">${t("status")}</span><span class="green">${t("Building useful things")}</span></div>
<p class="prose">${profile}</p>
<div class="output-links"><button class="inline-command command" data-command="projects">${t("view projects")}</button><button class="inline-command command" data-command="contact">${t("contact me")}</button><button class="inline-command command" data-command="cv">${t("download cv")}</button></div>`;
}

function skillsHTML() {
	return `<div class="output-title">${t("Technical toolbox")}</div>
<blockquote class="skills-quote">${t("Started with a single tool, today I find myself conducting an entire orchestra.")}</blockquote>
<p class="skills-whisper">${t("I'm an AI whisperer.")}</p>
<div class="skills-list">${Object.entries(skills).map(([category, items]) =>
		`<div class="skill-row"><span class="label">${category}</span><span>${items.join('  ·  ')}</span></div>`
	).join('')}</div>`;
}

function experienceHTML() {
	return `<div class="output-title">${t("Experience")}</div>
<div class="timeline">${experience.map((job) => `<article class="timeline-item">
	<span class="timeline-period">${job.period}</span>
	<div><div><span class="green">${job.role}</span> <span class="muted">@ ${job.company}</span></div>
	<p>${job.highlight}</p></div>
</article>`).join('')}</div>`;
}

function projectsHTML() {
	return `<div class="output-title">${t("Selected projects")}</div>
<div class="project-list">${openSource.map((project) => `<article class="project-item">
	<div><a class="terminal-link project-name" href="${project.url}" target="_blank" rel="noopener noreferrer">${project.name} ↗</a><span class="project-language">${project.language}</span></div>
	<p>${project.description}</p>${project.badges?.length ? `
	<div class="project-badges">${project.badges.map((badge) => `<a href="${badge.href}" target="_blank" rel="noopener noreferrer"><img height="20" src="${badge.src}" alt="${badge.alt}" loading="lazy" /></a>`).join('')}</div>` : ''}
</article>`).join('')}</div>
<div class="output-title output-title-spaced">${t("Homebrew formulae")}</div>
<p class="prose">${t("Command-line tools I've packaged and maintain via Homebrew taps.")}</p>
<div class="project-list">${brewFormulas.map((formula) => `<article class="project-item">
	<div><a class="terminal-link project-name" href="${formula.url}" target="_blank" rel="noopener noreferrer">${formula.name} ↗</a><span class="project-language">${formula.tap}</span></div>
	<p>${formula.description}</p>
	<p class="brew-install"><code>${formula.install}</code></p>
</article>`).join('')}</div>`;
}

/** @typedef {'desc' | 'asc'} BlogOrder */
/** @typedef {{ query: string, tag: string, order: BlogOrder }} BlogFilters */

const BLOG_FILTERS_KEY = 'blogFilters';
const BLOG_TAGS = articleTags(articles);
/** Tags used by a single article stay reachable from the post itself, not as chips. */
const BLOG_CHIP_TAGS = BLOG_TAGS.filter(({ count }) => count > 1);
const LATEST_SLUG = articles.at(-1)?.slug;

/**
 * Restores the last blog filters, discarding anything malformed or a tag
 * that no longer exists, so stale storage can never hide every article.
 * @returns {BlogFilters}
 */
function loadBlogFilters() {
	/** @type {BlogFilters} */
	const defaults = { query: '', tag: '', order: 'desc' };
	try {
		const stored = JSON.parse(localStorage.getItem(BLOG_FILTERS_KEY) ?? 'null');
		if (!stored || typeof stored !== 'object') return defaults;
		return {
			query: typeof stored.query === 'string' ? stored.query : '',
			tag: typeof stored.tag === 'string' && BLOG_TAGS.some(({ tag }) => tag === stored.tag) ? stored.tag : '',
			order: stored.order === 'asc' ? 'asc' : 'desc',
		};
	} catch (error) {
		console.warn('Could not restore blog filters, using defaults.', error);
		return defaults;
	}
}

const blogFilters = loadBlogFilters();

function saveBlogFilters() {
	try {
		localStorage.setItem(BLOG_FILTERS_KEY, JSON.stringify(blogFilters));
	} catch (error) {
		console.warn('Could not persist blog filters.', error);
	}
}

/** @param {import('./articles.js').ArticleMeta} article @returns {string} */
function blogPostHTML(article) {
	const html = getArticleHTML(article.slug) ?? '';
	const isLatest = article.slug === LATEST_SLUG;
	const tags = article.tags.map((tag) =>
		`<li><button class="blog-post-tag" type="button" data-action="filter-tag" data-tag="${tag}" aria-pressed="${blogFilters.tag === tag}">#${tag}</button></li>`
	).join('');
	return `<article class="blog-post${isLatest ? ' is-latest' : ''}" lang="${article.language}" aria-labelledby="post-${article.slug}">
		<p class="blog-post-meta">
			<time datetime="${article.date}">${formatDate(article.date)}</time>
			<span>~${articleStats(html).minutes} ${t('min read')}</span>
			${isLatest ? `<span class="blog-post-badge">${t('latest')}</span>` : ''}
			${language === 'it' && article.language === 'en' ? `<span>${t('Available in English')}</span>` : ''}
		</p>
		<h2 class="blog-post-title" id="post-${article.slug}"><button class="blog-post-link" type="button" data-action="read-article" data-slug="${article.slug}">${article.title}</button></h2>
		<p class="blog-post-excerpt">${escapeHTML(articleExcerpt(html))}</p>
		<div class="blog-post-footer">
			${tags ? `<ul class="blog-post-tags" aria-label="Tags">${tags}</ul>` : ''}
			${article.label ? `<span class="reader-label">${article.label}</span>` : ''}
		</div>
	</article>`;
}

/** Shell of the blog index overlay; the filterable parts are filled by renderBlogResults. */
function blogIndexHTML() {
	return `<div class="article-reader blog-index" id="blog-index" role="dialog" aria-modal="true" aria-labelledby="blog-title">
		<div class="article-reader-topbar">
			<button class="reader-back" type="button" data-action="close-blog">${t("back")}</button>
			<div class="reader-actions">
				${languageSelectorHTML(blogIndexPage().alternates)}
				<span class="reader-hint muted" aria-hidden="true">${t("ESC · CLOSE")}</span>
			</div>
		</div>
		<div class="article-reader-body">
			<div class="article-reader-main blog-main">
				<header class="blog-header">
					<h1 class="blog-title" id="blog-title" tabindex="-1">~/articles</h1>
					<p class="blog-intro">${t("Notes on the tools I build, the code I ship and the craft behind both.")}</p>
				</header>
				${articles.length === 0 ? `<p class="blog-empty">${t("No articles yet.")}</p>` : `
				<search class="blog-controls">
					<label class="blog-search" for="blog-search">
						<span class="blog-search-prompt" aria-hidden="true">grep</span>
						<span class="sr-only">${t("Filter articles")}</span>
						<input id="blog-search" class="blog-search-input" type="search" value="${escapeHTML(blogFilters.query)}"
							placeholder="${t("filter by title or tag")}" autocomplete="off" autocapitalize="off" spellcheck="false"
							aria-controls="blog-list" aria-describedby="blog-count">
					</label>
					<button class="reader-action blog-sort" type="button" id="blog-sort" data-action="toggle-sort" aria-controls="blog-list"></button>
				</search>
				<div class="blog-tags" id="blog-tags" role="group" aria-label="${t("Filter by tag")}"></div>
				<p class="blog-count" id="blog-count" role="status" aria-live="polite"></p>
				<div class="blog-list" id="blog-list"></div>`}
			</div>
		</div>
	</div>`;
}

/**
 * Re-renders the filter-dependent parts of the blog index in place, leaving
 * the search input untouched so typing never loses focus or caret position.
 * @param {string} [focusTag] when set, focus moves to that tag's chip (or the
 *   "all" chip for an empty string) because the clicked control was replaced.
 */
function renderBlogResults(focusTag) {
	const overlay = document.getElementById('blog-index');
	const list = overlay?.querySelector('#blog-list');
	if (!overlay || !list) return;
	const filtered = filterArticles(articles, blogFilters);
	const visible = blogFilters.order === 'desc' ? sortArticlesByDateDescending(filtered) : sortArticlesByDateAscending(filtered);
	const chips = BLOG_CHIP_TAGS.some(({ tag }) => tag === blogFilters.tag) || !blogFilters.tag
		? BLOG_CHIP_TAGS
		: [...BLOG_CHIP_TAGS, ...BLOG_TAGS.filter(({ tag }) => tag === blogFilters.tag)];

	const sort = /** @type {HTMLButtonElement} */ (overlay.querySelector('#blog-sort'));
	sort.textContent = blogFilters.order === 'desc' ? `${t('newest first')} ↓` : `${t('oldest first')} ↑`;
	/** @type {HTMLElement} */ (overlay.querySelector('#blog-tags')).innerHTML = [
		`<button class="tag-chip" type="button" data-action="filter-tag" data-tag="" aria-pressed="${!blogFilters.tag}">${t('all')}</button>`,
		...chips.map(({ tag, count }) =>
			`<button class="tag-chip" type="button" data-action="filter-tag" data-tag="${tag}" aria-pressed="${blogFilters.tag === tag}">#${tag}<span class="tag-count" aria-label="(${count})">${count}</span></button>`
		),
	].join('');
	/** @type {HTMLElement} */ (overlay.querySelector('#blog-count')).textContent =
		`${visible.length}/${articles.length} ${t('Articles').toLowerCase()}`;
	const criteria = [blogFilters.query.trim() && `"${blogFilters.query.trim()}"`, blogFilters.tag && `#${blogFilters.tag}`].filter(Boolean).join(' ');
	list.innerHTML = visible.length
		? visible.map(blogPostHTML).join('')
		: `<p class="blog-empty">grep: ${t('no matches for')} ${escapeHTML(criteria)} · <button class="reader-nav-link" type="button" data-action="reset-blog-filters">${t('reset filters')}</button></p>`;

	if (focusTag !== undefined) {
		const chip = /** @type {HTMLElement | null} */ (overlay.querySelector(`#blog-tags [data-tag="${CSS.escape(focusTag)}"]`));
		// Not preventScroll: when a tag inside a post was clicked, the chip row must scroll back into view.
		(chip ?? /** @type {HTMLElement} */ (overlay.querySelector('#blog-search'))).focus();
	}
}

/** @param {string} html @returns {HTMLDivElement} */
function appendOverlay(html) {
	const wrapper = document.createElement('div');
	wrapper.innerHTML = html;
	const overlay = /** @type {HTMLDivElement} */ (wrapper.firstElementChild);
	// Marks full-screen overlays, so effects drawn under them (the magic wand) can pause.
	overlay.dataset.overlay = '';
	app.appendChild(overlay);
	return overlay;
}

function openBlogIndex() {
	if (!document.getElementById('blog-index')) {
		input.blur();
		const overlay = appendOverlay(blogIndexHTML());
		renderBlogResults();
		// The heading, not the search field: focusing an input would pop the keyboard on mobile.
		/** @type {HTMLElement} */ (overlay.querySelector('#blog-title')).focus({ preventScroll: true });
	}
	syncOverlayInert();
	updatePageMetadata(blogIndexPage());
	if (window.location.pathname !== articlesIndexPath()) {
		window.history.pushState(null, '', articlesIndexPath());
	}
}

function closeBlogIndex() {
	document.getElementById('blog-index')?.remove();
	syncOverlayInert();
	if (isBlogIndexLocation()) window.history.pushState(null, '', homePath);
	updatePageMetadata();
	input?.focus({ preventScroll: true });
}

/**
 * Keeps keyboard and assistive-tech focus on the topmost layer: the terminal
 * goes inert under any overlay, the blog index goes inert under the reader,
 * the guide goes inert under the diagram viewer.
 */
function syncOverlayInert() {
	const reader = document.getElementById('article-reader');
	const blogIndex = document.getElementById('blog-index');
	const diagramViewer = document.getElementById('diagram-viewer');
	const guide = document.getElementById('guide-reader');
	const terminal = app.querySelector('.terminal');
	if (terminal instanceof HTMLElement) terminal.inert = Boolean(reader || blogIndex || diagramViewer || guide);
	if (blogIndex) blogIndex.inert = Boolean(reader);
	if (guide) guide.inert = Boolean(diagramViewer);
}

/** @returns {boolean} */
function isBlogIndexLocation() {
	return /^(?:\/it)?\/articles\/?$/.test(window.location.pathname);
}

/** @param {string} tag the tag to toggle; an empty string clears the tag filter */
function toggleBlogTag(tag) {
	blogFilters.tag = blogFilters.tag === tag ? '' : tag;
	saveBlogFilters();
	renderBlogResults(tag);
}

function toggleBlogOrder() {
	blogFilters.order = blogFilters.order === 'desc' ? 'asc' : 'desc';
	saveBlogFilters();
	renderBlogResults();
}

function resetBlogFilters() {
	blogFilters.query = '';
	blogFilters.tag = '';
	saveBlogFilters();
	const search = /** @type {HTMLInputElement | null} */ (document.getElementById('blog-search'));
	if (search) search.value = '';
	renderBlogResults('');
}

const WORDS_PER_MINUTE = 200;

/** @param {string} html @returns {{ words: number, chars: number, minutes: number }} */
function articleStats(html) {
	const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
	const words = text ? text.split(' ').length : 0;
	return { words, chars: text.length, minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)) };
}

/** @param {string} slug @returns {string} */
function articleReaderHTML(slug) {
	const index = articles.findIndex((article) => article.slug === slug);
	const meta = articles[index];
	const stats = articleStats(getArticleHTML(slug) ?? '');
	const previous = articles[index - 1];
	const next = articles[index + 1];
	const nav = [
		previous
			? `<button class="reader-nav-link" type="button" data-action="read-article" data-slug="${previous.slug}">← ${previous.title}</button>`
			: '<span></span>',
		next
			? `<button class="reader-nav-link reader-nav-next" type="button" data-action="read-article" data-slug="${next.slug}">${next.title} →</button>`
			: '<span></span>',
	].join('');
	// One link action: the native share sheet where there is one, otherwise copy (shareArticle also falls back to copy).
	const linkAction = typeof navigator.share === 'function'
		? `<button class="reader-action" type="button" data-action="share-article" data-slug="${slug}">${t("share")}</button>`
		: `<button class="reader-action" type="button" data-action="copy-article-link" data-slug="${slug}">${t("copy link")}</button>`;
	return `<div class="article-reader" id="article-reader" data-slug="${slug}">
		<div class="article-reader-topbar">
			<button class="reader-back" type="button" data-action="close-reader">${t("back")}</button>
			<div class="reader-actions">
				${languageSelectorHTML(articlePage(slug).alternates)}
				<button class="reader-action reader-toc-toggle" type="button" data-action="toggle-toc" id="reader-toc-toggle" aria-expanded="false" hidden>${t("chapters")}</button>
				${linkAction}
				<span class="reader-hint muted">${t("ESC · CLOSE")}</span>
			</div>
			<div class="reader-progress" aria-hidden="true"></div>
		</div>
		<div class="article-reader-body">
			<aside class="reader-toc" id="reader-toc" hidden></aside>
			<div class="article-reader-main">
				<article class="prose" lang="${meta.language}">
					<h1>${meta.title}</h1>
					<p class="reader-meta muted">${formatDate(meta.date)}${meta.tags.length ? ` · ${meta.tags.join(' · ')}` : ''}${meta.label ? ` · <span class="reader-label">${meta.label}</span>` : ''}</p>
					<p class="reader-stats muted">${stats.words.toLocaleString(locale)} ${t('words')} · ${stats.chars.toLocaleString(locale)} ${t('chars')} · ~${stats.minutes} ${t('min read')}</p>
					${getArticleHTML(slug)}
				</article>
				<nav class="reader-nav">${nav}</nav>
			</div>
		</div>
	</div>`;
}

/** @typedef {{ id: string, text: string, level: 2 | 3 }} TocEntry */

/** @param {HTMLElement} overlay */
function buildArticleTOC(overlay) {
	const toc = /** @type {HTMLElement} */ (overlay.querySelector('#reader-toc'));
	const headings = /** @type {NodeListOf<HTMLHeadingElement>} */ (
		overlay.querySelectorAll('.prose h2, .prose h3')
	);
	if (headings.length === 0) return;

	// Ids are baked in by the Markdown renderer (scripts/markdown.mjs) so chapter
	// links work without JavaScript; only a heading that lacks one gets it here.
	const used = new Set(Array.from(headings, (heading) => heading.id).filter(Boolean));
	const entries = Array.from(headings).map((heading) => {
		if (!heading.id) heading.id = uniqueHeadingId(heading.textContent ?? '', used);
		const id = heading.id;
		return /** @type {TocEntry} */ ({
			id, text: heading.textContent ?? '', level: heading.tagName === 'H2' ? 2 : 3,
		});
	});

	toc.innerHTML = `<span class="reader-toc-title">${t("chapters")}</span><ol class="reader-toc-list">${
		entries.map((entry) =>
			`<li class="reader-toc-item level-${entry.level}"><button class="reader-toc-link" type="button" data-action="goto-heading" data-target="${entry.id}">${entry.text}</button></li>`
		).join('')
	}</ol>`;
	toc.hidden = false;
	overlay.classList.add('has-toc');
	const toggle = /** @type {HTMLButtonElement | null} */ (overlay.querySelector('#reader-toc-toggle'));
	if (toggle) toggle.hidden = false;
	observeReaderTargets(overlay, Array.from(headings));
}

/** @param {Element} overlay @param {string} id */
function activateReaderLink(overlay, id) {
	for (const link of overlay.querySelectorAll('.reader-toc-link')) {
		const active = link.getAttribute('data-target') === id;
		link.classList.toggle('is-active', active);
		const group = link.closest('details');
		if (!group) continue;
		if (active) {
			group.open = true;
			link.setAttribute('aria-current', 'location');
		} else link.removeAttribute('aria-current');
	}
}

/**
 * Scrollspy for a reader overlay (article or guide): highlights the
 * `.reader-toc-link` whose `data-target` is the id of the topmost visible
 * target. Only one reader is open at a time, so the observer is shared.
 * @param {HTMLElement} overlay
 * @param {HTMLElement[]} headings targets in page order, each with an id
 */
function observeReaderTargets(overlay, headings) {
	teardownReaderToc();
	const container = /** @type {HTMLElement} */ (overlay.querySelector('.article-reader-body'));
	/** @type {Set<string>} */
	const visible = new Set();

	/** @param {string} id */
	const setActive = (id) => {
		activateReaderLink(overlay, id);
	};

	/** @returns {boolean} true when the container is scrolled to (or near) the bottom */
	const isAtBottom = () => container.scrollTop + container.clientHeight >= container.scrollHeight - 4;

	tocObserver = new IntersectionObserver((observerEntries) => {
		for (const entry of observerEntries) {
			if (entry.isIntersecting) visible.add(entry.target.id);
			else visible.delete(entry.target.id);
		}
		// Side-by-side steps can enter together. Keep the one the reader chose.
		const focused = document.activeElement;
		const active = overlay.id === 'guide-reader' && focused && visible.has(focused.id)
			? focused
			: headings.find((heading) => visible.has(heading.id));
		if (active) setActive(active.id);
		else if (isAtBottom()) {
			setActive(headings[headings.length - 1].id);
		}
	}, { root: container, rootMargin: '0px 0px -72% 0px', threshold: 0 });

	headings.forEach((heading) => /** @type {IntersectionObserver} */ (tocObserver).observe(heading));
	setActive(headings[0].id);

	// On short screens / short trailing sections the last heading's trigger zone
	// (shrunk by rootMargin) can sit above the scrollable bottom, so it never
	// crosses the IntersectionObserver threshold. A plain scroll listener
	// guarantees the last chapter still activates once the user hits bottom.
	const scrollHandler = () => { if (isAtBottom()) setActive(headings[headings.length - 1].id); };
	container.addEventListener('scroll', scrollHandler, { passive: true });
	tocScrollFallback = { container, handler: scrollHandler };
}

/**
 * Drives the reading-progress bar under the reader topbar from the scroll
 * position of the reader body, one update per animation frame.
 * @param {HTMLElement} overlay
 */
function trackReadingProgress(overlay) {
	stopReadingProgress();
	const container = /** @type {HTMLElement} */ (overlay.querySelector('.article-reader-body'));
	const bar = /** @type {HTMLElement} */ (overlay.querySelector('.reader-progress'));
	let frame = 0;
	const update = () => {
		frame = 0;
		const scrollable = container.scrollHeight - container.clientHeight;
		// An article that fits on screen is read in full.
		const ratio = scrollable > 0 ? Math.min(1, container.scrollTop / scrollable) : 1;
		bar.style.transform = `scaleX(${ratio})`;
	};
	const handler = () => { if (!frame) frame = requestAnimationFrame(update); };
	container.addEventListener('scroll', handler, { passive: true });
	// A resize changes the scrollable distance without a scroll event: recompute on both the viewport and the content.
	const resizeObserver = new ResizeObserver(handler);
	resizeObserver.observe(container);
	const content = container.querySelector('article.prose');
	if (content) resizeObserver.observe(content);
	readerProgressCleanup = () => {
		container.removeEventListener('scroll', handler);
		resizeObserver.disconnect();
		cancelAnimationFrame(frame);
	};
	update();
}

/** Detaches the reading-progress listener of the open article reader. */
function stopReadingProgress() {
	readerProgressCleanup?.();
	readerProgressCleanup = null;
}

/**
 * @returns {string | undefined} the URL fragment on an article path, the id
 *   of the chapter to open at. The legacy `#article/<slug>` hash lives on
 *   other paths, so it is never mistaken for a chapter.
 */
function articleHeadingFromLocation() {
	if (!/^(?:\/it)?\/articles\/[^/]+\/?$/.test(window.location.pathname)) return undefined;
	try {
		return decodeURIComponent(window.location.hash.slice(1)) || undefined;
	} catch {
		// A malformed percent-encoding cannot match a heading id: open at the top.
		return undefined;
	}
}

/**
 * Scrolls the article reader to the chapter with this id, if there is one.
 * @param {string} id
 * @param {ScrollBehavior} behavior
 * @returns {boolean} whether the chapter exists
 */
function scrollArticleTo(id, behavior) {
	const overlay = document.getElementById('article-reader');
	const heading = overlay?.querySelector(`.prose #${CSS.escape(id)}`);
	if (heading instanceof HTMLElement) focusReaderTarget(heading);
	heading?.scrollIntoView({ behavior, block: 'start' });
	setReaderTocOpen(overlay, false);
	return Boolean(heading);
}

/**
 * Moves focus to a chapter heading or guide section the reader just jumped to,
 * so keyboard focus follows the view instead of staying on a TOC link that may
 * sit in a closed, offscreen drawer. Focus happens before the scroll and with
 * `preventScroll`, so it never cuts a smooth scroll short.
 * @param {HTMLElement} target
 */
function focusReaderTarget(target) {
	// Headings are not focusable: -1 makes them focusable from script only (no outline, see page.css).
	if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
	target.focus({ preventScroll: true });
}

/**
 * Opens or closes a reader's chapters drawer (narrow screens only: on desktop
 * the TOC is a sidebar and `.is-open` has no effect). The closed drawer is
 * `visibility: hidden` in page.css, which keeps its links out of the tab order.
 * @param {Element | null} overlay the article or guide reader
 * @param {boolean} open
 * @param {{ focus?: boolean }} [options] move focus into the drawer on open, back to the toggle on close
 */
function setReaderTocOpen(overlay, open, { focus = false } = {}) {
	const toc = overlay?.querySelector('.reader-toc');
	if (!(toc instanceof HTMLElement)) return;
	toc.classList.toggle('is-open', open);
	const toggle = overlay?.querySelector('[data-action="toggle-toc"]');
	toggle?.setAttribute('aria-expanded', String(open));
	if (!focus) return;
	const link = toc.querySelector('.reader-toc-link.is-active') ?? toc.querySelector('.reader-toc-link');
	const group = link?.closest('details');
	if (open && group) group.open = true;
	const destination = open ? link : toggle;
	if (!(destination instanceof HTMLElement)) return;
	destination.focus({ preventScroll: true });
	// The drawer keeps its last scroll position: bring the focused chapter into view inside it.
	if (open) destination.scrollIntoView({ block: 'nearest' });
}

/**
 * Opens an article in the reader. The URL becomes the article path: pushed
 * when coming from another view, left as is (fragment included) on boot and
 * back/forward. A `heading` from the URL fragment is scrolled to once the
 * chapter ids exist.
 * @param {string} slug
 * @param {string} [heading] chapter id, see slugifyHeading
 */
function openArticleReader(slug, heading) {
	if (language === 'it' && metaLanguage(slug) === 'en') {
		window.location.assign(`${articlePath(slug, 'en')}${heading ? `#${encodeURIComponent(heading)}` : ''}`);
		return;
	}
	removeArticleReader();
	input.blur();
	const overlay = appendOverlay(articleReaderHTML(slug));
	overlay.scrollTop = 0;
	buildArticleTOC(overlay);
	// scrollArticleTo also focuses the chapter heading when the fragment names one.
	const headingFound = heading ? scrollArticleTo(heading, 'auto') : false;
	trackReadingProgress(overlay);
	syncOverlayInert();
	// The post link that opened the reader is now inert: move focus into the reader instead of losing it.
	if (document.getElementById('blog-index') && !headingFound) {
		/** @type {HTMLElement} */ (overlay.querySelector('.reader-back')).focus({ preventScroll: true });
	}
	updatePageMetadata(articlePage(slug));
	if (window.location.pathname !== articlePath(slug, metaLanguage(slug))) {
		window.history.pushState(null, '', articlePath(slug, metaLanguage(slug)));
	}
}

/** Stops the scrollspy of the open reader overlay. */
function teardownReaderToc() {
	tocObserver?.disconnect();
	tocObserver = null;
	tocScrollFallback?.container.removeEventListener('scroll', tocScrollFallback.handler);
	tocScrollFallback = null;
}

/** Tears down the reader overlay and its TOC observers without touching history. */
function removeArticleReader() {
	if (!document.getElementById('article-reader')) return;
	teardownReaderToc();
	stopReadingProgress();
	document.getElementById('article-reader')?.remove();
	syncOverlayInert();
}

function closeArticleReader() {
	const slug = articleSlugFromLocation();
	removeArticleReader();
	const blogIndex = document.getElementById('blog-index');
	if (blogIndex) {
		// Opened from the blog index: go back to it and return focus to the post the reader came from.
		openBlogIndex();
		const origin = slug ? blogIndex.querySelector(`.blog-post-link[data-slug="${CSS.escape(slug)}"]`) : null;
		/** @type {HTMLElement} */ (origin ?? blogIndex.querySelector('#blog-title')).focus({ preventScroll: true });
		return;
	}
	if (/^(?:\/it)?\/articles\//.test(window.location.pathname)) {
		window.history.pushState(null, '', homePath);
	}
	updatePageMetadata();
	input?.focus({ preventScroll: true });
}

/** @param {string} slug @returns {string} */
function articleURL(slug) {
	const base = `${window.location.origin}${articlePath(slug, metaLanguage(slug))}`;
	// Sharing the open article keeps the chapter in the URL, when it names a real heading.
	const reader = document.getElementById('article-reader');
	const heading = reader?.dataset.slug === slug ? articleHeadingFromLocation() : undefined;
	return heading && reader?.querySelector(`.prose #${CSS.escape(heading)}`) ? `${base}#${heading}` : base;
}

/** @param {HTMLElement} button @param {string} [label] */
function flashActionLabel(button, label = t("copied ✓")) {
	const original = button.textContent;
	button.textContent = label;
	button.disabled = true;
	window.setTimeout(() => {
		button.textContent = original;
		button.disabled = false;
	}, 1500);
}

/** @param {string} slug @param {HTMLElement} button */
async function copyArticleLink(slug, button) {
	try {
		await navigator.clipboard.writeText(articleURL(slug));
		flashActionLabel(button);
	} catch {
		window.prompt(t("Copy this link:"), articleURL(slug));
	}
}

/** @param {string} slug @param {HTMLElement} button */
async function shareArticle(slug, button) {
	const article = articles.find((entry) => entry.slug === slug);
	const url = articleURL(slug);
	if (navigator.share) {
		try {
			await navigator.share({ title: article?.title ?? slug, url });
			return;
		} catch (error) {
			// The reader closed the share sheet: nothing to do.
			if (error instanceof DOMException && error.name === 'AbortError') return;
			// Share is exposed but refused (e.g. a permissions policy): this is the only link action, so copy instead.
			console.warn('Native share failed, copying the link instead.', error);
		}
	}
	await copyArticleLink(slug, button);
}

function utilsHTML() {
	return `<div class="output-title">/utils</div>
<p class="prose">${t("Useful free resources: books, courses, docs, and tools I keep coming back to.")}</p>
${utils.map((group) => `<div class="utils-group">
	<div class="utils-category">${group.category}</div>
	<div class="project-list">${group.items.map((item) => `<article class="project-item">
		<div><a class="terminal-link project-name" href="${item.url}" target="_blank" rel="noopener noreferrer">${item.name} ↗</a></div>
		<p>${item.description}</p>
	</article>`).join('')}</div>
</div>`).join('')}</div>`;
}

/** Slides of the diagram viewer, in page order. */
const GUIDE_DIAGRAMS = guideDiagrams(agentPlaybook);
/** Index of the slide on screen while the viewer is open. */
let diagramIndex = 0;
/** @type {HTMLElement | null} Element that opened the viewer, refocused on close. */
let diagramOrigin = null;

/** @returns {string} */
function diagramViewerHTML() {
	const multiple = GUIDE_DIAGRAMS.length > 1;
	return `<div class="diagram-viewer" id="diagram-viewer" role="dialog" aria-modal="true" aria-label="${t('Diagram viewer')}">
	<div class="article-reader-topbar">
		<button class="reader-back" type="button" data-action="close-diagram">${t('close')}</button>
		<span class="diagram-viewer-count" aria-live="polite"></span>
	</div>
	<div class="diagram-viewer-stage">
		${multiple ? `<button class="diagram-viewer-nav" type="button" data-action="diagram-prev" aria-label="${t('previous diagram')}">‹</button>` : ''}
		<figure class="diagram-viewer-figure"><img class="diagram-viewer-image" src="" alt=""><figcaption class="diagram-viewer-caption"></figcaption></figure>
		${multiple ? `<button class="diagram-viewer-nav" type="button" data-action="diagram-next" aria-label="${t('next diagram')}">›</button>` : ''}
	</div>
</div>`;
}

/**
 * Shows slide `index` (wrapped) in the open viewer, updating it in place so
 * the focused control keeps its focus while browsing.
 * @param {number} index
 */
function showDiagram(index) {
	const viewer = document.getElementById('diagram-viewer');
	if (!viewer || GUIDE_DIAGRAMS.length === 0) return;
	diagramIndex = wrapIndex(index, GUIDE_DIAGRAMS.length);
	const diagram = GUIDE_DIAGRAMS[diagramIndex];
	const image = /** @type {HTMLImageElement} */ (viewer.querySelector('.diagram-viewer-image'));
	image.src = diagram.src;
	image.alt = diagram.alt;
	/** @type {HTMLElement} */ (viewer.querySelector('.diagram-viewer-caption')).innerHTML = inlineMarkup(diagram.caption);
	/** @type {HTMLElement} */ (viewer.querySelector('.diagram-viewer-count')).textContent = `${diagramIndex + 1} / ${GUIDE_DIAGRAMS.length}`;
}

/** @param {number} index @param {HTMLElement} origin */
function openDiagramViewer(index, origin) {
	diagramOrigin = origin;
	const viewer = document.getElementById('diagram-viewer') ?? appendOverlay(diagramViewerHTML());
	showDiagram(index);
	syncOverlayInert();
	/** @type {HTMLElement} */ (viewer.querySelector('[data-action="close-diagram"]')).focus({ preventScroll: true });
}

function closeDiagramViewer() {
	document.getElementById('diagram-viewer')?.remove();
	syncOverlayInert();
	diagramOrigin?.focus({ preventScroll: true });
	diagramOrigin = null;
}

/**
 * Copies the code of the snippet that holds `button`. When the clipboard is
 * unavailable (insecure context, denied permission) the code is selected
 * instead, so the reader can copy it by hand.
 * @param {HTMLElement} button
 */
async function copySnippet(button) {
	const code = button.closest('.guide-snippet')?.querySelector('code');
	if (!code) return;
	try {
		await navigator.clipboard.writeText(code.textContent ?? '');
		flashActionLabel(button);
	} catch {
		const range = document.createRange();
		range.selectNodeContents(code);
		const selection = window.getSelection();
		selection?.removeAllRanges();
		selection?.addRange(range);
		flashActionLabel(button, t('selected: copy it'));
	}
}

/** Every fragment the guide page answers to, in page order. */
const GUIDE_TARGETS = Object.freeze([...FLOW_IDS, ...guideSections(agentPlaybook).map((section) => section.id), ROADMAP_ID, CHANGELOG_ID]);

/** Shell of the guide overlay: topbar, contents sidebar and the page body. */
function guideReaderHTML() {
	const options = { interactive: true, today: isoDay() };
	return `<div class="article-reader guide-reader has-toc" id="guide-reader" role="dialog" aria-modal="true" aria-labelledby="guide-title">
		<div class="article-reader-topbar">
			<button class="reader-back" type="button" data-action="close-guide">${t('back')}</button>
			<div class="reader-actions">
				${languageSelectorHTML(guidePage().alternates)}
				<button class="reader-action reader-toc-toggle" type="button" data-action="toggle-toc" aria-controls="guide-toc" aria-expanded="false">${t('chapters')}</button>
				<button class="reader-action" type="button" data-action="copy-guide-link" aria-label="${t('Copy the guide link')}">${t('copy link')}</button>
				<span class="reader-hint muted" aria-hidden="true">${t('ESC · CLOSE')}</span>
			</div>
		</div>
		<div class="article-reader-body">
			<nav class="reader-toc" id="guide-toc" aria-label="${t('Guide contents')}"><span class="reader-toc-title">${t('chapters')}</span>${guideContentsHTML(agentPlaybook, options)}</nav>
			<div class="article-reader-main guide-main">${guideArticleHTML(agentPlaybook, options)}</div>
		</div>
	</div>`;
}

/** @returns {boolean} */
function isGuideLocation() {
	return /^(?:\/it)?\/agent-playbook\/?$/.test(window.location.pathname);
}

/**
 * The URL fragment, when it names a part of the guide. The id of a section
 * merged into another resolves to the section that holds it now, and
 * openGuide then rewrites the URL to that id.
 * @returns {string | undefined}
 */
function guideTargetFromLocation() {
	const id = decodeURIComponent(window.location.hash.slice(1));
	if (GUIDE_TARGETS.includes(id)) return id;
	return resolveSectionId(agentPlaybook, id);
}

/** @param {string} id @param {ScrollBehavior} behavior */
function scrollGuideTo(id, behavior) {
	const overlay = document.getElementById('guide-reader');
	const target = overlay?.querySelector(`#${CSS.escape(id)}`);
	if (!overlay || !(target instanceof HTMLElement)) return;
	activateReaderLink(overlay, id);
	const details = target.closest('section')?.querySelector('.guide-details, .guide-history');
	if (details instanceof HTMLDetailsElement) details.open = true;
	focusReaderTarget(target);
	target.scrollIntoView({ behavior, block: 'start' });
	setReaderTocOpen(overlay, false);
}

/**
 * Opens the guide page, or keeps it open, and scrolls to `target`. The URL
 * becomes /agent-playbook/#target: pushed when coming from another view,
 * replaced when only the fragment changes, untouched on boot and
 * back/forward where it is already right.
 * @param {string} [target] a section id, ROADMAP_ID or CHANGELOG_ID
 */
function openGuide(target) {
	let overlay = document.getElementById('guide-reader');
	const opening = !overlay;
	if (!overlay) {
		input.blur();
		overlay = appendOverlay(guideReaderHTML());
		const targets = GUIDE_TARGETS
			.map((id) => overlay?.querySelector(`#${CSS.escape(id)}`))
			.filter((element) => element instanceof HTMLElement);
		observeReaderTargets(overlay, targets);
		/** @type {HTMLElement} */ (overlay.querySelector('#guide-title')).focus({ preventScroll: true });
	}
	syncOverlayInert();
	updatePageMetadata(guidePage());
	// Jump straight to a deep link on open; glide when moving inside the page.
	if (target) scrollGuideTo(target, opening ? 'auto' : 'smooth');
	const url = `${guidePath()}${target ? `#${target}` : ''}`;
	if (!isGuideLocation()) window.history.pushState(null, '', url);
	else if (target && window.location.hash !== `#${target}`) window.history.replaceState(null, '', url);
}

/** Removes the guide overlay and its scrollspy without touching history. */
function removeGuide() {
	const overlay = document.getElementById('guide-reader');
	if (!overlay) return;
	teardownReaderToc();
	overlay.remove();
	syncOverlayInert();
}

function closeGuide() {
	removeGuide();
	if (isGuideLocation()) window.history.pushState(null, '', homePath);
	updatePageMetadata();
	input?.focus({ preventScroll: true });
}

/** The `playbook` command: a summary in the log, then the guide page. */
function showGuide() {
	appendOutput(guideCardHTML(agentPlaybook));
	openGuide();
}

/**
 * Copies the guide URL, or the URL of one of its parts when `target` is set.
 * @param {HTMLElement} button
 * @param {string} [target]
 */
async function copyGuideLink(button, target) {
	const url = `${window.location.origin}${guidePath()}${target ? `#${target}` : ''}`;
	try {
		await navigator.clipboard.writeText(url);
		flashActionLabel(button);
	} catch {
		window.prompt(t("Copy this link:"), url);
	}
}

function contactHTML() {
	return `<div class="output-title">${t("Let's build something useful")}</div>
<div class="key-value">${contactLinks.map(({ label, href, text, external }) =>
		`<span class="label">${label}</span><a class="terminal-link" href="${href}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${text}${external ? ' ↗' : ''}</a>\n`
	).join('')}<span class="label">${t("location")}</span><span>${location}</span></div>${CONTACT_CHAT_ENABLED ? `
<p class="prose">${t("Or tell my assistant what you need, and it will pass it on:")} <button class="inline-command command" data-command="contact chat">contact chat</button></p>
<p class="prose">${t("Or send me a message directly, no AI involved:")} <button class="inline-command command" data-command="contact message">contact message</button></p>` : ''}`;
}

function gamesHTML() {
	return `<div class="output-title">/games</div>
<div class="game-list">${Object.entries(GAME_TITLES).map(([game, title]) =>
		`<button class="game-command" data-command="play ${game}"><span>${title}</span><span class="muted">play ${game}</span></button>`
	).join('')}</div>
<article class="project-item"><a class="terminal-link project-name" href="https://albz.it/crest/" target="_blank" rel="noopener noreferrer">Crest ↗</a><p>${t("A driving simulator I'm currently building. Still in active development, but already playable.")}</p></article>
<article class="project-item"><a class="terminal-link project-name" href="https://iron-doctrine-omega.vercel.app/" target="_blank" rel="noopener noreferrer">Iron Doctrine ↗</a><p>${t("A real-time strategy game with a deterministic ECS engine and lockstep online 1v1 multiplayer. Development has been discontinued due to a lack of playtesters.")}</p></article>
<div class="output-note">${t('Games open fullscreen. Press')} <span class="key">Esc</span> ${t('to return.')}</div>`;
}

/**
 * The portfolio "filesystem" shown by both `ls` and `tree`: a single list so
 * the two views cannot drift apart.
 * @typedef {{ name: string, command: string, kind: 'file' | 'directory' }} FilesystemEntry
 * @type {readonly FilesystemEntry[]}
 */
const FILESYSTEM_ENTRIES = Object.freeze([
	{ name: 'about.txt', command: 'about', kind: 'file' },
	{ name: 'skills/', command: 'skills', kind: 'directory' },
	{ name: 'experience.log', command: 'experience', kind: 'file' },
	{ name: 'projects/', command: 'projects', kind: 'directory' },
	{ name: 'articles/', command: 'articles', kind: 'directory' },
	{ name: 'agent-playbook.md', command: 'playbook', kind: 'file' },
	{ name: 'utils/', command: 'utils', kind: 'directory' },
	{ name: 'contact.vcf', command: 'contact', kind: 'file' },
	{ name: 'albertobarrago_cv.pdf', command: 'cv', kind: 'file' },
	{ name: 'games/', command: 'games', kind: 'directory' },
]);

/** @param {FilesystemEntry} entry @returns {string} */
const filesystemEntryHTML = ({ name, command, kind }) =>
	`<button class="inline-command ${kind}" data-command="${command}">${name}</button>`;

function treeHTML() {
	const last = FILESYSTEM_ENTRIES.length - 1;
	return `<div class="tree"><span class="blue">~</span>
${FILESYSTEM_ENTRIES.map((entry, index) => `${index === last ? '└──' : '├──'} ${filesystemEntryHTML(entry)}`).join('\n')}</div>`;
}

/**
 * ALBZ monogram in block art. Uses only full/empty cells so it renders
 * identically in any monospace font: the previous box-drawing version broke
 * because `╭─╮│` and letters have different advance widths in the site font.
 */
const NEOFETCH_MARK = [
	' █████  ██     ',
	'██   ██ ██     ',
	'███████ ██     ',
	'██   ██ ██     ',
	'██   ██ ███████',
	'               ',
	'██████  ███████',
	'██   ██     ██ ',
	'██████     ██  ',
	'██   ██   ██   ',
	'██████  ███████',
].join('\n');

/**
 * Formats a duration the way neofetch does: largest two units, plural-aware.
 * @param {number} milliseconds
 * @returns {string}
 */
function formatUptime(milliseconds) {
	const totalSeconds = Math.floor(milliseconds / 1000);
	const units = [
		['day', Math.floor(totalSeconds / 86400)],
		['hour', Math.floor(totalSeconds / 3600) % 24],
		['min', Math.floor(totalSeconds / 60) % 60],
		['sec', totalSeconds % 60],
	].filter(([, value]) => value > 0);
	const shown = (units.length ? units : [['sec', 0]]).slice(0, 2);
	return shown.map(([unit, value]) => `${value} ${unit}${value === 1 ? '' : 's'}`).join(', ');
}

/**
 * Best-effort browser name and major version from the user agent, used as the
 * "Terminal" field. Unknown agents degrade to the generic label rather than
 * guessing.
 * @returns {string}
 */
function detectTerminal() {
	const agent = navigator.userAgent;
	const patterns = [
		[/Firefox\/(\d+)/, 'Firefox'],
		[/Edg\/(\d+)/, 'Edge'],
		[/OPR\/(\d+)/, 'Opera'],
		[/Chrome\/(\d+)/, 'Chrome'],
		[/Version\/(\d+).*Safari/, 'Safari'],
	];
	for (const [pattern, label] of patterns) {
		const match = agent.match(pattern);
		if (match) return `${label} ${match[1]}`;
	}
	return 'Web browser';
}

/**
 * Renders the system profile. Every field is live state of this shell, not a
 * copy of the bio: `about` and `skills` already cover role, location and stack.
 * @returns {string}
 */
function neofetchHTML() {
	// Ultima Online handle: character, shard. Not an address, on purpose.
	const host = 'Zoser@Sosaria';
	/** @type {[string, string][]} */
	const fields = [
		['OS', `albz-sh ${version}`],
		['Host', 'GitHub Pages'],
		['Kernel', 'Vanilla JS (ES2022)'],
		['Uptime', formatUptime(Date.now() - BOOT_TIME)],
		['Packages', '0 (runtime)'],
		['Shell', 'albz-sh'],
		['Guild', 'AdE'],
		['Alignment', 'Player Killer'],
		['Resolution', `${window.screen.width}x${window.screen.height}`],
		['Terminal', detectTerminal()],
		['Commands', String(COMMAND_NAMES.length)],
		[t("Articles"), String(articles.length)],
		['Games', String(Object.keys(GAME_INIT).length)],
		['Build', __BUILD_DATE__],
	];

	return `<div class="neofetch"><div class="neofetch-mark" aria-hidden="true">${NEOFETCH_MARK}</div><div><span class="accent">${host}</span>
<span class="muted">${'─'.repeat(host.length)}</span>
${fields.map(([label, value]) =>
		`<span><span class="label">${label}:</span> ${escapeHTML(value)}</span>`
	).join('\n')}
<span class="palette"><i></i><i></i><i></i><i></i><i></i><i></i></span></div></div>`;
}

function lsHTML() {
	return `<div class="ls-output">${FILESYSTEM_ENTRIES.map(filesystemEntryHTML).join('')}</div>`;
}

/** @param {readonly string[]} art @param {number} intensity @returns {string} */
function glitchArt(art, intensity) {
	return art.map((line) => line.split('').map((character) =>
		character === ' ' || Math.random() >= intensity
			? character
			: GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)]
	).join('')).join('\n');
}

/**
 * Boot-time glitch reveal for the ALBZ banner. Purely additive: it settles on
 * the exact same static art, so the final look is unchanged.
 */
function animateBannerGlitch() {
	const banner = output.querySelector('.ascii-banner');
	if (!banner) return;
	const finalText = ALBZ_ART.join('\n');
	const totalFrames = 9;
	let frame = 0;
	const intervalId = window.setInterval(() => {
		frame += 1;
		if (frame >= totalFrames) {
			window.clearInterval(intervalId);
			banner.textContent = finalText;
			return;
		}
		banner.textContent = glitchArt(ALBZ_ART, Math.max(0, 0.55 - frame * 0.06));
	}, 70);
}

/** @returns {boolean} whether a full-screen overlay (game, reader, blog index, diagrams) covers the terminal */
function isTerminalCovered() {
	return app.querySelector(':scope > [data-overlay]') !== null;
}

/** @param {string} html replaces every greeting in the log: `xmas` can print more than one */
function replaceGreetings(html) {
	for (const greeting of output.querySelectorAll('.holiday-greeting')) greeting.outerHTML = html;
}

/** @param {Date} now updates only the ticking rows, which are hidden from screen readers */
function updateCountdowns(now) {
	const rows = countdownRowsHTML(now);
	for (const countdown of output.querySelectorAll('[data-holiday-countdown]')) countdown.innerHTML = rows;
}

/** Time the rocket takes to reach the top of the page. */
const FLIGHT_MS = 1800;

/**
 * Flies the rocket from its place in the greeting to the top of the page. It
 * moves to the body for the trip, because the scrolling log would clip it.
 * @param {HTMLElement} rocket
 * @returns {Promise<{ x: number, y: number }>} the point it explodes at
 */
async function flyRocket(rocket) {
	const { left, top, width, height } = rocket.getBoundingClientRect();
	// On small screens the greeting can be scrolled away: take off from the nearest edge then.
	const start = Math.min(Math.max(top, 0), window.innerHeight);
	rocket.style.fontSize = getComputedStyle(rocket).fontSize;
	rocket.style.left = `${left}px`;
	rocket.style.top = `${start}px`;
	rocket.setAttribute('aria-hidden', 'true');
	document.body.append(rocket);
	await rocket.animate([
		{ transform: 'none', easing: 'ease-out' },
		{ transform: 'translateY(0.3em)', offset: 0.15, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
		{ transform: `translateY(${-start}px)` },
	], { duration: FLIGHT_MS, fill: 'forwards' }).finished;
	rocket.remove();
	return { x: left + width / 2, y: height / 2 };
}

/** The rocket leaves, explodes at the top of the page and throws confetti over all of it. */
async function celebrateNewYear() {
	replaceGreetings(holidayHTML(new Date(), true));
	// `xmas` can print more greetings: one rocket is enough.
	const [rocket, ...spares] = /** @type {NodeListOf<HTMLElement>} */ (output.querySelectorAll('.launch-rocket'));
	for (const spare of spares) spare.remove();
	if (prefersReducedMotion() || isTerminalCovered()) {
		rocket?.remove();
		return;
	}
	for (const sky of /** @type {NodeListOf<HTMLElement>} */ (output.querySelectorAll('.launch-sky'))) {
		sky.style.setProperty('--burst-delay', `${FLIGHT_MS}ms`);
	}
	// No rocket after `clear`: the confetti still comes.
	const explosion = rocket ? await flyRocket(rocket) : { x: window.innerWidth / 2, y: 0 };
	if (!isTerminalCovered()) launchConfetti(explosion);
}

/** For whoever arrives in the first hour of the year: 3, 2, 1 and the launch they missed. */
function replayNewYearLaunch() {
	const midnight = new Date(new Date().getFullYear(), 0, 1).getTime();
	/** @param {number} secondsLeft @returns {Date} */
	const beforeMidnight = (secondsLeft) => new Date(midnight - secondsLeft * 1000);
	/** @param {number} secondsLeft */
	const count = (secondsLeft) => {
		if (secondsLeft === 0) {
			void celebrateNewYear();
			return;
		}
		updateCountdowns(beforeMidnight(secondsLeft));
		window.setTimeout(count, 1000, secondsLeft - 1);
	};
	// The greeting as it was three seconds before midnight. Replaced once: the log is a live region.
	replaceGreetings(holidayHTML(beforeMidnight(3)));
	count(3);
	// On small screens the greeting starts below the fold. Scrolled once, after the boot scroll, so the visitor stays in control.
	requestAnimationFrame(() => { output.querySelector('.holiday-greeting')?.scrollIntoView({ block: 'end' }); });
}

/** One clock for every countdown in the log: `xmas` can print more than one. */
function startHolidayCountdown() {
	let previous = new Date(BOOT_TIME);
	if (previous.getMonth() === 11 && previous.getDate() <= 25) {
		document.body.insertAdjacentHTML('beforeend', snowfallHTML());
	}

	function tick() {
		const now = new Date();
		if (previous.toDateString() !== now.toDateString()) {
			const liftoff = previous.getMonth() === 11 && now.getMonth() === 0 && now.getDate() === 1;
			if (liftoff) void celebrateNewYear();
			else replaceGreetings(holidayHTML(now));
			if (now.getMonth() !== 11 || now.getDate() > 25) document.querySelector('.snowfall')?.remove();
		} else if (now.getMonth() === 11) {
			updateCountdowns(now);
		}
		previous = now;
		if (!isHolidaySeason(now)) return;
		const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
		const delay = now.getMonth() === 11 ? 1000 - now.getMilliseconds() : nextMidnight.getTime() - now.getTime();
		window.setTimeout(tick, delay);
	}

	tick();
}

function launchCatEasterEgg() {
	const block = document.createElement('div');
	block.className = 'output-block ascii-banner accent';
	output.appendChild(block);

	const totalFrames = 6;
	let frame = 0;
	const intervalId = window.setInterval(() => {
		frame += 1;
		block.textContent = frame >= totalFrames ? SECRET_ART.join('\n') : glitchArt(SECRET_ART, Math.max(0, 0.6 - frame * 0.12));
		requestAnimationFrame(() => { output.scrollTop = output.scrollHeight; });
		if (frame >= totalFrames) {
			window.clearInterval(intervalId);
			appendOutput('<span class="green">Purring in binary.</span>');
		}
	}, 90);
}

/** @param {string} value */
function commandEcho(value) {
	const block = document.createElement('div');
	block.className = 'output-block command-echo';
	const prompt = document.createElement('span');
	prompt.className = 'prompt';
	prompt.innerHTML = `<span class="prompt-user">${PROMPT}</span><span class="prompt-symbol">$</span>`;
	const command = document.createElement('span');
	command.textContent = value;
	block.append(prompt, command);
	output.appendChild(block);
}

/** @param {string} html @param {string} [className] */
function appendOutput(html, className = '') {
	const blockClassName = `output-block ${className}`.trim();
	for (const existing of Array.from(output.children)) {
		if (existing.className === blockClassName && existing.innerHTML === html) existing.remove();
	}
	const block = document.createElement('div');
	block.className = blockClassName;
	block.innerHTML = html;
	output.appendChild(block);
	requestAnimationFrame(() => { block.scrollIntoView({ block: 'start' }); });
}

/** @param {string} rawCommand */
function executeCommand(rawCommand) {
	const value = rawCommand.trim();
	if (!value) return;

	commandEcho(value);
	if (commandHistory.at(-1) !== value) commandHistory.push(value);
	historyIndex = commandHistory.length;
	const [rawName, ...args] = value.split(/\s+/);
	const command = rawName.toLowerCase();
	const argument = args.join(' ').toLowerCase();

	if (command === 'clear') {
		output.replaceChildren();
		appendOutput(bannerHTML(), 'welcome-block');
		return;
	}

	if (['about', 'whoami', 'cat'].includes(command)) {
		if (command !== 'cat' || !argument || argument === 'about.txt') appendOutput(aboutHTML());
		else if (argument === 'contact.vcf') appendOutput(contactHTML());
		else if (argument === 'agent-playbook.md') showGuide();
		else if (argument.endsWith('.md') && getArticleHTML(argument.slice(0, -3))) {
			openArticleReader(argument.slice(0, -3));
		}
		else appendOutput(`<span class="red">cat: ${escapeHTML(argument)}: ${t('No such file')}</span>`);
		return;
	}

	if (command === 'articles') {
		openBlogIndex();
		return;
	}

	// `howwebuild` is the guide's former name: kept as a hidden alias (not in
	// COMMAND_NAMES, so no Tab completion) for people who learned it.
	if (command === 'playbook' || command === 'howwebuild') {
		showGuide();
		return;
	}

	if (command === 'contact' && (argument === 'chat' || argument === 'message')) {
		void contactChat.start(argument);
		return;
	}

	const renderers = /** @type {Record<string, () => string>} */ ({
		help: helpHTML, skills: skillsHTML, experience: experienceHTML,
		projects: projectsHTML, utils: utilsHTML, contact: contactHTML, games: gamesHTML,
		ls: lsHTML, tree: treeHTML, neofetch: neofetchHTML,
		// `love` is a hidden alias of `xmas`: same greeting, no Tab completion.
		...(HOLIDAY_SEASON ? { xmas: holidayHTML, love: holidayHTML } : {}),
	});
	if (renderers[command]) {
		appendOutput(renderers[command]());
		return;
	}

	if (command === 'privacy') {
		appendOutput(`<span class="green">${t('Opening the privacy policy…')}</span>`);
		window.location.assign(privacyPath());
		return;
	}
	if (command === 'cv') {
		downloadCv();
		appendOutput(`<span class="green">${t('Downloading albertobarrago_cv.pdf…')}</span>`);
		return;
	}
	if (command === 'history') {
		appendOutput(commandHistory.map((entry, index) => `<div><span class="muted">${String(index + 1).padStart(3, ' ')}</span>  ${escapeHTML(entry)}</div>`).join(''));
		return;
	}
	if (command === 'date') {
		appendOutput(new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeStyle: 'long' }).format(new Date()));
		return;
	}
	if (command === 'music') {
		appendOutput(`<div class="output-title">${t("A track I've picked")}</div>
<iframe class="spotify-player" title="${t('Spotify music player')}" src="https://open.spotify.com/embed/track/52UthFOfrbtnjBMK6jyLqk?theme=0" width="100%" height="152" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
<a class="terminal-link" href="https://open.spotify.com/track/52UthFOfrbtnjBMK6jyLqk" target="_blank" rel="noopener noreferrer">${t('Open in Spotify')} ↗</a>
${dailyMusicHTML()}`);
		return;
	}
	if (command === 'rss') {
		appendOutput(`<div class="output-title">RSS feed</div>
<p class="prose">${t("Subscribe to my articles feed in any RSS reader:")}</p>
<div class="key-value"><span class="label">url</span><a class="terminal-link" href="/feed.xml" target="_blank" rel="noopener">https://albz.it/feed.xml</a></div>
<p class="prose">${t("No RSS reader on your Mac yet? I built one too:")} <a class="terminal-link" href="https://github.com/AlbertoBarrago/RSSReader/releases/latest" target="_blank" rel="noopener noreferrer">${t("download RSS Reader")}</a> 😉</p>`);
		return;
	}
	if (command === 'play') {
		if (isGameName(argument)) {
			appendOutput(`<span class="green">${t('Launching')} ${GAME_TITLES[argument]}…</span>`);
			launchGame(argument);
		} else {
			appendOutput(`<span class="red">${t('Unknown game')}${argument ? `: ${escapeHTML(argument)}` : ''}.</span> ${t('Try')} <button class="inline-command command" data-command="games">games</button>.`);
		}
		return;
	}
	if (command === 'wand') {
		appendOutput(wandHTML(argument));
		return;
	}
	if (command === '1337') {
		launchCatEasterEgg();
		return;
	}
	if (command === 'sudo' && argument === 'hire alberto') {
		appendOutput(`<span class="green">${t('Permission granted. Opening contact details…')}</span>`);
		appendOutput(contactHTML());
		return;
	}
	appendOutput(`<span class="red">${t('command not found:')} ${escapeHTML(command)}</span><br>${t('Type')} <button class="inline-command command" data-command="help">help</button> ${t('to see available commands.')}`);
}

/**
 * Handles `wand`, `wand on` and `wand off`, saving the choice for next visits.
 * @param {string} argument
 * @returns {string}
 */
function wandHTML(argument) {
	if (argument === 'on' || argument === 'off') {
		writeWandPreference(window.localStorage, argument === 'on');
		magicWand.setEnabled(argument === 'on');
		if (argument === 'off') return `<span class="muted">${t('Magic wand off.')} (wand on)</span>`;
	} else if (argument) {
		return `<span class="red">${t('Usage:')} wand on | wand off</span>`;
	}
	if (!magicWand.supported) {
		return `<span class="muted">${t('The magic wand needs a mouse and motion enabled, so it stays asleep on this device.')}</span>`;
	}
	return magicWand.enabled
		? `<span class="green">✦ ${t('Magic wand on. Wave your mouse around.')}</span> <span class="muted">(wand off)</span>`
		: `<span class="muted">${t('Magic wand off.')} (wand on)</span>`;
}

/** @param {string} value @returns {value is GameName} */
function isGameName(value) {
	return Object.hasOwn(GAME_INIT, value);
}

/** @param {GameName} type */
function gameOverlayHTML(type) {
	const controls = GAME_CONTROLS[type].map((control) =>
		`<button class="game-control-button" type="button" data-control-key="${control.key}">${control.label}</button>`
	).join('');
	return `<div class="game-fullscreen" id="game-overlay">
		<div class="game-scanlines" aria-hidden="true"></div>
		<div class="game-topbar"><span class="game-title">${GAME_TITLES[type]}</span><button class="game-exit" type="button" data-action="exit-game">${t("ESC · CLOSE")}</button></div>
		<canvas class="game-canvas" aria-label="${GAME_TITLES[type]} game"></canvas>
		<div class="game-touch-controls">${controls}</div>
	</div>`;
}

/** @param {GameName} type */
function launchGame(type) {
	exitGame();
	input.blur();
	const overlay = appendOverlay(gameOverlayHTML(type));
	const canvas = /** @type {HTMLCanvasElement} */ (overlay.querySelector('.game-canvas'));
	requestAnimationFrame(() => {
		if (overlay.isConnected) gameCleanup = GAME_INIT[type](canvas, exitGame);
	});
}

function exitGame() {
	gameCleanup?.();
	gameCleanup = null;
	releaseAllGameControls();
	document.getElementById('game-overlay')?.remove();
	updatePageMetadata();
	input?.focus({ preventScroll: true });
}

/** @param {string} key @param {'keydown' | 'keyup'} type */
function dispatchGameKey(key, type) {
	window.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
}

/** @param {PointerEvent} event */
function pressGameControl(event) {
	const target = /** @type {HTMLElement} */ (event.target);
	const button = /** @type {HTMLElement | null} */ (target.closest('[data-control-key]'));
	const key = button?.dataset.controlKey;
	if (!button || !key) return;
	event.preventDefault();
	button.setPointerCapture?.(event.pointerId);
	const active = /** @type {{ key: string, button: HTMLElement, delayId?: number, intervalId?: number }} */ ({ key, button });
	activeControlPointers.set(event.pointerId, active);
	button.classList.add('is-pressed');
	dispatchGameKey(key, 'keydown');
	if (REPEATING_CONTROL_KEYS.has(key)) {
		active.delayId = window.setTimeout(() => {
			active.intervalId = window.setInterval(() => dispatchGameKey(key, 'keydown'), 85);
		}, 220);
	}
}

/** @param {PointerEvent} event */
function releaseGameControl(event) {
	if (!activeControlPointers.has(event.pointerId)) return;
	event.preventDefault();
	releaseControlPointer(event.pointerId);
}

/** @param {number} pointerId */
function releaseControlPointer(pointerId) {
	const active = activeControlPointers.get(pointerId);
	if (!active) return;
	if (active.delayId) window.clearTimeout(active.delayId);
	if (active.intervalId) window.clearInterval(active.intervalId);
	active.button.classList.remove('is-pressed');
	activeControlPointers.delete(pointerId);
	dispatchGameKey(active.key, 'keyup');
}

function releaseAllGameControls() {
	for (const pointerId of activeControlPointers.keys()) releaseControlPointer(pointerId);
}

document.documentElement.lang = language;
app.innerHTML = terminalHTML();
const output = /** @type {HTMLElement} */ (document.getElementById('terminal-output'));
const form = /** @type {HTMLFormElement} */ (document.getElementById('terminal-form'));
const input = /** @type {HTMLInputElement} */ (document.getElementById('terminal-input'));
const inputPrompt = /** @type {HTMLElement} */ (form.querySelector('.prompt'));
const inputLabel = /** @type {HTMLLabelElement} */ (form.querySelector('label[for="terminal-input"]'));
const inputHint = /** @type {HTMLElement} */ (document.getElementById('terminal-hint'));
// One block, so the boot scroll keeps the banner in view above the greeting.
appendOutput(HOLIDAY_SEASON ? bannerHTML() + holidayHTML() : bannerHTML(), 'welcome-block');
if (HOLIDAY_SEASON) startHolidayCountdown();
startNowPlaying(import.meta.env.VITE_SPOTIFY_ENDPOINT);

/**
 * Appends a chat block. Unlike `appendOutput`, it never drops an identical
 * earlier block (two equal replies are both part of the conversation) and it
 * returns the block, so the chat can remove its typing dots or disable a card.
 * @param {string} html @param {string} [className]
 * @returns {HTMLElement}
 */
function appendChatBlock(html, className = '') {
	const block = document.createElement('div');
	block.className = `output-block ${className}`.trim();
	block.innerHTML = html;
	output.appendChild(block);
	requestAnimationFrame(() => { block.scrollIntoView({ block: 'end' }); });
	return block;
}

const contactChat = createContactChat({
	endpoint: import.meta.env.VITE_CONTACT_ENDPOINT,
	siteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
	language,
	view: {
		append: appendChatBlock,
		setChatMode(active) {
			form.classList.toggle('is-chat', active);
			inputPrompt.innerHTML = active
				? `<span class="prompt-user">${t('you')}</span><span class="prompt-symbol">›</span>`
				: `<span class="prompt-user">${PROMPT}</span><span class="prompt-symbol">$</span>`;
			inputLabel.textContent = active ? t('Your message') : t('Terminal command');
			inputHint.textContent = active
				? t('Press Enter to send. Type exit or press Esc to leave.')
				: t('Type help to list available commands. Use up and down arrows for command history.');
			input.focus({ preventScroll: true });
		},
		fallbackEmail: email,
	},
});
animateBannerGlitch();
printConsoleBanner();
// Paused while an overlay covers the terminal: sparks drawn under it would cost CPU without being seen.
const magicWand = createMagicWand({
	enabled: readWandPreference(window.localStorage),
	shouldPause: isTerminalCovered,
});

/** @returns {string | undefined} */
function articleSlugFromLocation() {
	return window.location.pathname.match(/^(?:\/it)?\/articles\/([^/]+)\/?$/)?.[1]
		?? window.location.hash.match(/^#article\/(.+)$/)?.[1];
}

const bootSlug = articleSlugFromLocation();
if (bootSlug && getArticleHTML(bootSlug)) openArticleReader(bootSlug, articleHeadingFromLocation());
else if (isBlogIndexLocation()) openBlogIndex();
else if (isGuideLocation()) openGuide(guideTargetFromLocation());
// The dev server answers /it/ with the English root index.html, so the home boot sets its own metadata too.
else updatePageMetadata();

// Boot time, like the countdown clock: when midnight falls during the load only one of the two launches.
if (isLaunchHour(new Date(BOOT_TIME)) && !prefersReducedMotion() && !isTerminalCovered()) replayNewYearLaunch();

window.addEventListener('popstate', () => {
	if (isGuideLocation()) {
		removeArticleReader();
		document.getElementById('blog-index')?.remove();
		openGuide(guideTargetFromLocation());
		return;
	}
	removeGuide();
	const slug = articleSlugFromLocation();
	if (slug && getArticleHTML(slug)) openArticleReader(slug, articleHeadingFromLocation());
	else if (isBlogIndexLocation()) {
		removeArticleReader();
		openBlogIndex();
	} else {
		removeArticleReader();
		document.getElementById('blog-index')?.remove();
		syncOverlayInert();
		updatePageMetadata();
	}
});

form.addEventListener('submit', (event) => {
	event.preventDefault();
	if (contactChat.engaged) {
		// A line typed while the chat starts or a reply is pending stays in the input instead of vanishing.
		if (contactChat.handleInput(input.value)) input.value = '';
		return;
	}
	const value = input.value;
	input.value = '';
	executeCommand(value);
});

input.addEventListener('input', () => {
	lastTabPrefix = null;
});

app.addEventListener('input', (event) => {
	if (!(event.target instanceof HTMLInputElement) || event.target.id !== 'blog-search') return;
	blogFilters.query = event.target.value;
	saveBlogFilters();
	renderBlogResults();
});

input.addEventListener('keydown', (event) => {
	// In chat mode the input is a plain text field: no shell history, no completion, Tab moves focus.
	if (contactChat.active) return;
	if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
		event.preventDefault();
		const direction = event.key === 'ArrowUp' ? -1 : 1;
		historyIndex = Math.max(0, Math.min(commandHistory.length, historyIndex + direction));
		input.value = commandHistory[historyIndex] ?? '';
		requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));
		return;
	}
	if (event.key === 'Tab') {
		event.preventDefault();
		const prefix = input.value.trim().toLowerCase();
		if (!prefix) {
			appendOutput(`<span class="muted">${t('Type help to see the list of available commands.')}</span>`);
			lastTabPrefix = null;
			return;
		}
		const matches = COMMAND_NAMES.filter((command) => command.startsWith(prefix));
		if (matches.length === 0) {
			lastTabPrefix = null;
			return;
		}
		if (matches.length === 1) {
			input.value = matches[0];
			lastTabPrefix = null;
			return;
		}
		const commonPrefix = matches.reduce((common, match) => {
			let end = 0;
			while (end < common.length && end < match.length && common[end] === match[end]) end += 1;
			return common.slice(0, end);
		});
		if (commonPrefix.length > prefix.length) {
			input.value = commonPrefix;
			lastTabPrefix = null;
			return;
		}
		if (lastTabPrefix === prefix) {
			appendOutput(matches.map((match) => `<span class="command">${match}</span>`).join('  '));
			lastTabPrefix = null;
		} else {
			lastTabPrefix = prefix;
		}
	}
});

/**
 * Click handlers for `[data-action]` elements, keyed by action name. A handler
 * gets the element carrying the action and the click event; returning `false`
 * means it did not handle the click (a missing `data-*` value, a modified
 * click on a link), which then falls through to `[data-command]` and the
 * terminal focus logic like any other click. Actions are never nested, so the
 * nearest `[data-action]` ancestor is the one that applies.
 * @type {Readonly<Record<string, (element: HTMLElement, event: MouseEvent) => boolean | void>>}
 */
const CLICK_ACTIONS = Object.freeze({
	'read-article': (element) => {
		if (!element.dataset.slug) return false;
		openArticleReader(element.dataset.slug);
	},
	'close-reader': () => closeArticleReader(),
	'close-blog': () => closeBlogIndex(),
	'filter-tag': (element) => toggleBlogTag(element.dataset.tag ?? ''),
	'toggle-sort': () => toggleBlogOrder(),
	'reset-blog-filters': () => resetBlogFilters(),
	'share-article': (element) => {
		if (!element.dataset.slug) return false;
		shareArticle(element.dataset.slug, element);
	},
	'copy-article-link': (element) => {
		if (!element.dataset.slug) return false;
		copyArticleLink(element.dataset.slug, element);
	},
	'open-diagram': (element, event) => {
		// Modified or middle clicks keep the link's default: the SVG in a new tab.
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
		event.preventDefault();
		openDiagramViewer(Number(element.dataset.diagram), element);
	},
	'diagram-prev': () => showDiagram(diagramIndex - 1),
	'diagram-next': () => showDiagram(diagramIndex + 1),
	'close-diagram': () => closeDiagramViewer(),
	'copy-snippet': (element) => { copySnippet(element); },
	'goto-guide': (element) => {
		if (!element.dataset.target) return false;
		openGuide(element.dataset.target);
	},
	'open-guide': (element) => openGuide(element.dataset.target),
	'copy-guide-link': (element) => { copyGuideLink(element, element.dataset.target); },
	'close-guide': () => closeGuide(),
	'toggle-toc': (element) => {
		const overlay = /** @type {HTMLElement | null} */ (element.closest('.article-reader'));
		const open = !overlay?.querySelector('.reader-toc')?.classList.contains('is-open');
		setReaderTocOpen(overlay, open, { focus: true });
	},
	'goto-heading': (element) => {
		const id = element.dataset.target;
		if (!id) return false;
		const slug = document.getElementById('article-reader')?.dataset.slug;
		// Replaced, not pushed, like the guide: chapters are shareable without filling the back stack.
		if (scrollArticleTo(id, 'smooth') && slug) {
			window.history.replaceState(null, '', `${articlePath(slug, metaLanguage(slug))}#${id}`);
		}
	},
	'exit-game': () => exitGame(),
	'contact-send': () => { void contactChat.send(); },
	'contact-edit': () => {
		contactChat.edit();
		input.focus({ preventScroll: true });
	},
});

app.addEventListener('click', (event) => {
	const target = /** @type {HTMLElement} */ (event.target);
	const openToc = document.querySelector('.reader-toc.is-open');
	if (openToc && !target.closest('.reader-toc') && !target.closest('[data-action="toggle-toc"]')) {
		// Return focus to the toggle only when it was inside the drawer, which is about to be hidden.
		setReaderTocOpen(openToc.closest('.article-reader'), false, { focus: openToc.contains(document.activeElement) });
	}
	const actionTarget = /** @type {HTMLElement | null} */ (target.closest('[data-action]'));
	const action = actionTarget ? CLICK_ACTIONS[actionTarget.dataset.action ?? ''] : undefined;
	if (actionTarget && action && action(actionTarget, event) !== false) return;
	// A click on the empty stage around the diagram closes the viewer, like its close button.
	if (target.classList.contains('diagram-viewer-stage')) {
		closeDiagramViewer();
		return;
	}
	const commandTarget = /** @type {HTMLElement | null} */ (target.closest('[data-command]'));
	if (commandTarget?.dataset.command) {
		// A shell command clicked during the chat leaves it first: commands never run under the chat prompt.
		// An old "contact chat" or "contact message" button keeps the open session instead of restarting it.
		if ((commandTarget.dataset.command === 'contact chat' || commandTarget.dataset.command === 'contact message') && contactChat.engaged) {
			input.focus({ preventScroll: true });
			return;
		}
		if (contactChat.engaged) contactChat.stop();
		executeCommand(commandTarget.dataset.command);
	}
	if (!target.closest('a') && !document.getElementById('game-overlay') && !document.getElementById('article-reader') && !document.getElementById('blog-index') && !document.getElementById('guide-reader')) {
		input.focus({ preventScroll: true });
	}
});

app.addEventListener('pointerdown', pressGameControl);
app.addEventListener('pointerup', releaseGameControl);
app.addEventListener('pointercancel', releaseGameControl);
app.addEventListener('lostpointercapture', releaseGameControl);
window.addEventListener('blur', releaseAllGameControls);
document.addEventListener('keydown', (event) => {
	// The viewer sits above everything else, so it owns these keys while open.
	if (document.getElementById('diagram-viewer')) {
		if (event.key === 'Escape') closeDiagramViewer();
		else if (event.key === 'ArrowLeft') showDiagram(diagramIndex - 1);
		else if (event.key === 'ArrowRight') showDiagram(diagramIndex + 1);
		else return;
		event.preventDefault();
		return;
	}
	if (event.key === 'Escape' && contactChat.engaged && !document.querySelector('#game-overlay, #article-reader, #guide-reader, #blog-index')) {
		contactChat.stop();
		return;
	}
	if (event.key === 'Escape' && document.getElementById('game-overlay')) exitGame();
	if (event.key === 'Escape' && document.getElementById('article-reader')) closeArticleReader();
	else if (event.key === 'Escape' && document.getElementById('guide-reader')) closeGuide();
	else if (event.key === 'Escape' && document.getElementById('blog-index')) {
		// First ESC in a non-empty search clears it (like the native search field), the next one closes.
		if (event.target instanceof HTMLInputElement && event.target.id === 'blog-search' && event.target.value) {
			event.preventDefault();
			event.target.value = '';
			blogFilters.query = '';
			saveBlogFilters();
			renderBlogResults();
			return;
		}
		closeBlogIndex();
	}
});
