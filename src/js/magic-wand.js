/**
 * Magic wand cursor: terminal glyphs that spark off the pointer and fade out,
 * plus a soft glow that lights the page background where the wand passes.
 *
 * Two layers, on purpose: the glow is a fixed div under the terminal output
 * (it tints the background, never the text), the sparks are a canvas above the
 * output and below the CRT overlay, so the scanlines run over them too.
 *
 * The animation loop only runs while there is something to draw: once every
 * spark has faded and the glow has caught up with the pointer, it stops.
 */

/**
 * @typedef {{ x: number, y: number, vx: number, vy: number, life: number,
 *   maxLife: number, glyph: string, color: string, size: number, spin: number,
 *   angle: number }} Spark
 */

export const MAX_SPARKS = 50;
export const WAND_STORAGE_KEY = 'albz:magic-wand';
/** Pointer travel, in px, for each spark. */
export const SPARK_SPACING = 36;

const GLYPHS = Object.freeze(['*', '+', '·', '✦', '✧', '⋆', 'λ', '{', '}', '0', '1', '~']);
const COLOR_TOKENS = Object.freeze(['--cyan', '--purple', '--yellow', '--green', '--blue']);
/** Downward pull in px/s², light enough to read as drifting dust. */
const GRAVITY = 260;
/** Fraction of the distance the glow closes per 60fps frame. */
const GLOW_FOLLOW = 0.16;
/** Idle time before the glow fades out, in ms. */
const GLOW_IDLE_MS = 1400;

/**
 * Adds sparks for one pointer movement and drops the oldest past MAX_SPARKS.
 *
 * Density follows the distance travelled, not the event rate: a mouse reports
 * every few pixels, so `travel` carries the distance not yet spent on a spark
 * across moves, and one spark is spent every SPARK_SPACING pixels.
 * @param {Spark[]} sparks mutated in place
 * @param {{ x: number, y: number, dx: number, dy: number, travel: number }} motion
 *   travel: leftover distance from the previous moves, in px
 * @param {readonly string[]} colors
 * @param {() => number} [random]
 * @returns {number} the distance left over for the next move
 */
export function spawnSparks(sparks, { x, y, dx, dy, travel }, colors, random = Math.random) {
	const total = travel + Math.hypot(dx, dy);
	const count = Math.min(2, Math.floor(total / SPARK_SPACING));
	// Past the per-move cap the extra distance is dropped, not saved for later bursts.
	const leftover = count === 2 ? 0 : total - count * SPARK_SPACING;
	for (let index = 0; index < count; index++) {
		const life = 0.8 + random() * 0.8;
		sparks.push({
			x: x + (random() - 0.5) * 8,
			y: y + (random() - 0.5) * 8,
			// Sparks fly off against the motion, like dust shaken from a wand.
			vx: -dx * 2 + (random() - 0.5) * 120,
			vy: -dy * 2 + (random() - 0.5) * 120 - 40,
			life,
			maxLife: life,
			glyph: GLYPHS[Math.floor(random() * GLYPHS.length)],
			color: colors[Math.floor(random() * colors.length)] ?? '#5eead4',
			size: 13 + random() * 10,
			spin: (random() - 0.5) * 6,
			angle: random() * Math.PI * 2,
		});
	}
	if (sparks.length > MAX_SPARKS) sparks.splice(0, sparks.length - MAX_SPARKS);
	return leftover;
}

/**
 * Advances every spark by dt seconds and removes the ones that faded out.
 * @param {Spark[]} sparks mutated in place
 * @param {number} dt seconds
 * @returns {Spark[]}
 */
export function stepSparks(sparks, dt) {
	let kept = 0;
	for (const spark of sparks) {
		spark.life -= dt;
		if (spark.life <= 0) continue;
		spark.vx *= 1 - Math.min(1, 2.2 * dt);
		spark.vy = spark.vy * (1 - Math.min(1, 2.2 * dt)) + GRAVITY * dt;
		spark.x += spark.vx * dt;
		spark.y += spark.vy * dt;
		spark.angle += spark.spin * dt;
		sparks[kept++] = spark;
	}
	sparks.length = kept;
	return sparks;
}

/**
 * The stored preference: the wand is on unless the visitor turned it off.
 * @param {Pick<Storage, 'getItem'> | undefined} storage
 * @returns {boolean}
 */
export function readWandPreference(storage) {
	try {
		return storage?.getItem(WAND_STORAGE_KEY) !== 'off';
	} catch (error) {
		// Storage can throw (privacy modes, blocked cookies): fall back to the default.
		console.warn('magic wand: cannot read preference', error);
		return true;
	}
}

/**
 * @param {Pick<Storage, 'setItem'> | undefined} storage
 * @param {boolean} enabled
 */
export function writeWandPreference(storage, enabled) {
	try {
		storage?.setItem(WAND_STORAGE_KEY, enabled ? 'on' : 'off');
	} catch (error) {
		console.warn('magic wand: cannot save preference', error);
	}
}

/**
 * Whether this device should get the effect at all: a fine pointer (mouse or
 * trackpad) and no reduced-motion request.
 * @returns {boolean}
 */
export function wandSupported() {
	return typeof window.matchMedia === 'function'
		&& window.matchMedia('(pointer: fine)').matches
		&& !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * @typedef {{ readonly enabled: boolean, readonly supported: boolean,
 *   setEnabled: (enabled: boolean) => void }} MagicWand
 */

/**
 * Mounts the wand layers and starts listening when enabled.
 * @param {{ shouldPause?: () => boolean, enabled?: boolean }} [options]
 *   shouldPause: true while another full-screen canvas (a game) owns the screen.
 * @returns {MagicWand}
 */
export function createMagicWand({ shouldPause = () => false, enabled: startEnabled = true } = {}) {
	const supported = wandSupported();
	let enabled = false;
	/** @type {Spark[]} */
	const sparks = [];
	/** @type {string[]} */
	let colors = [];
	let fontFamily = 'monospace';
	/** @type {HTMLCanvasElement | null} */
	let canvas = null;
	/** @type {CanvasRenderingContext2D | null} */
	let context = null;
	/** @type {HTMLDivElement | null} */
	let glow = null;
	let frame = 0;
	let lastTime = 0;
	let lastIdleTimer = 0;
	const pointer = { x: 0, y: 0, seen: false };
	let travel = 0;
	const glowPosition = { x: 0, y: 0 };

	function resize() {
		if (!canvas || !context) return;
		const ratio = window.devicePixelRatio || 1;
		canvas.width = Math.round(window.innerWidth * ratio);
		canvas.height = Math.round(window.innerHeight * ratio);
		context.setTransform(ratio, 0, 0, ratio, 0, 0);
	}

	function mount() {
		const styles = getComputedStyle(document.documentElement);
		colors = COLOR_TOKENS.map((token) => styles.getPropertyValue(token).trim()).filter(Boolean);
		fontFamily = styles.getPropertyValue('--font-mono').trim() || fontFamily;
		glow = document.createElement('div');
		glow.className = 'magic-wand-glow';
		glow.setAttribute('aria-hidden', 'true');
		canvas = document.createElement('canvas');
		canvas.className = 'magic-wand';
		canvas.setAttribute('aria-hidden', 'true');
		context = canvas.getContext('2d');
		document.body.prepend(glow);
		document.body.append(canvas);
		resize();
	}

	function unmount() {
		cancelAnimationFrame(frame);
		frame = 0;
		window.clearTimeout(lastIdleTimer);
		sparks.length = 0;
		glow?.remove();
		canvas?.remove();
		glow = null;
		canvas = null;
		context = null;
	}

	/** @param {PointerEvent} event */
	function onPointerMove(event) {
		if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
		if (shouldPause()) return;
		const { clientX: x, clientY: y } = event;
		if (!pointer.seen) {
			glowPosition.x = x;
			glowPosition.y = y;
			pointer.seen = true;
		} else {
			travel = spawnSparks(sparks, { x, y, dx: x - pointer.x, dy: y - pointer.y, travel }, colors);
		}
		pointer.x = x;
		pointer.y = y;
		glow?.classList.add('is-active');
		window.clearTimeout(lastIdleTimer);
		lastIdleTimer = window.setTimeout(() => glow?.classList.remove('is-active'), GLOW_IDLE_MS);
		if (!frame) {
			lastTime = performance.now();
			frame = requestAnimationFrame(tick);
		}
	}

	function onPointerLeave() {
		glow?.classList.remove('is-active');
		pointer.seen = false;
	}

	/** @param {number} now */
	function tick(now) {
		if (!context || !canvas || !glow) return;
		// Clamp dt so a background tab coming back does not teleport the sparks.
		const dt = Math.min(0.05, (now - lastTime) / 1000);
		lastTime = now;
		stepSparks(sparks, dt);

		const follow = 1 - Math.pow(1 - GLOW_FOLLOW, dt * 60);
		glowPosition.x += (pointer.x - glowPosition.x) * follow;
		glowPosition.y += (pointer.y - glowPosition.y) * follow;
		glow.style.setProperty('--wand-x', `${glowPosition.x.toFixed(1)}px`);
		glow.style.setProperty('--wand-y', `${glowPosition.y.toFixed(1)}px`);

		context.clearRect(0, 0, window.innerWidth, window.innerHeight);
		context.textAlign = 'center';
		context.textBaseline = 'middle';
		for (const spark of sparks) {
			const fade = spark.life / spark.maxLife;
			context.save();
			context.globalAlpha = fade;
			context.translate(spark.x, spark.y);
			context.rotate(spark.angle);
			context.fillStyle = spark.color;
			context.shadowColor = spark.color;
			context.shadowBlur = 12 * fade;
			context.font = `${(spark.size * (0.6 + 0.4 * fade)).toFixed(1)}px ${fontFamily}`;
			context.fillText(spark.glyph, 0, 0);
			context.restore();
		}

		const glowSettled = Math.abs(pointer.x - glowPosition.x) < 0.5 && Math.abs(pointer.y - glowPosition.y) < 0.5;
		frame = sparks.length || !glowSettled ? requestAnimationFrame(tick) : 0;
	}

	/** @param {boolean} next */
	function setEnabled(next) {
		const active = next && supported;
		if (active === enabled) return;
		enabled = active;
		if (active) {
			mount();
			window.addEventListener('pointermove', onPointerMove, { passive: true });
			document.documentElement.addEventListener('pointerleave', onPointerLeave);
			window.addEventListener('resize', resize);
		} else {
			window.removeEventListener('pointermove', onPointerMove);
			document.documentElement.removeEventListener('pointerleave', onPointerLeave);
			window.removeEventListener('resize', resize);
			unmount();
		}
	}

	setEnabled(startEnabled);
	return {
		get enabled() { return enabled; },
		supported,
		setEnabled,
	};
}
