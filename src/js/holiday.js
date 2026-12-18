/**
 * @file Seasonal holiday greeting: an ASCII tree with twinkling lights, a
 * message of welcome for everyone who lands on the site, and a light snowfall.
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

/** @returns {string} the greeting block: tree, message and "peace" in many languages */
export function holidayHTML() {
	return `<div class="holiday-greeting">
<div class="holiday-tree" role="img" aria-label="${t('A Christmas tree with twinkling lights')}">${treeArtHTML()}</div>
<div class="holiday-message">
<div class="output-title">${t('Happy holidays')}</div>
<p class="prose">${t("Wherever you are, whoever you love, whatever you believe: you're welcome here.")}</p>
<p class="prose">${t('May these days bring you warmth, rest and people who make you feel at home.')}</p>
<p class="holiday-peace">${PEACE.map(([word, lang]) => `<span lang="${lang}">${word}</span>`).join(' · ')}</p>
<p class="holiday-signature">${t('With love,')} <span class="red">♥</span> alBz</p>
</div>
</div>`;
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
