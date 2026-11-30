import { describe, expect, it } from 'vitest';
import { slugifyHeading, uniqueHeadingId } from './heading-ids.js';

describe('slugifyHeading', () => {
	it('lowercases and joins words with hyphens', () => {
		expect(slugifyHeading('  Why This   Matters ')).toBe('why-this-matters');
	});

	it('keeps the base letter of accented characters', () => {
		expect(slugifyHeading('Perché così')).toBe('perche-cosi');
		expect(slugifyHeading('Él, già, più')).toBe('el-gia-piu');
	});

	it('drops punctuation and symbols but keeps digits and hyphens', () => {
		expect(slugifyHeading('Step 2: ship it (fast!)')).toBe('step-2-ship-it-fast');
		expect(slugifyHeading('read-only `plan` agent?')).toBe('read-only-plan-agent');
	});

	it('returns an empty string when nothing slug-worthy is left', () => {
		expect(slugifyHeading('')).toBe('');
		expect(slugifyHeading('?!…')).toBe('');
		expect(slugifyHeading('🚀')).toBe('');
	});
});

describe('uniqueHeadingId', () => {
	it('returns the slug and records it', () => {
		const used = new Set();
		expect(uniqueHeadingId('Why This Matters', used)).toBe('why-this-matters');
		expect([...used]).toEqual(['why-this-matters']);
	});

	it('suffixes a duplicate with one more than the ids taken so far', () => {
		const used = new Set();
		expect(uniqueHeadingId('Intro', used)).toBe('intro');
		expect(uniqueHeadingId('Setup', used)).toBe('setup');
		expect(uniqueHeadingId('Intro', used)).toBe('intro-3');
		expect(uniqueHeadingId('Intro', used)).toBe('intro-4');
	});

	it('names an empty slug section-<n>', () => {
		const used = new Set();
		expect(uniqueHeadingId('🚀', used)).toBe('section-1');
		expect(uniqueHeadingId('?!', used)).toBe('section-2');
	});

	it('keeps suffixing while the suffixed id is also taken', () => {
		const used = new Set(['a', 'a-2']);
		expect(uniqueHeadingId('A', used)).toBe('a-3');
		const clash = new Set(['b', 'b-3', 'x']);
		expect(uniqueHeadingId('B', clash)).toBe('b-4');
		expect(uniqueHeadingId('B-4', clash)).toBe('b-4-5');
	});
});
