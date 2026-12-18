import { type PropertyValues, css, html, nothing } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { BaseElement } from './base/base-element.js';

interface Snowflake {
	x: number;
	y: number;
	z: number;
	radius: number;
	alpha: number;
	vy: number;
	vx: number;
	vyBoost: number;
	phase: number;
	swayAmp: number;
	swayFreq: number;
}

const STORAGE_KEY = 'ea-snow';

export function isWinterSeason(now = new Date()): boolean {
	if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('snow') === '1') {
		return true;
	}
	const month = now.getMonth();
	const day = now.getDate();
	return month === 11 || (month === 0 && day <= 5);
}

function targetFlakeCount(viewportWidth: number): number {
	return Math.min(95, Math.max(28, Math.floor(viewportWidth / 16)));
}

function createFlake(width: number, height: number): Snowflake {
	const z = 0.35 + Math.random() * 0.65;
	const radius = 1 + z * 2.1;
	return {
		x: Math.random() * width,
		y: Math.random() * height,
		z,
		radius,
		alpha: 0.14 + z * 0.36,
		vy: 18 + z * 34,
		vx: 0,
		vyBoost: 0,
		phase: Math.random() * Math.PI * 2,
		swayAmp: 10 + z * 18,
		swayFreq: 0.4 + Math.random() * 0.6,
	};
}

@customElement('ea-snow')
export class SnowOverlay extends BaseElement {
	@state() private seasonal = false;
	@state() private snowing = false;
	private canvas: HTMLCanvasElement | null = null;
	private ctx: CanvasRenderingContext2D | null = null;
	private lightMedia: MediaQueryList | null = null;
	private flakeColor = '#f2e8f7';
	private flakes: Snowflake[] = [];
	private rafId = 0;
	private width = 0;
	private height = 0;
	private dpr = 1;
	private lastTime = 0;
	private pointerX = 0;
	private pointerY = 0;
	private pointerActive = false;

	protected override get enablePrefersReducedMotionTracking(): boolean {
		return true;
	}

	static override styles = [
		...BaseElement.styles,
		css`
			:host {
				display: none;
				position: relative;
				font: 14px var(--font-family-sans);
			}
			:host([data-seasonal]) {
				display: block;
			}
			* {
				box-sizing: border-box;
			}
			button {
				font: inherit;
				color: inherit;
				cursor: pointer;
			}
			button:focus-visible {
				outline: 2px solid var(--base-accent);
				outline-offset: 4px;
			}
			.trigger {
				width: 40px;
				height: 44px;
				display: grid;
				place-items: center;
				border: 0;
				background: transparent;
				border-radius: 6px;
				corner-shape: squircle;
				color: var(--base-text);
				opacity: 0.62;
				transition:
					background 0.2s,
					color 0.2s,
					opacity 0.2s;
			}
			.trigger[aria-pressed='true'] {
				color: var(--base-text);
				opacity: 1;
			}
			.trigger:hover,
			.trigger:focus-visible {
				background: color-mix(in srgb, var(--base-accent) 12%, transparent);
				color: var(--base-accent);
				opacity: 1;
			}
			.trigger svg {
				width: 18px;
				height: 18px;
				transition: transform 0.25s ease;
			}
			.trigger:hover svg,
			.trigger:focus-visible svg {
				transform: scale(1.12) rotate(15deg);
			}
			@media (prefers-reduced-motion: reduce) {
				.trigger,
				.trigger svg {
					transition: none;
				}
				.trigger:hover svg,
				.trigger:focus-visible svg {
					transform: none;
				}
			}
		`,
	];

	override connectedCallback(): void {
		super.connectedCallback();
		if (!isWinterSeason()) {
			this.seasonal = false;
			this.removeAttribute('data-seasonal');
			return;
		}
		this.seasonal = true;
		this.setAttribute('data-seasonal', '');
		const stored = this.readStoredPreference();
		this.snowing = stored === 'on' ? true : stored === 'off' ? false : !this.prefersReducedMotion;

		const canvas = document.createElement('canvas');
		canvas.setAttribute('aria-hidden', 'true');
		canvas.style.cssText =
			'position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 60;';
		canvas.hidden = !this.snowing;
		document.body.append(canvas);
		this.canvas = canvas;

		this.lightMedia = window.matchMedia('(prefers-color-scheme: light)');
		this.updateFlakeColor();
		const onThemeChange = () => this.updateFlakeColor();
		this.lightMedia.addEventListener('change', onThemeChange);
		const themeObserver = new MutationObserver(onThemeChange);
		themeObserver.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['data-theme', 'data-palette'],
		});

		const onResize = () => this.handleResize();
		const onVisibilityChange = () => this.handleVisibilityChange();
		const onPointerMove = (event: PointerEvent) => {
			if (event.pointerType !== 'mouse' || !this.snowing) return;
			const x = event.clientX;
			const y = event.clientY;
			if (this.pointerActive) {
				const mdx = Math.max(-60, Math.min(60, x - this.pointerX));
				const mdy = Math.max(-60, Math.min(60, y - this.pointerY));
				if (mdx * mdx + mdy * mdy > 0.25) {
					const radius = 175;
					const radiusSq = radius * radius;
					for (const flake of this.flakes) {
						const drawX = flake.x + Math.sin(flake.phase) * flake.swayAmp;
						const dx = drawX - x;
						const dy = flake.y - y;
						const distSq = dx * dx + dy * dy;
						if (distSq > 0.01 && distSq < radiusSq) {
							const dist = Math.sqrt(distSq);
							const t = 1 - dist / radius;
							const falloff = t * t * (3 - 2 * t) * flake.z;
							flake.vx = Math.max(-220, Math.min(220, flake.vx + mdx * 2.2 * falloff));
							flake.vyBoost = Math.max(-160, Math.min(180, flake.vyBoost + mdy * 1.6 * falloff));
						}
					}
				}
			}
			this.pointerX = x;
			this.pointerY = y;
			this.pointerActive = true;
		};
		const onPointerClear = () => {
			this.pointerActive = false;
		};
		window.addEventListener('resize', onResize, { passive: true });
		window.addEventListener('pointermove', onPointerMove, { passive: true });
		document.documentElement.addEventListener('pointerleave', onPointerClear);
		window.addEventListener('blur', onPointerClear);
		document.addEventListener('visibilitychange', onVisibilityChange);
		this.addDisposable(() => {
			window.removeEventListener('resize', onResize);
			window.removeEventListener('pointermove', onPointerMove);
			document.documentElement.removeEventListener('pointerleave', onPointerClear);
			window.removeEventListener('blur', onPointerClear);
			document.removeEventListener('visibilitychange', onVisibilityChange);
			this.lightMedia?.removeEventListener('change', onThemeChange);
			this.lightMedia = null;
			themeObserver.disconnect();
			this.cancelLoop();
			canvas.remove();
			this.canvas = null;
			this.ctx = null;
		});
		if (this.snowing && this.hasUpdated) {
			this.start();
		}
	}

	protected override updated(changed: PropertyValues): void {
		if (!this.seasonal) return;
		if (changed.has('snowing') || changed.has('seasonal')) {
			if (this.canvas) {
				this.canvas.hidden = !this.snowing;
			}
			if (this.snowing) {
				this.start();
			} else {
				this.stop();
			}
		}
	}

	protected override onReducedMotionChange(prefersReducedMotion: boolean): void {
		if (!this.seasonal) return;
		if (prefersReducedMotion && this.readStoredPreference() !== 'on') {
			this.snowing = false;
		}
	}

	private readStoredPreference(): 'on' | 'off' | null {
		try {
			const value = localStorage.getItem(STORAGE_KEY);
			return value === 'on' || value === 'off' ? value : null;
		} catch {
			/* KEEP: storage may be unavailable in restricted contexts. */
			return null;
		}
	}

	private writeStoredPreference(value: 'on' | 'off'): void {
		try {
			localStorage.setItem(STORAGE_KEY, value);
		} catch {
			/* KEEP: storage may be unavailable in restricted contexts. */
		}
	}

	private toggle(): void {
		this.snowing = !this.snowing;
		this.writeStoredPreference(this.snowing ? 'on' : 'off');
	}

	private start(): void {
		if (!this.canvas) return;
		if (!this.ctx) {
			this.ctx = this.canvas.getContext('2d');
		}
		if (!this.ctx) return;
		this.updateFlakeColor();
		this.syncDimensions();
		this.rebalanceFlakes();
		if (!document.hidden && this.rafId === 0) {
			this.lastTime = 0;
			this.rafId = requestAnimationFrame(this.tick);
		}
	}

	private stop(): void {
		this.cancelLoop();
		this.lastTime = 0;
		if (this.ctx && this.width > 0 && this.height > 0) {
			this.ctx.clearRect(0, 0, this.width, this.height);
		}
	}

	private cancelLoop(): void {
		if (this.rafId !== 0) {
			cancelAnimationFrame(this.rafId);
			this.rafId = 0;
		}
	}

	private syncDimensions(): void {
		if (!this.canvas) return;
		this.width = window.innerWidth;
		this.height = window.innerHeight;
		this.dpr = Math.min(window.devicePixelRatio || 1, 2);
		this.canvas.width = Math.round(this.width * this.dpr);
		this.canvas.height = Math.round(this.height * this.dpr);
		this.ctx?.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
	}

	private rebalanceFlakes(): void {
		const target = targetFlakeCount(this.width);
		while (this.flakes.length < target) {
			this.flakes.push(createFlake(this.width, this.height));
		}
		if (this.flakes.length > target) {
			this.flakes.length = target;
		}
		for (const flake of this.flakes) {
			if (flake.x > this.width) {
				flake.x = this.width > 0 ? flake.x % this.width : 0;
			}
		}
	}

	private handleResize(): void {
		if (!this.snowing) return;
		this.syncDimensions();
		this.rebalanceFlakes();
	}

	private handleVisibilityChange(): void {
		if (document.hidden) {
			this.cancelLoop();
			this.lastTime = 0;
		} else if (this.snowing && this.rafId === 0) {
			this.lastTime = 0;
			this.rafId = requestAnimationFrame(this.tick);
		}
	}

	private updateFlakeColor(): void {
		const theme = document.documentElement.dataset.theme;
		const isLight = theme === 'light' || (theme !== 'dark' && (this.lightMedia?.matches ?? false));
		const styles = getComputedStyle(document.documentElement);
		const token = styles.getPropertyValue(isLight ? '--base-accent' : '--base-text').trim();
		this.flakeColor = token || (isLight ? '#6f428a' : '#f2e8f7');
	}

	private tick = (timestamp: number): void => {
		this.rafId = 0;
		if (!this.snowing || !this.ctx || document.hidden) return;

		const dt = this.lastTime > 0 ? Math.min((timestamp - this.lastTime) / 1000, 0.1) : 0;
		this.lastTime = timestamp;

		this.ctx.clearRect(0, 0, this.width, this.height);
		this.ctx.fillStyle = this.flakeColor;

		const damping = Math.exp(-1.5 * dt);

		for (const flake of this.flakes) {
			flake.vx *= damping;
			flake.vyBoost *= damping;
			flake.x += flake.vx * dt;
			flake.y += (flake.vy + flake.vyBoost) * dt;
			flake.phase += flake.swayFreq * dt;

			if (flake.x < -flake.swayAmp) {
				flake.x = this.width + flake.swayAmp;
			} else if (flake.x > this.width + flake.swayAmp) {
				flake.x = -flake.swayAmp;
			}
			if (flake.y - flake.radius > this.height) {
				flake.y = -flake.radius - Math.random() * 12;
				flake.x = Math.random() * this.width;
				flake.vx = 0;
				flake.vyBoost = 0;
			}

			const nextX = flake.x + Math.sin(flake.phase) * flake.swayAmp;
			this.ctx.globalAlpha = flake.alpha;
			this.ctx.beginPath();
			this.ctx.arc(nextX, flake.y, flake.radius, 0, Math.PI * 2);
			this.ctx.fill();
		}

		this.ctx.globalAlpha = 1;
		this.rafId = requestAnimationFrame(this.tick);
	};

	override render() {
		if (!this.seasonal) return nothing;
		return html`
			<button
				type="button"
				class="trigger"
				aria-label="Toggle snowfall"
				aria-pressed=${this.snowing ? 'true' : 'false'}
				title=${this.snowing ? 'Turn off snow' : 'Turn on snow'}
				@click=${() => this.toggle()}
			>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d="M12 2.5v19M9.2 5.3 12 8l2.8-2.7M9.2 18.7 12 16l2.8 2.7" />
					<path d="M12 2.5v19M9.2 5.3 12 8l2.8-2.7M9.2 18.7 12 16l2.8 2.7" transform="rotate(60 12 12)" />
					<path d="M12 2.5v19M9.2 5.3 12 8l2.8-2.7M9.2 18.7 12 16l2.8 2.7" transform="rotate(120 12 12)" />
				</svg>
			</button>
		`;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'ea-snow': SnowOverlay;
	}
}
