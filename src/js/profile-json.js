/**
 * @file Maps the site's own data (index.js) to `profile.json`, a public,
 * machine-readable profile written at build time by the prerender. The
 * albz-bot Worker reads it to brief its assistant, so the assistant stays
 * in sync with what the site shows. Pure: no I/O, no DOM.
 */

/** Schema version of `profile.json`; bump it on any breaking change. */
export const PROFILE_VERSION = 1;

/**
 * @typedef {{
 *   version: number,
 *   name: string, role: string, location: string,
 *   summary: string,
 *   experience: { period: string, title: string, company: string, highlights: string[] }[],
 *   skills: Record<string, string[]>,
 *   projects: { name: string, url: string, description: string }[],
 *   formulas: { name: string, description: string }[],
 *   links: { label: string, url: string }[],
 *   contactEmail: string
 * }} Profile
 */

/**
 * The subset of index.js exports the profile is built from.
 * @typedef {{
 *   name: string, role: string, location: string, email: string, profile: string,
 *   experience: readonly { role: string, company: string, period: string, highlight: string }[],
 *   skills: Readonly<Record<string, readonly string[]>>,
 *   openSource: readonly { name: string, description: string, url: string }[],
 *   brewFormulas: readonly { name: string, description: string }[],
 *   contactLinks: readonly { label: string, href: string, external: boolean }[]
 * }} ProfileSource
 */

/**
 * Plain text for a data value: drops any inline HTML tag and stray angle
 * bracket, collapses whitespace and trims.
 * @param {string} value
 * @returns {string}
 */
export function plainText(value) {
	return value
		.replace(/<[^>]*>/g, ' ')
		.replace(/[<>]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

/**
 * Builds the profile from the site data. Links are the site itself plus the
 * external contact links (the mailto one is `contactEmail` instead).
 * @param {ProfileSource} data
 * @param {string} siteUrl absolute URL of the site, e.g. https://albz.it
 * @returns {Profile}
 */
export function buildProfile(data, siteUrl) {
	return {
		version: PROFILE_VERSION,
		name: plainText(data.name),
		role: plainText(data.role),
		location: plainText(data.location),
		summary: plainText(data.profile),
		experience: data.experience.map((job) => ({
			period: plainText(job.period),
			title: plainText(job.role),
			company: plainText(job.company),
			highlights: [plainText(job.highlight)],
		})),
		skills: Object.fromEntries(
			Object.entries(data.skills).map(([area, items]) => [area, items.map(plainText)])
		),
		projects: data.openSource.map((project) => ({
			name: plainText(project.name),
			url: project.url.trim(),
			description: plainText(project.description),
		})),
		formulas: data.brewFormulas.map((formula) => ({
			name: plainText(formula.name),
			description: plainText(formula.description),
		})),
		links: [
			{ label: 'site', url: siteUrl.trim() },
			...data.contactLinks
				.filter((link) => link.external)
				.map((link) => ({ label: plainText(link.label), url: link.href.trim() })),
		],
		contactEmail: data.email.trim(),
	};
}
