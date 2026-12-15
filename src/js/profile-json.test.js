import { describe, expect, it } from 'vitest';
import { buildProfile, plainText, PROFILE_VERSION } from './profile-json.js';
import * as data from './index.js';

const SITE_URL = 'https://albz.it';
const profile = buildProfile(data, SITE_URL);

/**
 * Every string value in the profile, with its path, for blanket checks.
 * @param {unknown} value
 * @param {string} path
 * @returns {[string, string][]}
 */
function strings(value, path = '') {
	if (typeof value === 'string') return [[path, value]];
	if (Array.isArray(value)) return value.flatMap((item, index) => strings(item, `${path}[${index}]`));
	if (value && typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => strings(item, `${path}.${key}`));
	return [];
}

/** @param {unknown} value @param {string[]} keys */
function expectKeys(value, keys) {
	expect(Object.keys(/** @type {object} */ (value)).sort()).toEqual([...keys].sort());
}

describe('plainText', () => {
	it('strips tags and angle brackets, collapses whitespace and trims', () => {
		expect(plainText('  a <strong>bold</strong>\n move -> on  ')).toBe('a bold move - on');
	});
});

describe('buildProfile', () => {
	it('has exactly the version 1 keys with the right types', () => {
		expectKeys(profile, ['version', 'name', 'role', 'location', 'summary', 'experience', 'skills', 'projects', 'formulas', 'links', 'contactEmail']);
		expect(profile.version).toBe(PROFILE_VERSION);
		expect(PROFILE_VERSION).toBe(1);
		for (const key of /** @type {const} */ (['name', 'role', 'location', 'summary', 'contactEmail'])) {
			expect(typeof profile[key]).toBe('string');
		}
		for (const job of profile.experience) {
			expectKeys(job, ['period', 'title', 'company', 'highlights']);
			expect(Array.isArray(job.highlights)).toBe(true);
			expect(job.highlights.length).toBeGreaterThan(0);
		}
		for (const [, items] of Object.entries(profile.skills)) {
			expect(Array.isArray(items)).toBe(true);
			expect(items.length).toBeGreaterThan(0);
		}
		for (const project of profile.projects) expectKeys(project, ['name', 'url', 'description']);
		for (const formula of profile.formulas) expectKeys(formula, ['name', 'description']);
		for (const link of profile.links) expectKeys(link, ['label', 'url']);
	});

	it('has no empty, untrimmed or markup strings', () => {
		for (const [path, value] of strings(profile)) {
			expect(value, path).not.toBe('');
			expect(value, path).toBe(value.trim());
			expect(value, path).not.toMatch(/[<>]/);
		}
	});

	it('uses absolute https urls', () => {
		for (const { url } of [...profile.projects, ...profile.links]) {
			expect(new URL(url).protocol, url).toBe('https:');
		}
	});

	it('is derived from the site data', () => {
		expect(profile.name).toBe(data.name);
		expect(profile.contactEmail).toBe(data.email);
		expect(profile.summary).toBe(data.profile);
		expect(profile.experience).toHaveLength(data.experience.length);
		expect(profile.projects).toHaveLength(data.openSource.length);
		expect(profile.projects.map((project) => project.url)).toEqual(data.openSource.map((project) => project.url));
		expect(profile.formulas).toHaveLength(data.brewFormulas.length);
		expect(Object.keys(profile.skills)).toEqual(Object.keys(data.skills));
		expect(profile.links[0]).toEqual({ label: 'site', url: SITE_URL });
		expect(profile.links.slice(1).map((link) => link.url)).toEqual(data.contactLinks.filter((link) => link.external).map((link) => link.href));
	});
});

/**
 * The albz-bot Worker rejects the whole profile when any of its limits is
 * crossed (src/profile.ts there, PROFILE_LIMITS) and silently falls back to a
 * stale text. Mirroring the limits here turns that into a failing build.
 */
describe('albz-bot contract', () => {
	const LIMITS = { bodyBytes: 64000, stringChars: 500, arrayItems: 40, highlightsPerRole: 8, skillAreas: 20, skillsPerArea: 40 };

	it('stays within the Worker limits', () => {
		expect(new TextEncoder().encode(JSON.stringify(profile, null, '\t')).length).toBeLessThan(LIMITS.bodyBytes);
		for (const [path, value] of strings(profile)) expect(value.length, path).toBeLessThanOrEqual(LIMITS.stringChars);
		for (const key of /** @type {const} */ (['experience', 'projects', 'formulas', 'links'])) {
			expect(profile[key].length, key).toBeLessThanOrEqual(LIMITS.arrayItems);
		}
		for (const role of profile.experience) expect(role.highlights.length).toBeLessThanOrEqual(LIMITS.highlightsPerRole);
		const areas = Object.entries(profile.skills);
		expect(areas.length).toBeLessThanOrEqual(LIMITS.skillAreas);
		for (const [area, items] of areas) expect(items.length, area).toBeLessThanOrEqual(LIMITS.skillsPerArea);
	});

	it('emits urls without whitespace, which the Worker refuses', () => {
		for (const { url } of [...profile.projects, ...profile.links]) expect(url).not.toMatch(/\s/);
	});
});
