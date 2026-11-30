import { describe, expect, it } from 'vitest';
import { addHeadingIds, htmlToText, renderMarkdownToHTML } from './markdown.mjs';

describe('htmlToText', () => {
	it('drops tags and decodes the entities marked emits', () => {
		expect(htmlToText('Why &quot;Telemaco&quot; &amp; <code>a&lt;b&gt;</code> it&#39;s')).toBe('Why "Telemaco" & a<b> it\'s');
	});

	it('decodes numeric entities and leaves unknown named ones alone', () => {
		expect(htmlToText('&#x41;&#66;&nbsp;&bogus;')).toBe('AB &bogus;');
		expect(htmlToText('&#99999999;')).toBe('�');
	});
});

describe('addHeadingIds', () => {
	it('gives h2 and h3 ids in page order, unique within the article', () => {
		const html = '<h1>Title</h1>\n<h2>Intro</h2>\n<h3>Detail</h3>\n<h2>Intro</h2>\n<h4>Deep</h4>\n';
		expect(addHeadingIds(html)).toBe(
			'<h1>Title</h1>\n<h2 id="intro">Intro</h2>\n<h3 id="detail">Detail</h3>\n<h2 id="intro-3">Intro</h2>\n<h4>Deep</h4>\n'
		);
	});

	it('slugs the text content, not the markup', () => {
		expect(addHeadingIds("<h2>What&#39;s <em>Next</em></h2>")).toBe('<h2 id="whats-next">What&#39;s <em>Next</em></h2>');
	});

	it('starts afresh for every article', () => {
		expect(addHeadingIds('<h2>Intro</h2>')).toBe('<h2 id="intro">Intro</h2>');
		expect(addHeadingIds('<h2>Intro</h2>')).toBe('<h2 id="intro">Intro</h2>');
	});
});

describe('renderMarkdownToHTML', () => {
	it('renders headings with their ids', () => {
		expect(renderMarkdownToHTML('## Why "Telemaco"\n\n### 🚀\n')).toBe(
			'<h2 id="why-telemaco">Why &quot;Telemaco&quot;</h2>\n<h3 id="section-2">🚀</h3>\n'
		);
	});

	it('leaves headings shown inside code blocks alone', () => {
		expect(renderMarkdownToHTML('```html\n<h2>x</h2>\n```\n')).not.toContain('id=');
	});
});
