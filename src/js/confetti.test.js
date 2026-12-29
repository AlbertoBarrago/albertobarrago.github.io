import { describe, expect, it } from 'vitest';
import { MAX_CONFETTI, MIN_CONFETTI, createConfetti } from './confetti.js';
import { stepSparks } from './magic-wand.js';

const desktop = { x: 900, y: 400, width: 1440, height: 900 };

describe('confetti', () => {
	it('bursts from one point, with a count that follows the window', () => {
		const pieces = createConfetti(desktop, ['#fff']);
		expect(pieces).toHaveLength(180);
		expect(pieces.every(({ x, y }) => x === 900 && y === 400)).toBe(true);
		expect(createConfetti({ x: 180, y: 300, width: 360, height: 740 }, ['#fff'])).toHaveLength(MIN_CONFETTI);
		expect(createConfetti({ x: 900, y: 400, width: 3840, height: 2160 }, ['#fff'])).toHaveLength(MAX_CONFETTI);
	});
	it('covers the page from an explosion at the top and ends by itself', () => {
		const pieces = createConfetti({ ...desktop, y: 80 }, ['#fff']);
		for (let second = 0; second < 1; second += 0.05) stepSparks(pieces, 0.05);
		expect(Math.min(...pieces.map(({ x }) => x))).toBeLessThan(300);
		expect(Math.max(...pieces.map(({ x }) => x))).toBeGreaterThan(1140);
		expect(Math.max(...pieces.map(({ y }) => y))).toBeGreaterThan(600);
		for (let second = 0; second < 5; second += 0.05) stepSparks(pieces, 0.05);
		expect(pieces).toHaveLength(0);
	});
});
