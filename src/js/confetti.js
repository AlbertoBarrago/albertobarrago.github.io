/**
 * @file One-shot confetti burst for the New Year launch: terminal glyphs thrown
 * from a point across the whole page. The canvas exists only while pieces are
 * falling, then it removes itself.
 */

import { stepSparks } from './magic-wand.js';

/** @typedef {import('./magic-wand.js').Spark} Spark */

const GLYPHS = Object.freeze(['■', '▪', '●', '▲', '◆', '*', '+', '✦']);
const COLOR_TOKENS = Object.freeze(['--cyan', '--purple', '--yellow', '--green', '--blue', '--red']);
/** Pieces on a 1440x900 window: the count follows the area, within the limits below. */
const BASE_COUNT = 180;
export const MIN_CONFETTI = 90;
export const MAX_CONFETTI = 400;
/**
 * Launch speed in px/s for each px to travel: the drag in `stepSparks` stops a
 * piece after about speed / 2.2 px, before gravity pulls it further down.
 */
const SPEED_PER_PX = 2.2;

/**
 * Pieces leaving one point, each aimed at a random spot, so together they cover
 * the whole page wherever the explosion is.
 * @param {{ x: number, y: number, width: number, height: number }} area origin and viewport, in px
 * @param {readonly string[]} colors
 * @param {() => number} [random]
 * @returns {Spark[]}
 */
export function createConfetti({ x, y, width, height }, colors, random = Math.random) {
	const count = Math.round(Math.min(MAX_CONFETTI, Math.max(MIN_CONFETTI, BASE_COUNT * (width * height) / (1440 * 900))));
	// Pieces grow with the window like the welcome text in page.css, never below their base size.
	const scale = Math.max(1, Math.min(width / 1440, height / 900));
	return Array.from({ length: count }, () => {
		const life = 2.5 + random() * 2.5;
		return {
			x,
			y,
			vx: (random() * width - x) * SPEED_PER_PX,
			// Not aimed at the bottom: gravity takes the pieces there.
			vy: (random() * height * 0.8 - y) * SPEED_PER_PX,
			life,
			maxLife: life,
			glyph: GLYPHS[Math.floor(random() * GLYPHS.length)],
			color: colors[Math.floor(random() * colors.length)] ?? '#5eead4',
			size: (11 + random() * 11) * scale,
			spin: (random() - 0.5) * 12,
			angle: random() * Math.PI * 2,
		};
	});
}

/**
 * Fires one burst from a point of the viewport.
 * @param {{ x: number, y: number }} origin
 */
export function launchConfetti({ x, y }) {
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d');
	if (!context) return;

	const width = window.innerWidth;
	const height = window.innerHeight;
	const ratio = window.devicePixelRatio || 1;
	canvas.className = 'confetti';
	canvas.setAttribute('aria-hidden', 'true');
	canvas.width = Math.round(width * ratio);
	canvas.height = Math.round(height * ratio);
	context.scale(ratio, ratio);
	context.textAlign = 'center';
	context.textBaseline = 'middle';

	const styles = getComputedStyle(document.documentElement);
	const fontFamily = styles.getPropertyValue('--font-mono').trim() || 'monospace';
	const colors = COLOR_TOKENS.map((token) => styles.getPropertyValue(token).trim()).filter(Boolean);
	const pieces = createConfetti({ x, y, width, height }, colors);
	document.body.append(canvas);

	let lastTime = performance.now();
	/** @param {number} now */
	function draw(now) {
		if (!context) return;
		// Clamped, so a tab coming back from the background resumes the fall instead of skipping it.
		const elapsed = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
		lastTime = now;
		stepSparks(pieces, elapsed);
		context.clearRect(0, 0, width, height);
		for (const piece of pieces) {
			context.save();
			// Solid for most of the fall, fading only at the end.
			context.globalAlpha = Math.min(1, piece.life);
			context.translate(piece.x, piece.y);
			context.rotate(piece.angle);
			context.fillStyle = piece.color;
			context.font = `${piece.size.toFixed(1)}px ${fontFamily}`;
			context.fillText(piece.glyph, 0, 0);
			context.restore();
		}
		if (pieces.length) requestAnimationFrame(draw);
		else canvas.remove();
	}
	requestAnimationFrame(draw);
}
