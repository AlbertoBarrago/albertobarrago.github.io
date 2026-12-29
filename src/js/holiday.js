/** @file Seasonal terminal greeting and local New Year countdown. */

import { t } from './i18n.js';

/**
 * True from 1 December to 6 January (Epiphany) included, in the visitor's local time.
 * @param {Date} date
 * @returns {boolean}
 */
export function isHolidaySeason(date) {
	const month = date.getMonth();
	const day = date.getDate();
	return month === 11 || (month === 0 && day <= 6);
}

const DAY_SECONDS = 86400;
/** The last seconds before New Year, shown as big ASCII digits. */
const FINAL_SECONDS = 10;

/**
 * True in the first hour of the year, in the visitor's local time: whoever
 * opens the site then gets the launch replayed.
 * @param {Date} date
 * @returns {boolean}
 */
export function isLaunchHour(date) {
	return date.getMonth() === 0 && date.getDate() === 1 && date.getHours() === 0;
}

/**
 * Only New Year's Day is scheduled. Keep the completed job on 1 January.
 * @param {Date} now
 */
export function holidayJobs(now) {
	const december = now.getMonth() === 11;
	if (!december && !(now.getMonth() === 0 && now.getDate() === 1)) return [];

	const year = now.getFullYear() + Number(december);
	const midnight = new Date(year, 0, 1).getTime();
	const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
	return [{
		year,
		secondsLeft: Math.max(0, Math.ceil((midnight - now.getTime()) / 1000)),
		daysLeft: (Date.UTC(year, 0, 1) - today) / (DAY_SECONDS * 1000),
	}];
}

/** @param {number} seconds @returns {string} launch-clock notation, e.g. `T-2d 13:37:42` */
export function formatCountdown(seconds) {
	const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
		.map((value) => String(value).padStart(2, '0')).join(':');
	return `T-${Math.floor(seconds / DAY_SECONDS)}d ${clock}`;
}

const DIGITS = [
	['###', '# #', '# #', '# #', '###'],
	[' # ', '## ', ' # ', ' # ', '###'],
	['###', '  #', '###', '#  ', '###'],
	['###', '  #', '###', '  #', '###'],
	['# #', '# #', '###', '  #', '  #'],
	['###', '#  ', '###', '  #', '###'],
	['###', '#  ', '###', '# #', '###'],
	['###', '  #', '  #', '  #', '  #'],
	['###', '# #', '###', '# #', '###'],
	['###', '# #', '###', '  #', '###'],
];

/** @param {number} seconds */
function launchDigits(seconds) {
	const glyphs = Array.from(String(seconds), (digit) => DIGITS[Number(digit)]);
	return glyphs[0].map((_, row) => glyphs.map((glyph) => glyph[row]).join(' ')).join('\n');
}

/** @param {Date} now */
export function countdownRowsHTML(now) {
	const [job] = holidayJobs(now);
	if (!job?.secondsLeft) return '';
	const { year, secondsLeft } = job;
	const start = new Date(year - 1, 0, 1).getTime();
	const end = new Date(year, 0, 1).getTime();
	const progress = (now.getTime() - start) / (end - start);
	const filled = Math.floor(progress * 20);
	const bar = '█'.repeat(filled) + '░'.repeat(20 - filled);
	const clock = secondsLeft <= FINAL_SECONDS
		? `<div class="launch-digits">${launchDigits(secondsLeft)}</div>`
		: `<div class="launch-time">${formatCountdown(secondsLeft)}</div>`;
	return `<div class="launch-command"><span class="green">$</span> launch --year ${year}</div>
${clock}
<div class="launch-progress">[${bar}] ${Math.floor(progress * 10000) / 100}%</div>
<div class="launch-status">${t('Awaiting liftoff...')}</div>`;
}

/**
 * Keep the ticking clock out of the terminal's live region.
 * @param {Date} now
 */
function countdownHTML(now) {
	const rows = countdownRowsHTML(now);
	if (!rows) return '';
	const [job] = holidayJobs(now);
	// A count in days makes no sense in the final seconds, nor when they are replayed after midnight.
	const summary = job.secondsLeft > FINAL_SECONDS ? `<p class="sr-only">${t('Days to New Year:')} ${job.daysLeft}.</p>` : '';
	return `<div class="holiday-countdown">${summary}<div aria-hidden="true" data-holiday-countdown>${rows}</div></div>`;
}

/**
 * Tree art: `o` and `*` are lights, `~` is garland, `★` the star on top.
 * Every row has the same width so the monospace block stays centered.
 */
const TREE_ART = Object.freeze([
	'       ★       ',
	'      /o\\      ',
	'     /*~o\\     ',
	'    /o~*~o\\    ',
	'   /~o~*~o~\\   ',
	'  /o~*~o~*~o\\  ',
	' /~*~o~*~o~*~\\ ',
	'      |_|      ',
]);

/** Palette tokens from page.css `:root`. */
const LIGHT_COLORS = Object.freeze(['red', 'yellow', 'cyan', 'purple', 'blue']);

/** "Peace" in many languages, each tagged so screen readers switch voice. */
const PEACE = Object.freeze([
	['Peace', 'en'], ['Pace', 'it'], ['Paix', 'fr'], ['Frieden', 'de'], ['Paz', 'es'], ['Shalom', 'he-Latn'],
	['Salaam', 'ar-Latn'], ['和平', 'zh'], ['Мир', 'ru'], ['शांति', 'hi'], ['Amani', 'sw'], ['Rauha', 'fi'],
]);

/** @returns {string} the tree as HTML, with each light in its own colored, staggered span */
function treeArtHTML() {
	let lightIndex = 0;
	return TREE_ART.map((row) => row.split('').map((character) => {
		if (character === 'o' || character === '*') {
			const color = LIGHT_COLORS[lightIndex % LIGHT_COLORS.length];
			const delay = (lightIndex * 0.37) % 2.4;
			lightIndex += 1;
			return `<span class="holiday-light" style="color:var(--${color});animation-delay:${delay.toFixed(2)}s">${character}</span>`;
		}
		if (character === '★') return '<span class="holiday-star">★</span>';
		if (character === '~' || character === '/' || character === '\\') return `<span class="green">${character}</span>`;
		if (character === '|' || character === '_') return `<span class="muted">${character}</span>`;
		return character;
	}).join('')).join('\n');
}

/** @param {boolean} celebrating @param {boolean} liftoff */
function launchArtHTML(celebrating, liftoff) {
	const rocket = String.raw`    ^
   / \
  | o |
  |   |
 /|   |\
/_|___|_\
<span class="launch-flame">   *+*
  . * .</span>`;
	const burst = String.raw` \ | /
  \|/
-- * --
  /|\
 / | \ `;
	const fireworks = `<span class="launch-burst">${burst}</span>`.repeat(3);
	const ship = `<div class="launch-rocket${liftoff ? ' is-launching' : ''}">${rocket}</div>`;
	return `<div class="launch-sky" aria-hidden="true">${celebrating ? fireworks : ''}${!celebrating || liftoff ? ship : ''}</div>`;
}

/**
 * @param {Date} [now]
 * @param {boolean} [liftoff] Only animate the departure when crossing midnight.
 */
export function holidayHTML(now = new Date(), liftoff = false) {
	if (!isHolidaySeason(now)) return '';
	const celebrating = now.getMonth() === 0;
	const art = celebrating || now.getDate() >= 26
		? launchArtHTML(celebrating, liftoff)
		: `<div class="holiday-tree" role="img" aria-label="${t('A Christmas tree with twinkling lights')}">${treeArtHTML()}</div>`;
	const title = celebrating ? `${t('Happy New Year')} ${now.getFullYear()}` : t('Happy holidays');
	return `<div class="holiday-greeting">
${art}
<div class="holiday-message">
<div class="output-title">${title}</div>
<p class="prose">${t("Wherever you are, whoever you love, whatever you believe: you're welcome here.")}</p>
<p class="prose">${t('May these days bring you warmth, rest and people who make you feel at home.')}</p>
<p class="holiday-peace">${PEACE.map(([word, lang]) => `<span lang="${lang}">${word}</span>`).join(' · ')}</p>
<p class="holiday-signature">${t('With love,')} <span class="red">♥</span> alBz</p>
</div>
${countdownHTML(now)}</div>`;
}

const FLAKE_GLYPHS = Object.freeze(['*', '·', '+', '❄', '·', '*']);
export const FLAKE_COUNT = 28;

/**
 * Snowfall layer markup. Each flake gets its column, size, speed and a
 * negative delay, so the snow is already mid-fall on first paint.
 * @param {() => number} [random]
 * @returns {string}
 */
export function snowfallHTML(random = Math.random) {
	const flakes = Array.from({ length: FLAKE_COUNT }, (_, index) => {
		const duration = 9 + random() * 10;
		const style = [
			`--flake-x:${(random() * 100).toFixed(1)}vw`,
			`--flake-sway:${((random() - 0.5) * 8).toFixed(1)}vw`,
			`--flake-size:${(0.6 + random() * 0.8).toFixed(2)}rem`,
			`--flake-opacity:${(0.25 + random() * 0.45).toFixed(2)}`,
			`animation-duration:${duration.toFixed(1)}s`,
			`animation-delay:${(-random() * duration).toFixed(1)}s`,
		].join(';');
		return `<span class="snowflake" style="${style}">${FLAKE_GLYPHS[index % FLAKE_GLYPHS.length]}</span>`;
	}).join('');
	return `<div class="snowfall" aria-hidden="true">${flakes}</div>`;
}
