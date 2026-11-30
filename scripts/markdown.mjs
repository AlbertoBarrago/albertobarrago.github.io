/**
 * @file Node-only markdown rendering shared by the Vite build-time article
 * plugin and the dev-only admin preview endpoint (see vite.config.js).
 * `marked` runs here, in Node, and never ships to any browser bundle —
 * public or admin.
 */

import { marked } from 'marked';
import { uniqueHeadingId } from '../src/js/heading-ids.js';

/** @param {string} raw @returns {{ meta: Record<string, unknown>, body: string }} */
export function parseFrontmatter(raw) {
	const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
	if (!match) return { meta: {}, body: raw };
	/** @type {Record<string, string>} */
	const meta = Object.fromEntries(
		match[1].split('\n').filter(Boolean).map((line) => {
			const index = line.indexOf(':');
			return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
		})
	);
	if (meta.tags) {
		/** @type {Record<string, unknown>} */ (meta).tags = meta.tags.split(',').map((tag) => tag.trim()).filter(Boolean);
	}
	return { meta, body: match[2] };
}

/** Named entities a heading can carry: what `marked` escapes, plus `&nbsp;`. */
const NAMED_ENTITIES = /** @type {Record<string, string>} */ ({
	amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0',
});

/**
 * The text a browser reports as `textContent` for a fragment of `marked`
 * output: tags dropped, entities decoded. Heading ids are slugged from it, so
 * it must match what the reader saw when it assigned ids on the client
 * (`it&#39;s` has to slug as "its", not "it39s"). Unknown named entities are
 * left as is.
 * @param {string} html
 * @returns {string}
 */
export function htmlToText(html) {
	return html
		.replace(/<[^>]*>/g, '')
		.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (entity, name) => {
			if (name[0] !== '#') return NAMED_ENTITIES[name] ?? entity;
			const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
			// Like the HTML parser: an out-of-range code point becomes U+FFFD.
			return code > 0x10ffff ? '\ufffd' : String.fromCodePoint(code);
		});
}

/**
 * Gives every h2 and h3 an id, unique within the article, so chapters can be
 * linked as `#<id>` even with JavaScript off. Ids follow page order, the same
 * rule the reader used when it assigned them on the client.
 * @param {string} html rendered article
 * @returns {string}
 */
export function addHeadingIds(html) {
	/** @type {Set<string>} */
	const used = new Set();
	return html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, level, inner) =>
		`<h${level} id="${uniqueHeadingId(htmlToText(inner), used)}">${inner}</h${level}>`
	);
}

/** @param {string} markdown @returns {string} */
export function renderMarkdownToHTML(markdown) {
	return addHeadingIds(marked.parse(markdown, { async: false }));
}
