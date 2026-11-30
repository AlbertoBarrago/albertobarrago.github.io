/**
 * @file Article heading ids, shared by the Node-side Markdown renderer
 * (scripts/markdown.mjs), which bakes them into the HTML so chapter links
 * work without JavaScript, and the browser reader, which falls back to them
 * for any heading that still has no id. Pure: no DOM, no Vite imports.
 */

/**
 * Turns a heading's text into the id the article reader gives it, so a
 * chapter can be linked as `#<id>`. Accented letters keep their base letter
 * ("perché" becomes "perche") instead of being dropped; any other character
 * that is not a letter, digit, space or hyphen is removed. Returns an empty
 * string when nothing is left: the caller picks a fallback id.
 * @param {string} text
 * @returns {string}
 */
export function slugifyHeading(text) {
	return text
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9\s-]/g, '')
		.trim()
		.replace(/\s+/g, '-');
}

/**
 * Picks the id for the next heading of an article and records it in `used`.
 * A duplicate or empty slug gets a `-<n>` suffix, `n` being one more than the
 * ids taken so far (an empty slug becomes `section-<n>`). Published chapter
 * links depend on these exact ids, so the rule must not change.
 * @param {string} text the heading's text content
 * @param {Set<string>} used ids already taken in this article, updated in place
 * @returns {string}
 */
export function uniqueHeadingId(text, used) {
	let id = slugifyHeading(text);
	while (used.has(id) || !id) id = `${id || 'section'}-${used.size + 1}`;
	used.add(id);
	return id;
}
