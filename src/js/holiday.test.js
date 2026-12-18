import { afterEach, describe, expect, it, vi } from 'vitest';
import { isHolidaySeason, snowfallHTML, FLAKE_COUNT } from './holiday.js';

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('holiday season', () => {
	it('runs from 1 December to 6 January included', () => {
		expect(isHolidaySeason(new Date(2026, 10, 30))).toBe(false);
		expect(isHolidaySeason(new Date(2026, 11, 1))).toBe(true);
		expect(isHolidaySeason(new Date(2026, 11, 25))).toBe(true);
		expect(isHolidaySeason(new Date(2026, 11, 31, 23, 59))).toBe(true);
		expect(isHolidaySeason(new Date(2027, 0, 6, 23, 59))).toBe(true);
		expect(isHolidaySeason(new Date(2027, 0, 7))).toBe(false);
		expect(isHolidaySeason(new Date(2027, 6, 15))).toBe(false);
	});
});

describe('holiday greeting', () => {
	it('translates every visible string on the Italian site', async () => {
		vi.stubGlobal('location', { pathname: '/it/' });
		vi.resetModules();
		const { holidayHTML } = await import('./holiday.js');
		const html = holidayHTML();
		expect(html).toContain('Buone feste');
		expect(html).toContain('qui c’è posto per te');
		expect(html).toContain('Con affetto,');
		expect(html).toContain('albero di Natale');
		expect(html).not.toContain('Happy holidays');
	});
	it('keeps the tree columns aligned', async () => {
		const { holidayHTML } = await import('./holiday.js');
		const tree = holidayHTML().match(/<div class="holiday-tree"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '';
		const rows = tree.replace(/<[^>]+>/g, '').split('\n');
		expect(rows).toHaveLength(8);
		expect(new Set(rows.map((row) => row.length)).size).toBe(1);
	});
});

describe('snowfall', () => {
	it('renders a hidden decorative layer with a fixed number of flakes', () => {
		const html = snowfallHTML(() => 0.5);
		expect(html).toContain('aria-hidden="true"');
		expect(html.match(/class="snowflake"/g)).toHaveLength(FLAKE_COUNT);
	});
});
