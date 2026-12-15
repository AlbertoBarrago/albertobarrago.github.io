import { t } from './i18n.js';
import { escapeHTML } from './utils.js';

/**
 * Contact assistant: the client of the albz-bot Worker (`/session`, `/chat`,
 * `/send`) plus the chat controller the terminal drives in "chat mode", either
 * talking to the model or collecting a direct message with no model involved.
 *
 * The Worker is stateless, so the conversation lives here, in page memory
 * only, and is sent whole on every turn. The model never sends anything: a
 * request reaches Alberto only when the visitor presses Send on the summary
 * card, and the outcome shown is the Worker's real answer.
 */

/** Request kinds and their fields in display order, as the Worker defines them. */
export const KIND_FIELDS = Object.freeze({
	job: ['company', 'role', 'description', 'workMode', 'location', 'contractType', 'salaryRange', 'contact'],
	collaboration: ['requester', 'goal', 'timeline', 'budget', 'contact'],
	project: ['project', 'request', 'issueUrl', 'contact'],
	other: ['message', 'contact'],
});

/** @typedef {keyof typeof KIND_FIELDS} RequestKind */
/** @typedef {{ kind: RequestKind, fields: Record<string, string> }} Summary */
/** @typedef {{ role: 'user' | 'assistant', content: string }} ChatMessage */
/** @typedef {{ ok: true, data: any } | { ok: false, error: string, status: number }} ApiResult */
/** @typedef {'en' | 'it'} ReplyLanguage */

/** Page languages the Worker accepts as a reply hint; any other value is not sent. */
const REPLY_LANGUAGES = new Set(['en', 'it']);

/** Source strings for `t()`: the label of each field and the title of each kind. */
const FIELD_LABELS = Object.freeze({
	company: 'Company', role: 'Role', description: 'Description', workMode: 'Work mode', location: 'Location',
	contractType: 'Contract', salaryRange: 'Salary', requester: 'Who', goal: 'Goal', timeline: 'Timeline',
	budget: 'Budget', project: 'Project', request: 'Request', issueUrl: 'Issue', message: 'Message', contact: 'Contact',
});
const KIND_TITLES = Object.freeze({
	job: 'Job offer', collaboration: 'Collaboration or consulting', project: 'Project request', other: 'Message for Alberto',
});

/** Session and send answer fast; a chat turn waits on the model, which can take ~40 s on a cold start. */
const REQUEST_TIMEOUT_MS = 20_000;
const CHAT_TIMEOUT_MS = 60_000;
const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const EXIT_WORDS = new Set(['exit', 'quit', 'esci']);

/**
 * Thin client of the Worker. Every failure, network included, comes back as
 * `{ ok: false, error, status }` with the Worker's error code, so the
 * controller maps one shape to a message.
 * @param {string} endpoint base URL of the Worker, without a trailing slash
 * @param {typeof fetch} [fetchFn]
 */
export function createContactClient(endpoint, fetchFn = fetch) {
	/** @param {string} path @param {unknown} body @param {string} [token] @param {number} [timeout] @returns {Promise<ApiResult>} */
	async function post(path, body, token, timeout = REQUEST_TIMEOUT_MS) {
		/** @type {Record<string, string>} */
		const headers = { 'Content-Type': 'application/json' };
		if (token) headers.Authorization = `Bearer ${token}`;
		let response;
		try {
			response = await fetchFn(`${endpoint}${path}`, {
				method: 'POST',
				headers,
				body: JSON.stringify(body),
				credentials: 'omit',
				signal: AbortSignal.timeout(timeout),
			});
		} catch (error) {
			console.warn('Contact assistant request failed', path, error);
			return { ok: false, error: 'network_error', status: 0 };
		}
		let data = null;
		try {
			data = await response.json();
		} catch {
			// A body that is not JSON (a proxy error page): the status still says what happened.
		}
		if (response.ok && data) return { ok: true, data };
		return { ok: false, error: typeof data?.error === 'string' ? data.error : 'unexpected_response', status: response.status };
	}
	return {
		/** @param {string} turnstileToken */
		createSession: (turnstileToken) => post('/session', { turnstileToken }),
		/**
		 * `language` is the page language, a hint the Worker uses when a message
		 * does not make its own language clear. Only "en" or "it" is sent; any
		 * other value leaves the field out, as the Worker would reject it.
		 * @param {string} token @param {ChatMessage[]} messages @param {string} [language]
		 */
		chat: (token, messages, language) => post(
			'/chat',
			language && REPLY_LANGUAGES.has(language) ? { messages, language } : { messages },
			token,
			CHAT_TIMEOUT_MS,
		),
		/** @param {string} token @param {Summary} summary */
		send: (token, summary) => post('/send', { summary }, token),
	};
}

/**
 * The message shown for a Worker error code, as a source string for `t()`.
 * @param {string} code
 * @returns {string}
 */
export function errorText(code) {
	switch (code) {
		case 'rate_limited': return 'Too many messages in a short time. Wait a minute and try again.';
		case 'invalid_session': return 'The session expired. Type contact to start again.';
		case 'conversation_too_long': return 'This conversation got too long for the assistant. Write to me directly:';
		case 'message_too_long': return 'That message is too long. Shorten it and try again.';
		case 'turnstile_failed': return 'The anti-bot check did not pass. Reload the page and try again.';
		case 'model_unavailable': return 'The assistant could not answer right now. Try again in a moment.';
		case 'forward_failed': return 'Your request could not be delivered, so nothing was sent. Write to me directly:';
		case 'network_error': return 'The contact service is unreachable. Check your connection and try again.';
		case 'send_unconfirmed': return 'The connection dropped before delivery was confirmed, so your request may or may not have arrived. To be sure, write to me directly:';
		default: return 'Something went wrong on the contact service. Try again in a moment.';
	}
}

/** Errors after which the chat cannot go on and closes. */
const FATAL_ERRORS = new Set(['invalid_session', 'conversation_too_long', 'turnstile_failed']);

/**
 * Escapes a model reply and turns its http(s) URLs into links. Linkifying
 * runs on the escaped text, so a URL can never carry markup into the page.
 * @param {string} text
 * @returns {string}
 */
export function replyHTML(text) {
	return escapeHTML(text).replace(/https?:\/\/[^\s<>"']+/g, (match) => {
		const url = match.replace(/[.,;:!?)]+$/, '');
		const rest = match.slice(url.length);
		return `<a class="terminal-link" href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>${rest}`;
	});
}

/**
 * The summary card with Send and Edit buttons. Every value is visitor text,
 * so every value is escaped.
 * @param {Summary} summary
 * @returns {string}
 */
export function summaryHTML(summary) {
	const rows = KIND_FIELDS[summary.kind]
		.filter((key) => summary.fields[key])
		.map((key) => `<span class="label">${t(FIELD_LABELS[/** @type {keyof typeof FIELD_LABELS} */ (key)])}</span><span>${escapeHTML(summary.fields[key])}</span>`)
		.join('\n');
	return `<div class="chat-summary">
<div class="output-title">${t(KIND_TITLES[summary.kind])}</div>
<div class="key-value">${rows}</div>
<p class="muted">${t('Pressing Send forwards this summary to Alberto on Telegram.')}</p>
<div class="output-links"><button class="inline-command chat-send" type="button" data-action="contact-send">${t('Send')}</button><button class="inline-command" type="button" data-action="contact-edit">${t('Edit')}</button></div>
</div>`;
}

/**
 * Rebuilds the Worker's summary from the fields its kind allows, keeping only
 * non-empty strings. The card renders this object and `/send` posts this same
 * object, so the visitor always sends exactly what they reviewed.
 * @param {unknown} value
 * @returns {Summary | null}
 */
export function asSummary(value) {
	if (!value || typeof value !== 'object') return null;
	const { kind, fields } = /** @type {{ kind?: unknown, fields?: unknown }} */ (value);
	if (typeof kind !== 'string' || !Object.hasOwn(KIND_FIELDS, kind) || !fields || typeof fields !== 'object') return null;
	const source = /** @type {Record<string, unknown>} */ (fields);
	/** @type {Record<string, string>} */
	const clean = {};
	for (const key of KIND_FIELDS[/** @type {RequestKind} */ (kind)]) {
		const field = Object.hasOwn(source, key) ? source[key] : undefined;
		if (typeof field === 'string' && field.trim()) clean[key] = field;
	}
	return Object.keys(clean).length ? { kind: /** @type {RequestKind} */ (kind), fields: clean } : null;
}

/** @type {Promise<any> | null} */
let turnstileScript = null;

/** Loads the Turnstile script once, on first use only: visitors who never chat never contact Cloudflare's challenge. */
function loadTurnstileScript() {
	turnstileScript ??= new Promise((resolve, reject) => {
		const script = document.createElement('script');
		script.src = TURNSTILE_SCRIPT;
		script.async = true;
		script.onload = () => resolve(/** @type {any} */ (window).turnstile);
		script.onerror = () => {
			turnstileScript = null;
			reject(new Error('Turnstile script failed to load'));
		};
		document.head.append(script);
	});
	return turnstileScript;
}

/**
 * Renders the widget into `container` and resolves with its token. Aborting
 * `signal` (the visitor left before the check ended) rejects and removes it.
 * @param {string} siteKey
 * @param {HTMLElement} container
 * @param {AbortSignal} signal
 * @returns {Promise<string>}
 */
async function solveTurnstile(siteKey, container, signal) {
	const turnstile = await loadTurnstileScript();
	signal.throwIfAborted();
	/** @type {string | undefined} */
	let widgetId;
	try {
		return await new Promise((resolve, reject) => {
			signal.addEventListener('abort', () => reject(signal.reason), { once: true });
			widgetId = turnstile.render(container, {
				sitekey: siteKey,
				action: 'contact',
				theme: 'dark',
				callback: (/** @type {string} */ token) => resolve(token),
				'error-callback': () => reject(new Error('Turnstile challenge failed')),
				'expired-callback': () => reject(new Error('Turnstile token expired')),
				'timeout-callback': () => reject(new Error('Turnstile challenge timed out')),
				'unsupported-callback': () => reject(new Error('Turnstile is not supported by this browser')),
			});
		});
	} finally {
		// The token is single use: drop the widget before its block leaves the log.
		if (widgetId !== undefined) turnstile.remove(widgetId);
	}
}

/**
 * @typedef {object} ChatView
 * @property {(html: string, className?: string) => HTMLElement} append adds a block to the log and returns it
 * @property {(active: boolean) => void} setChatMode switches the prompt between the shell and the chat
 * @property {string} fallbackEmail shown when the assistant cannot deliver
 */

/** @typedef {'chat' | 'message'} ContactMode */

/**
 * The part of a session that differs between modes: how it greets, how it
 * turns visitor lines into a summary, and what it says after Edit. The trunk
 * owns everything else (session, generation, busy, card, send, exit).
 * @typedef {object} DialogueDriver
 * @property {() => void} open shows the welcome once the session is open
 * @property {string | null} emptyLine HTML echoed for an empty line the driver accepts, or null to ignore empty lines
 * @property {(text: string) => void} take handles one visitor line, already echoed and trimmed
 * @property {() => void} edit continues after Edit retired the card
 */

/** Longest message and contact the form accepts, matching the Worker's limits. */
const MAX_MESSAGE_LENGTH = 2000;
const MAX_CONTACT_LENGTH = 300;

/** The model's name in the log: a name, so never translated. */
const BOT_NAME = 'albz-bot';

/**
 * The chat mode of the terminal. One instance per page.
 *
 * `start(mode)` opens a session in one of two modes, sharing one trunk:
 * 'chat' talks to the model through `/chat`, 'message' is a two-step form
 * (message, then contact) that never reaches the model. Both end on the same
 * summary card, and only Send on that card posts to `/send`.
 *
 * Every session (and every attempt to start one) gets a generation number. Any
 * awaited request checks it on return and drops its result when the session it
 * belonged to was closed meanwhile, so a late reply or a late `/send` can
 * never write into, or close, a session opened after it.
 *
 * `language` is the page language, passed in by the caller (rather than read
 * from i18n here) and forwarded with every `/chat` turn as a reply hint.
 * @param {{ endpoint?: string, siteKey?: string, language?: string, view: ChatView, client?: ReturnType<typeof createContactClient>, solve?: typeof solveTurnstile }} options
 */
export function createContactChat({ endpoint, siteKey, language, view, client, solve = solveTurnstile }) {
	const api = client ?? (endpoint ? createContactClient(endpoint.replace(/\/+$/, '')) : null);
	const state = {
		generation: 0,
		active: false,
		starting: false,
		busy: false,
		/** @type {string | null} */ token: null,
		/** @type {DialogueDriver | null} */ driver: null,
		/** @type {Summary | null} */ summary: null,
		/** @type {HTMLElement | null} */ card: null,
		/** Cancels a start still waiting on Turnstile or `/session`. */
		/** @type {AbortController | null} */ startAbort: null,
	};

	const fallback = () => `<a class="terminal-link" href="mailto:${view.fallbackEmail}">${view.fallbackEmail}</a>`;

	/** @param {string} html already escaped @returns {string} a line spoken by the bot */
	const botHTML = (html) => `<span class="prompt"><span class="prompt-user accent">${BOT_NAME}</span><span class="prompt-symbol">›</span></span> <span class="chat-reply">${html}</span>`;

	/** @param {string} html already escaped */
	function botLine(html) {
		view.append(botHTML(html), 'chat-line');
	}

	/** @param {string} html already escaped */
	function visitorLine(html) {
		view.append(`<span class="prompt"><span class="prompt-user">${t('you')}</span><span class="prompt-symbol">›</span></span> ${html}`, 'chat-line chat-visitor');
	}

	/** @param {string} code */
	function showError(code) {
		const withEmail = ['conversation_too_long', 'forward_failed', 'send_unconfirmed'].includes(code);
		view.append(`<span class="red">${t(errorText(code))}</span>${withEmail ? ` ${fallback()}` : ''}`, 'chat-line');
		if (FATAL_ERRORS.has(code)) stop({ quiet: true });
	}

	/**
	 * Shows the card for a summary, after `asSummary` sanitizing: the card and
	 * Send both use the returned object. Does nothing when nothing survives.
	 * @param {unknown} value
	 */
	function offer(value) {
		const summary = asSummary(value);
		if (!summary) return;
		state.summary = summary;
		state.card = view.append(summaryHTML(summary), 'chat-line');
	}

	/** Drops the current summary: its card stays in the log, but can no longer send. */
	function retireCard() {
		for (const button of state.card?.querySelectorAll('button') ?? []) button.disabled = true;
		state.card = null;
		state.summary = null;
	}

	/**
	 * Model driver: the whole history goes to `/chat` on every turn, and the
	 * Worker returns a summary when the request is complete.
	 * @returns {DialogueDriver}
	 */
	function modelDriver() {
		/** @type {ChatMessage[]} */
		let messages = [];

		/** @param {string} text */
		async function ask(text) {
			const generation = state.generation;
			state.busy = true;
			const pending = [...messages, /** @type {ChatMessage} */ ({ role: 'user', content: text })];
			const typing = view.append(`<span class="chat-typing" role="status" aria-label="${t('albz-bot is typing')}"><i></i><i></i><i></i></span>`, 'chat-line');
			const result = await /** @type {NonNullable<typeof api>} */ (api).chat(/** @type {string} */ (state.token), pending, language);
			typing.remove();
			if (generation !== state.generation) return;
			state.busy = false;
			if (!result.ok) {
				// The visitor's line was not answered: keep it out of the history so a retry does not repeat it.
				showError(result.error);
				return;
			}
			const reply = String(result.data.reply ?? '');
			messages = [...pending, { role: 'assistant', content: reply }];
			botLine(replyHTML(reply));
			offer(result.data.summary);
		}

		return {
			open() {
				view.append(`<span class="accent">${t("Hi, I'm albz-bot, Alberto's assistant. Ask me about his work, or tell me what you would like to send him: a job offer, a collaboration, a note about a project.")}</span>
<span class="muted">${t('Replies come from an AI model. Alberto receives your request only when you press Send on the summary. Type exit or press Esc to leave the chat.')}</span>`, 'chat-line');
			},
			emptyLine: null,
			take(text) { void ask(text); },
			edit() {
				view.append(`<span class="muted">${t('Tell me what to change.')}</span>`, 'chat-line');
			},
		};
	}

	/**
	 * Form driver: asks for the message, then for a way to reply (optional),
	 * then shows the card. Nothing here calls the model.
	 * @returns {DialogueDriver}
	 */
	function formDriver() {
		/** @type {'message' | 'contact'} */
		let step = 'message';
		let message = '';

		return {
			open() {
				view.append(`${botHTML(t("Write your message for Alberto. I'll ask how he can reply right after."))}
<span class="muted">${t('It reaches Alberto on Telegram only when you press Send on the summary, and no AI model reads it. Type exit or press Esc to leave.')}</span>`, 'chat-line');
			},
			get emptyLine() {
				return step === 'contact' ? `<span class="muted">${t('(no contact)')}</span>` : null;
			},
			take(text) {
				if (step === 'message') {
					if (text.length > MAX_MESSAGE_LENGTH) {
						showError('message_too_long');
						return;
					}
					message = text;
					step = 'contact';
					botLine(t('How can Alberto reply? An email or a Telegram handle, or press Enter to skip.'));
					return;
				}
				if (text.length > MAX_CONTACT_LENGTH) {
					view.append(`<span class="red">${t('That contact is too long. Keep it under 300 characters.')}</span>`, 'chat-line');
					return;
				}
				// A line typed after the card starts a new message, as a new line reopens the request in chat mode.
				step = 'message';
				offer({ kind: 'other', fields: text ? { message, contact: text } : { message } });
			},
			edit() {
				step = 'message';
				message = '';
				botLine(t("Let's start over. Write your message for Alberto."));
			},
		};
	}

	/** @param {ContactMode} [mode] */
	async function start(mode = 'chat') {
		if (state.active || state.starting) return;
		if (!api || !siteKey) {
			view.append(`<span class="muted">${t('The assistant is not available here. Write to me directly:')}</span> ${fallback()}`);
			return;
		}
		const generation = ++state.generation;
		const abort = new AbortController();
		state.starting = true;
		state.startAbort = abort;
		const widget = view.append(`<span class="muted">${t('Checking that you are not a bot…')}</span><div class="chat-turnstile"></div>`, 'chat-line');
		// A cancelled start takes its block (and the widget inside it) out of the log.
		abort.signal.addEventListener('abort', () => widget.remove(), { once: true });
		try {
			const turnstileToken = await solve(siteKey, /** @type {HTMLElement} */ (widget.querySelector('.chat-turnstile')), abort.signal);
			if (generation !== state.generation) return;
			const session = await api.createSession(turnstileToken);
			if (generation !== state.generation) return;
			widget.remove();
			if (!session.ok) {
				showError(session.error);
				return;
			}
			const driver = mode === 'message' ? formDriver() : modelDriver();
			Object.assign(state, { active: true, busy: false, token: session.data.sessionToken, driver, summary: null, card: null });
			view.setChatMode(true);
			driver.open();
		} catch (error) {
			if (generation !== state.generation) return;
			console.warn('Contact assistant could not start', error);
			widget.remove();
			view.append(`<span class="red">${t('The anti-bot check could not run. Write to me directly:')}</span> ${fallback()}`, 'chat-line');
		} finally {
			if (generation === state.generation) {
				state.starting = false;
				state.startAbort = null;
			}
		}
	}

	/**
	 * Closes the session, or cancels a start still waiting on Turnstile or `/session`.
	 * @param {{ quiet?: boolean }} [options]
	 */
	function stop({ quiet = false } = {}) {
		if (!state.active && !state.starting) return;
		const wasActive = state.active;
		state.generation++;
		state.startAbort?.abort(new Error('Contact chat start cancelled'));
		retireCard();
		Object.assign(state, { active: false, starting: false, busy: false, token: null, driver: null, startAbort: null });
		if (!wasActive) return;
		view.setChatMode(false);
		if (!quiet) view.append(`<span class="muted">${t('Chat closed.')}</span>`, 'chat-line');
	}

	/**
	 * Takes one visitor line. Returns false when the line was not accepted
	 * (the session is still starting, or a reply is pending), so the caller keeps
	 * it in the input.
	 * @param {string} rawText
	 * @returns {boolean}
	 */
	function handleInput(rawText) {
		const text = rawText.trim();
		const driver = state.driver;
		if (!state.active || !driver) return false;
		if (EXIT_WORDS.has(text.toLowerCase())) {
			visitorLine(escapeHTML(text));
			stop();
			return true;
		}
		if (state.busy) return false;
		const emptyLine = driver.emptyLine;
		if (!text && emptyLine === null) return true;
		visitorLine(text ? escapeHTML(text) : emptyLine ?? '');
		// A new line reopens the request: the previous summary may no longer be what the visitor wants.
		retireCard();
		driver.take(text);
		return true;
	}

	async function send() {
		if (!state.active || state.busy || !state.summary || !state.card) return;
		const generation = state.generation;
		const card = state.card;
		const summary = state.summary;
		state.busy = true;
		for (const button of card.querySelectorAll('button')) button.disabled = true;
		const result = await /** @type {NonNullable<typeof api>} */ (api).send(/** @type {string} */ (state.token), summary);
		if (generation !== state.generation) return;
		state.busy = false;
		if (result.ok) {
			view.append(`<span class="green">${t('Sent: your request reached Alberto on Telegram.')}</span>`, 'chat-line');
			stop();
			return;
		}
		// Only a refused request (429) is known not to have been delivered, so only then can Send be retried.
		// After a network failure the message may have arrived: a retry could deliver it twice.
		if (result.error === 'rate_limited') {
			for (const button of card.querySelectorAll('button')) button.disabled = false;
			showError(result.error);
			return;
		}
		retireCard();
		showError(result.error === 'network_error' ? 'send_unconfirmed' : result.error);
	}

	function edit() {
		if (!state.active || !state.card || !state.driver) return;
		retireCard();
		state.driver.edit();
	}

	return {
		get active() { return state.active; },
		get busy() { return state.busy; },
		/** True while a session is open or starting: input and commands belong to it. */
		get engaged() { return state.active || state.starting; },
		start,
		stop,
		handleInput,
		send,
		edit,
	};
}
