import { describe, expect, it, vi } from 'vitest';
import {
	MAX_SPARKS, SPARK_SPACING, WAND_STORAGE_KEY, readWandPreference, spawnSparks, stepSparks, writeWandPreference,
} from './magic-wand.js';

const colors = ['#5eead4', '#bb9af7'];

describe('spawnSparks', () => {
	it('spends one spark per SPARK_SPACING px of travel, carrying the rest', () => {
		const sparks = [];
		let travel = 0;
		// Ten small 8px moves: 80px of travel, two sparks, 8px carried over.
		for (let step = 0; step < 10; step++) {
			travel = spawnSparks(sparks, { x: step * 8, y: 0, dx: 8, dy: 0, travel }, colors, () => 0.5);
		}
		expect(SPARK_SPACING).toBe(36);
		expect(sparks).toHaveLength(2);
		expect(travel).toBeCloseTo(8);
	});

	it('caps a single move at two sparks and drops the excess travel', () => {
		const sparks = [];
		expect(spawnSparks(sparks, { x: 0, y: 0, dx: 500, dy: 0, travel: 0 }, colors, () => 0.5)).toBe(0);
		expect(sparks).toHaveLength(2);
		expect(spawnSparks(sparks, { x: 0, y: 0, dx: 0, dy: 0, travel: 0 }, colors, () => 0.5)).toBe(0);
		expect(sparks).toHaveLength(2);
	});

	it('flies sparks off against the motion, in the palette colors', () => {
		/** @type {import('./magic-wand.js').Spark[]} */
		const sparks = [];
		spawnSparks(sparks, { x: 100, y: 50, dx: 40, dy: 0, travel: 0 }, colors, () => 0.5);
		const [spark] = sparks;
		expect(spark.vx).toBeLessThan(0);
		expect(colors).toContain(spark.color);
		expect(spark.life).toBe(spark.maxLife);
	});

	it('keeps at most MAX_SPARKS, dropping the oldest', () => {
		const sparks = [];
		for (let index = 0; index < 100; index++) spawnSparks(sparks, { x: index, y: 0, dx: 100, dy: 0, travel: 0 }, colors);
		expect(sparks).toHaveLength(MAX_SPARKS);
		expect(Math.round(sparks.at(-1)?.x ?? 0)).toBeGreaterThanOrEqual(95);
	});
});

describe('stepSparks', () => {
	it('moves sparks, pulls them down, and removes the faded ones', () => {
		const sparks = [];
		spawnSparks(sparks, { x: 0, y: 0, dx: 80, dy: 0, travel: 0 }, colors, () => 0.5);
		const [first] = sparks;
		const startY = first.y;
		stepSparks(sparks, 0.016);
		expect(first.vy).toBeGreaterThan(-40);
		expect(first.y).not.toBe(startY);
		stepSparks(sparks, 10);
		expect(sparks).toHaveLength(0);
	});
});

describe('wand preference', () => {
	it('defaults to on and reads an explicit off', () => {
		expect(readWandPreference(undefined)).toBe(true);
		expect(readWandPreference({ getItem: () => null })).toBe(true);
		expect(readWandPreference({ getItem: (key) => key === WAND_STORAGE_KEY ? 'off' : null })).toBe(false);
	});

	it('round-trips through storage and survives storage errors', () => {
		const store = new Map();
		const storage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
		writeWandPreference(storage, false);
		expect(readWandPreference(storage)).toBe(false);
		writeWandPreference(storage, true);
		expect(readWandPreference(storage)).toBe(true);

		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
		expect(readWandPreference(broken)).toBe(true);
		expect(() => writeWandPreference(broken, false)).not.toThrow();
		expect(warn).toHaveBeenCalledTimes(2);
		warn.mockRestore();
	});
});
