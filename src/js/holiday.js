/**
 * @file Seasonal holiday greeting: an ASCII tree with twinkling lights, a
 * message of welcome for everyone who lands on the site, a crontab-style
 * countdown to Christmas and New Year, and a light snowfall.
 *
 * Everything is gated by `isHolidaySeason`, so the decorations show up and go
 * away on their own every year: no revert needed after the holidays.
 * The snow is pure CSS (no animation loop): the browser pauses it in hidden
 * tabs, and `prefers-reduced-motion` turns it off in page.css.
 */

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

/**
 * @typedef {object} HolidayJob
 * @property {'christmas' | 'newYear'} id
 * @property {string} schedule crontab expression of the date
 * @property {number} year year the date falls in
 * @property {number} secondsLeft 0 once the date has come
 * @property {number} daysLeft calendar days ("sleeps"), 0 once the date has come
 */

/**
 * The two dates to count down to, in the visitor's local time. Empty outside
 * 1 December - 1 January: from the 2nd there is nothing left to wait for.
 * @param {Date} now
 * @returns {HolidayJob[]}
 */
export function holidayJobs(now) {
	const isDecember = now.getMonth() === 11;
	const isNewYearsDay = now.getMonth() === 0 && now.getDate() === 1;
	if (!isDecember && !isNewYearsDay) return [];

	const newYear = isDecember ? now.getFullYear() + 1 : now.getFullYear();
	const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
	/** @param {number} year @param {number} month @param {number} day */
	const timeLeft = (year, month, day) => ({
		year,
		secondsLeft: Math.max(0, Math.ceil((new Date(year, month, day).getTime() - now.getTime()) / 1000)),
		daysLeft: Math.max(0, (Date.UTC(year, month, day) - today) / (DAY_SECONDS * 1000)),
	});
	return [
		{ id: 'christmas', schedule: '0 0 25 12 *', ...timeLeft(newYear - 1, 11, 25) },
		{ id: 'newYear', schedule: '0 0 1 1 *', ...timeLeft(newYear, 0, 1) },
	];
}

/** @param {number} seconds @returns {string} launch-clock notation, e.g. `T-2d 13:37:42` */
export function formatCountdown(seconds) {
	const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
		.map((value) => String(value).padStart(2, '0')).join(':');
	return `T-${Math.floor(seconds / DAY_SECONDS)}d ${clock}`;
}

/**
 * The part of the countdown that changes every second.
 * @param {Date} now
 * @returns {string} empty when there is nothing to count down to
 */
export function countdownRowsHTML(now) {
	const jobs = holidayJobs(now);
	if (!jobs.length) return '';
	const rows = jobs.map(({ id, schedule, year, secondsLeft }) => {
		const greeting = id === 'christmas' ? t('Merry Christmas') : `${t('Happy New Year')} ${year}`;
		const status = secondsLeft > 0
			? `<span class="cron-time">${formatCountdown(secondsLeft)}</span><span class="cron-hex">0x${secondsLeft.toString(16).toUpperCase().padStart(6, '0')} s</span>`
			: '<span class="cron-time green">exit 0</span><span class="cron-hex"></span>';
		return `<span class="cron-schedule">${schedule}</span><span class="cron-command">echo "${greeting}"</span>${status}`;
	}).join('');
	return `<div class="cron-prompt"><span class="green">$</span> crontab -l</div><div class="cron-jobs">${rows}</div>`;
}

/**
 * The terminal log is a live region, so the ticking rows are hidden from
 * screen readers, which get the days left once, as static text.
 * @param {Date} now
 * @returns {string}
 */
function countdownHTML(now) {
	const rows = countdownRowsHTML(now);
	if (!rows) return '';
	const summary = holidayJobs(now).filter(({ daysLeft }) => daysLeft > 0)
		.map(({ id, daysLeft }) => `${id === 'christmas' ? t('Days to Christmas:') : t('Days to New Year:')} ${daysLeft}.`)
		.join(' ');
	return `<div class="holiday-countdown">${summary ? `<p class="sr-only">${summary}</p>` : ''}<div aria-hidden="true" data-holiday-countdown>${rows}</div></div>`;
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

/**
 * The greeting block: tree, message, "peace" in many languages and the countdown.
 * @param {Date} [now]
 * @returns {string}
 */
export function holidayHTML(now = new Date()) {
	return `<div class="holiday-greeting">
<div class="holiday-tree" role="img" aria-label="${t('A Christmas tree with twinkling lights')}">${treeArtHTML()}</div>
<div class="holiday-message">
<div class="output-title">${t('Happy holidays')}</div>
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
