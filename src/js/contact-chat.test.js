import { describe, expect, it, vi } from 'vitest';
import { asSummary, createContactChat, createContactClient, errorText, replyHTML, summaryHTML } from './contact-chat.js';

/** A log block stand-in: the controller only removes blocks and toggles their buttons. */
function fakeBlock(html) {
	const buttons = [{ disabled: false }, { disabled: false }];
	return { html, remove: vi.fn(), querySelector: () => ({}), querySelectorAll: () => buttons, buttons };
}

function fakeView() {
	const blocks = [];
	return {
		blocks,
		text: () => blocks.map((block) => block.html).join('\n'),
		append: vi.fn((html) => {
			const block = fakeBlock(html);
			blocks.push(block);
			return block;
		}),
		setChatMode: vi.fn(),
		fallbackEmail: 'me@example.com',
	};
}

/** Lets the controller's pending request (resolved mocks) finish. */
const settle = () => new Promise((resolve) => { setTimeout(resolve, 0); });

const summary = { kind: 'other', fields: { message: 'Hello <b>there</b>', contact: 'a@example.com' } };

function fakeClient(overrides = {}) {
	return {
		createSession: vi.fn().mockResolvedValue({ ok: true, data: { sessionToken: 'tok' } }),
		chat: vi.fn().mockResolvedValue({ ok: true, data: { reply: 'Hi', summary: null } }),
		send: vi.fn().mockResolvedValue({ ok: true, data: { sent: true } }),
		...overrides,
	};
}

async function startedChat(client = fakeClient(), mode = undefined, language = undefined) {
	const view = fakeView();
	const solve = vi.fn().mockResolvedValue('turnstile-token');
	const chat = createContactChat({ siteKey: 'key', language, view, client, solve });
	await chat.start(mode);
	return { chat, view, client, solve };
}

describe('contact client', () => {
	it('posts JSON with the bearer token and no credentials', async () => {
		const fetchFn = vi.fn().mockResolvedValue(Response.json({ reply: 'ok' }));
		const client = createContactClient('https://bot.example', fetchFn);
		const result = await client.chat('tok', [{ role: 'user', content: 'hi' }]);
		expect(result).toEqual({ ok: true, data: { reply: 'ok' } });
		const [url, init] = fetchFn.mock.calls[0];
		expect(url).toBe('https://bot.example/chat');
		expect(init.headers.Authorization).toBe('Bearer tok');
		expect(init.credentials).toBe('omit');
		expect(JSON.parse(init.body)).toEqual({ messages: [{ role: 'user', content: 'hi' }] });
	});

	it('sends the page language with a chat turn only when it is en or it', async () => {
		const fetchFn = vi.fn().mockImplementation(async () => Response.json({ reply: 'ok' }));
		const client = createContactClient('https://bot.example', fetchFn);
		const messages = [{ role: 'user', content: 'ciao' }];
		await client.chat('tok', messages, 'it');
		await client.chat('tok', messages, 'en');
		await client.chat('tok', messages, 'fr');
		await client.chat('tok', messages, '');
		await client.chat('tok', messages);
		const bodies = fetchFn.mock.calls.map(([, init]) => JSON.parse(init.body));
		expect(bodies[0]).toEqual({ messages, language: 'it' });
		expect(bodies[1]).toEqual({ messages, language: 'en' });
		for (const body of bodies.slice(2)) expect(body).toEqual({ messages });
	});

	it('leaves /session and /send bodies unchanged', async () => {
		const fetchFn = vi.fn().mockImplementation(async () => Response.json({ ok: true }));
		const client = createContactClient('https://bot.example', fetchFn);
		await client.createSession('t');
		await client.send('tok', summary);
		expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({ turnstileToken: 't' });
		expect(JSON.parse(fetchFn.mock.calls[1][1].body)).toEqual({ summary });
	});

	it('returns the Worker error code, or a fallback for bodies that are not JSON', async () => {
		const fetchFn = vi.fn()
			.mockResolvedValueOnce(Response.json({ error: 'rate_limited' }, { status: 429 }))
			.mockResolvedValueOnce(new Response('<html>bad gateway</html>', { status: 502 }));
		const client = createContactClient('https://bot.example', fetchFn);
		expect(await client.createSession('t')).toEqual({ ok: false, error: 'rate_limited', status: 429 });
		expect(await client.send('tok', summary)).toEqual({ ok: false, error: 'unexpected_response', status: 502 });
	});

	it('maps a network failure to network_error', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const client = createContactClient('https://bot.example', vi.fn().mockRejectedValue(new TypeError('offline')));
		expect(await client.chat('tok', [])).toEqual({ ok: false, error: 'network_error', status: 0 });
	});
});

describe('rendering', () => {
	it('escapes replies and links only http(s) URLs, without trailing punctuation', () => {
		const html = replyHTML('See https://albz.it/projects. <img src=x onerror=alert(1)>');
		expect(html).toContain('<a class="terminal-link" href="https://albz.it/projects" target="_blank" rel="noopener noreferrer">https://albz.it/projects</a>.');
		expect(html).toContain('&lt;img');
		expect(html).not.toContain('<img');
		expect(replyHTML('javascript:alert(1)')).not.toContain('<a');
	});

	it('renders the summary card escaped, in the kind field order, skipping empty fields', () => {
		const html = summaryHTML({ kind: 'job', fields: { contact: 'x@y.z', company: 'Acme & Co', role: '' } });
		expect(html).toContain('Acme &amp; Co');
		expect(html.indexOf('Acme')).toBeLessThan(html.indexOf('x@y.z'));
		expect(html).not.toContain('Role');
		expect(html).toContain('data-action="contact-send"');
		expect(summaryHTML(summary)).not.toContain('<b>');
	});

	it('accepts only known kinds with a fields object', () => {
		expect(asSummary(summary)).toEqual(summary);
		expect(asSummary({ kind: 'spam', fields: {} })).toBeNull();
		expect(asSummary({ kind: 'toString', fields: { message: 'x' } })).toBeNull();
		expect(asSummary({ kind: 'job' })).toBeNull();
		expect(asSummary(null)).toBeNull();
	});

	it('keeps only the non-empty string fields its kind allows, so the card shows all that is sent', () => {
		expect(asSummary({ kind: 'other', fields: { message: 'Hi', contact: 42, hidden: 'x', goal: 'y' } }))
			.toEqual({ kind: 'other', fields: { message: 'Hi' } });
		expect(asSummary({ kind: 'other', fields: { message: '  ' } })).toBeNull();
	});

	it('has a message for every Worker error code', () => {
		for (const code of ['rate_limited', 'invalid_session', 'conversation_too_long', 'turnstile_failed', 'model_unavailable', 'forward_failed', 'network_error']) {
			expect(errorText(code)).not.toBe(errorText('anything_else'));
		}
	});
});

describe('chat controller', () => {
	it('stays off and points to the email when the Worker is not configured', async () => {
		const view = fakeView();
		const chat = createContactChat({ view });
		await chat.start();
		expect(chat.active).toBe(false);
		expect(view.text()).toContain('mailto:me@example.com');
	});

	it('opens a session after Turnstile and switches the prompt', async () => {
		const { chat, view, client } = await startedChat();
		expect(client.createSession).toHaveBeenCalledWith('turnstile-token');
		expect(chat.active).toBe(true);
		expect(view.setChatMode).toHaveBeenCalledWith(true);
		expect(view.blocks[0].remove).toHaveBeenCalled();
	});

	it('forwards the page language with every chat turn', async () => {
		const { chat, client } = await startedChat(fakeClient(), undefined, 'it');
		chat.handleInput('ciao');
		await settle();
		chat.handleInput('ancora');
		await settle();
		expect(client.chat).toHaveBeenCalledTimes(2);
		for (const call of client.chat.mock.calls) expect(call[2]).toBe('it');
	});

	it('sends the whole history and keeps an unanswered line out of it', async () => {
		const client = fakeClient({
			chat: vi.fn()
				.mockResolvedValueOnce({ ok: true, data: { reply: 'First', summary: null } })
				.mockResolvedValueOnce({ ok: false, error: 'model_unavailable', status: 502 })
				.mockResolvedValueOnce({ ok: true, data: { reply: 'Third', summary: null } }),
		});
		const { chat } = await startedChat(client);
		chat.handleInput('one');
		await settle();
		chat.handleInput('two');
		await settle();
		chat.handleInput('three');
		await settle();
		expect(client.chat.mock.calls[2][1]).toEqual([
			{ role: 'user', content: 'one' },
			{ role: 'assistant', content: 'First' },
			{ role: 'user', content: 'three' },
		]);
		expect(chat.active).toBe(true);
	});

	it('sends the summary exactly as the Worker returned it, then closes', async () => {
		const client = fakeClient({ chat: vi.fn().mockResolvedValue({ ok: true, data: { reply: 'Ready', summary } }) });
		const { chat, view } = await startedChat(client);
		chat.handleInput('hello');
		await settle();
		await chat.send();
		expect(client.send).toHaveBeenCalledWith('tok', summary);
		expect(chat.active).toBe(false);
		expect(view.setChatMode).toHaveBeenLastCalledWith(false);
	});

	it('keeps Send disabled after a delivery failure and offers the email', async () => {
		const client = fakeClient({
			chat: vi.fn().mockResolvedValue({ ok: true, data: { reply: 'Ready', summary } }),
			send: vi.fn().mockResolvedValue({ ok: false, error: 'forward_failed', status: 502 }),
		});
		const { chat, view } = await startedChat(client);
		chat.handleInput('hello');
		await settle();
		const card = view.blocks.at(-1);
		await chat.send();
		expect(card.buttons.every((button) => button.disabled)).toBe(true);
		expect(view.text()).toContain('mailto:me@example.com');
	});

	it('retires the summary on a new message and on Edit, so a stale summary cannot be sent', async () => {
		const client = fakeClient({
			chat: vi.fn()
				.mockResolvedValueOnce({ ok: true, data: { reply: 'Ready', summary } })
				.mockResolvedValueOnce({ ok: true, data: { reply: 'What budget?', summary: null } }),
		});
		const { chat, view } = await startedChat(client);
		chat.handleInput('hello');
		await settle();
		const card = view.blocks.at(-1);
		chat.edit();
		expect(card.buttons.every((button) => button.disabled)).toBe(true);
		chat.handleInput('change the budget');
		await settle();
		await chat.send();
		expect(client.send).not.toHaveBeenCalled();
	});

	it('refuses a line while a reply is pending, without echoing it', async () => {
		let answer;
		const client = fakeClient({ chat: vi.fn(() => new Promise((resolve) => { answer = resolve; })) });
		const { chat, view } = await startedChat(client);
		expect(chat.handleInput('one')).toBe(true);
		const shown = view.blocks.length;
		expect(chat.handleInput('two')).toBe(false);
		expect(view.blocks.length).toBe(shown);
		answer({ ok: true, data: { reply: 'Hi', summary: null } });
		await settle();
		expect(chat.handleInput('two')).toBe(true);
	});

	it('drops a late reply from a chat that was closed and reopened', async () => {
		let answer;
		const client = fakeClient({ chat: vi.fn(() => new Promise((resolve) => { answer = resolve; })) });
		const { chat, view } = await startedChat(client);
		chat.handleInput('old question');
		chat.stop();
		await chat.start();
		const first = answer;
		expect(chat.handleInput('new question')).toBe(true);
		first({ ok: true, data: { reply: 'OLD REPLY', summary } });
		await settle();
		expect(view.text()).not.toContain('OLD REPLY');
		expect(chat.active).toBe(true);
	});

	it('never re-enables Send after a network failure, since the request may have arrived', async () => {
		const client = fakeClient({
			chat: vi.fn().mockResolvedValue({ ok: true, data: { reply: 'Ready', summary } }),
			send: vi.fn().mockResolvedValue({ ok: false, error: 'network_error', status: 0 }),
		});
		const { chat, view } = await startedChat(client);
		chat.handleInput('hello');
		await settle();
		const card = view.blocks.at(-1);
		await chat.send();
		await chat.send();
		expect(client.send).toHaveBeenCalledTimes(1);
		expect(card.buttons.every((button) => button.disabled)).toBe(true);
		expect(view.text()).toContain('mailto:me@example.com');
	});

	it('cancels a start still waiting on the anti-bot check', async () => {
		let solveToken;
		const view = fakeView();
		const client = fakeClient();
		/** @type {AbortSignal | undefined} */
		let signal;
		const chat = createContactChat({ siteKey: 'key', view, client, solve: (_key, _container, abortSignal) => {
			signal = abortSignal;
			return new Promise((resolve) => { solveToken = resolve; });
		} });
		const starting = chat.start();
		expect(chat.engaged).toBe(true);
		chat.stop();
		expect(signal?.aborted).toBe(true);
		expect(view.blocks[0].remove).toHaveBeenCalled();
		solveToken('late-token');
		await starting;
		expect(client.createSession).not.toHaveBeenCalled();
		expect(chat.engaged).toBe(false);
	});

	it('closes on exit words and on an expired session', async () => {
		const { chat } = await startedChat();
		chat.handleInput('exit');
		await settle();
		expect(chat.active).toBe(false);
		const expired = await startedChat(fakeClient({ chat: vi.fn().mockResolvedValue({ ok: false, error: 'invalid_session', status: 401 }) }));
		expired.chat.handleInput('hello');
		await settle();
		expect(expired.chat.active).toBe(false);
	});
});

describe('chat controller speaker', () => {
	it('labels model replies as albz-bot', async () => {
		const client = fakeClient({ chat: vi.fn().mockResolvedValue({ ok: true, data: { reply: 'Hello', summary: null } }) });
		const { chat, view } = await startedChat(client);
		expect(view.text()).toContain("I'm albz-bot");
		chat.handleInput('hi');
		await settle();
		expect(view.blocks.at(-1).html).toContain('>albz-bot</span>');
		expect(view.text()).not.toContain('>assistant<');
	});
});

describe('message mode', () => {
	const startedForm = (client = fakeClient()) => startedChat(client, 'message');

	it('still goes through Turnstile and /session, and greets as albz-bot', async () => {
		const { chat, view, client, solve } = await startedForm();
		expect(solve).toHaveBeenCalled();
		expect(client.createSession).toHaveBeenCalledWith('turnstile-token');
		expect(chat.active).toBe(true);
		expect(view.setChatMode).toHaveBeenCalledWith(true);
		expect(view.blocks.at(-1).html).toContain('>albz-bot</span>');
		expect(view.text()).toContain('no AI model reads it');
	});

	it('takes the message, then the contact, shows the card, and sends kind other without calling the model', async () => {
		const { chat, view, client } = await startedForm();
		expect(chat.handleInput('  Hello <b>Alberto</b>  ')).toBe(true);
		expect(view.text()).toContain('How can Alberto reply?');
		expect(chat.handleInput('me@example.org')).toBe(true);
		expect(view.blocks.at(-1).html).toContain('data-action="contact-send"');
		expect(view.text()).not.toContain('<b>Alberto</b>');
		await chat.send();
		expect(client.send).toHaveBeenCalledWith('tok', { kind: 'other', fields: { message: 'Hello <b>Alberto</b>', contact: 'me@example.org' } });
		expect(client.chat).not.toHaveBeenCalled();
		expect(chat.active).toBe(false);
	});

	it('ignores empty lines on the message step and skips the contact on Enter', async () => {
		const { chat, view, client } = await startedForm();
		const shown = view.blocks.length;
		expect(chat.handleInput('   ')).toBe(true);
		expect(view.blocks.length).toBe(shown);
		chat.handleInput('Just a note');
		chat.handleInput('');
		expect(view.text()).toContain('(no contact)');
		await chat.send();
		expect(client.send).toHaveBeenCalledWith('tok', { kind: 'other', fields: { message: 'Just a note' } });
		expect(client.chat).not.toHaveBeenCalled();
	});

	it('keeps the step on a message or a contact that is too long', async () => {
		const { chat, view, client } = await startedForm();
		chat.handleInput('x'.repeat(2001));
		expect(view.text()).toContain('That message is too long.');
		expect(view.text()).not.toContain('How can Alberto reply?');
		chat.handleInput('x'.repeat(2000));
		expect(view.text()).toContain('How can Alberto reply?');
		chat.handleInput('c'.repeat(301));
		expect(view.text()).toContain('That contact is too long.');
		expect(view.text()).not.toContain('data-action="contact-send"');
		chat.handleInput('c'.repeat(300));
		await chat.send();
		expect(client.send).toHaveBeenCalledWith('tok', { kind: 'other', fields: { message: 'x'.repeat(2000), contact: 'c'.repeat(300) } });
	});

	it('restarts at the message step on Edit, and the old card can no longer send', async () => {
		const { chat, view, client } = await startedForm();
		chat.handleInput('First draft');
		chat.handleInput('me@example.org');
		const card = view.blocks.at(-1);
		chat.edit();
		expect(card.buttons.every((button) => button.disabled)).toBe(true);
		expect(view.text()).toContain("Let's start over.");
		await chat.send();
		expect(client.send).not.toHaveBeenCalled();
		chat.handleInput('Second draft');
		expect(view.blocks.at(-1).html).toContain('How can Alberto reply?');
		chat.handleInput('');
		await chat.send();
		expect(client.send).toHaveBeenCalledWith('tok', { kind: 'other', fields: { message: 'Second draft' } });
		expect(client.chat).not.toHaveBeenCalled();
	});

	it('closes on an exit word in the middle of the form', async () => {
		const { chat, view, client } = await startedForm();
		chat.handleInput('Half a message');
		chat.handleInput('exit');
		expect(chat.active).toBe(false);
		expect(view.setChatMode).toHaveBeenLastCalledWith(false);
		await chat.send();
		expect(client.send).not.toHaveBeenCalled();
	});
});
