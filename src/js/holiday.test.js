import { afterEach, describe, expect, it, vi } from 'vitest';
import { isHolidaySeason, isLaunchHour, holidayHTML, holidayJobs, formatCountdown, countdownRowsHTML, snowfallHTML, FLAKE_COUNT } from './holiday.js';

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
		const html = holidayHTML(new Date(2026, 11, 25));
		expect(html).toContain('Buone feste');
		expect(html).toContain('qui c’è posto per te');
		expect(html).toContain('Con affetto,');
		expect(html).toContain('albero di Natale');
		expect(html).not.toContain('Happy holidays');
	});
	it('keeps the tree columns aligned', async () => {
		const { holidayHTML } = await import('./holiday.js');
		const tree = holidayHTML(new Date(2026, 11, 25)).match(/<div class="holiday-tree"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '';
		const rows = tree.replace(/<[^>]+>/g, '').split('\n');
		expect(rows).toHaveLength(8);
		expect(new Set(rows.map((row) => row.length)).size).toBe(1);
	});
});

describe('holiday countdown', () => {
	/** @param {Date} now */
	const secondsLeft = (now) => holidayJobs(now).map((job) => job.secondsLeft);

	it('counts down only to the next New Year', () => {
		const jobs = holidayJobs(new Date(2026, 11, 22, 10, 22, 18));
		expect(jobs.map(({ year, daysLeft }) => [year, daysLeft])).toEqual([[2027, 10]]);
		expect(jobs.map((job) => formatCountdown(job.secondsLeft))).toEqual(['T-9d 13:37:42']);
	});
	it('reaches zero exactly at midnight, never earlier', () => {
		expect(secondsLeft(new Date(2026, 11, 31, 23, 59, 59, 999))).toEqual([1]);
		expect(secondsLeft(new Date(2027, 0, 1))).toEqual([0]);
	});
	it('switches from the tree to the rocket after Christmas', () => {
		expect(holidayHTML(new Date(2026, 11, 25))).toContain('holiday-tree');
		const html = holidayHTML(new Date(2026, 11, 26));
		expect(html).not.toContain('holiday-tree');
		expect(html).toContain('launch-rocket');
		expect(html).toContain('launch --year 2027');
		expect(html).toContain('98.35%');
	});
	it('shows ASCII digits only for the final ten seconds', () => {
		expect(countdownRowsHTML(new Date(2026, 11, 31, 23, 59, 49))).toContain('T-0d 00:00:11');
		for (const second of [50, 59]) {
			expect(countdownRowsHTML(new Date(2026, 11, 31, 23, 59, second))).toContain('launch-digits');
		}
	});
	it('launches at midnight and keeps the greeting through January 6', () => {
		const midnight = new Date(2027, 0, 1);
		expect(holidayHTML(midnight, true)).toContain('is-launching');
		for (const day of [1, 2, 6]) {
			const now = new Date(2027, 0, day, 12);
			const html = holidayHTML(now);
			expect(countdownRowsHTML(now)).toBe('');
			expect(html).toContain('Happy New Year 2027');
			expect(html.match(/launch-burst/g)).toHaveLength(3);
			expect(html).not.toContain('launch-rocket');
			expect(html).not.toContain('data-holiday-countdown');
		}
		expect(holidayJobs(new Date(2027, 0, 2))).toEqual([]);
		expect(holidayJobs(new Date(2026, 10, 30))).toEqual([]);
	});
	it('replays the launch only in the first hour of the year', () => {
		expect(isLaunchHour(new Date(2026, 11, 31, 23, 59, 59))).toBe(false);
		expect(isLaunchHour(new Date(2027, 0, 1))).toBe(true);
		expect(isLaunchHour(new Date(2027, 0, 1, 0, 59, 59))).toBe(true);
		expect(isLaunchHour(new Date(2027, 0, 1, 1))).toBe(false);
		expect(isLaunchHour(new Date(2027, 0, 2, 0, 30))).toBe(false);
	});
	it('drops the days left for screen readers in the final seconds', () => {
		const html = holidayHTML(new Date(2026, 11, 31, 23, 59, 57));
		expect(html).toContain('launch-digits');
		expect(html).not.toContain('sr-only');
	});
	it('hides the ticking rows from screen readers and gives them the days as text', () => {
		const html = holidayHTML(new Date(2026, 11, 26));
		expect(html).toContain('<div aria-hidden="true" data-holiday-countdown>');
		expect(html).toContain('<p class="sr-only">Days to New Year: 6.</p>');
	});
	it('is translated on the Italian site', async () => {
		vi.stubGlobal('location', { pathname: '/it/' });
		vi.resetModules();
		const italian = await import('./holiday.js');
		const html = italian.holidayHTML(new Date(2026, 11, 22));
		expect(html).not.toContain('Natale:');
		expect(html).toContain('Giorni a Capodanno: 10.');
		expect(html).toContain('In attesa del decollo...');
		expect(italian.holidayHTML(new Date(2027, 0, 1))).toContain('Buon anno 2027');
	});
});

describe('snowfall', () => {
	it('renders a hidden decorative layer with a fixed number of flakes', () => {
		const html = snowfallHTML(() => 0.5);
		expect(html).toContain('aria-hidden="true"');
		expect(html.match(/class="snowflake"/g)).toHaveLength(FLAKE_COUNT);
	});
});
