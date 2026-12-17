import { type PropertyValues, css, html } from 'lit';
import { customElement, query, state } from 'lit/decorators.js';
import { BaseElement } from './base/base-element.js';
import { type Palette, palettes } from '../data/site.js';
import { onDismiss, onMediaQuery } from '../utils/function.js';

interface ThemeConfig {
	mode: 'dark' | 'light';
	palette: Palette;
}

interface PaletteMeta {
	label: string;
	darkBg: string;
	darkAccent: string;
	lightBg: string;
	lightAccent: string;
}

const paletteMeta: Record<Palette, PaletteMeta> = {
	purple: { label: 'Amethyst', darkBg: '#120024', darkAccent: '#c084d6', lightBg: '#fdfcff', lightAccent: '#8b2a9b' },
	ocean: { label: 'Ocean', darkBg: '#0f172a', darkAccent: '#38bdf8', lightBg: '#f8fafc', lightAccent: '#0369a1' },
	forest: { label: 'Forest', darkBg: '#022c22', darkAccent: '#34d399', lightBg: '#f0fdf4', lightAccent: '#04734f' },
	sunset: { label: 'Sunset', darkBg: '#1c0e09', darkAccent: '#fb923c', lightBg: '#fffbeb', lightAccent: '#a63a08' },
	mono: { label: 'Mono', darkBg: '#0a0a0a', darkAccent: '#949eb3', lightBg: '#ffffff', lightAccent: '#374151' },
};

@customElement('ea-theme-toggle')
export class ThemeToggle extends BaseElement {
	@state() currentTheme: ThemeConfig = { mode: 'dark', palette: 'purple' };
	@state() open = false;
	@state() private manual = false;
	@query('.trigger') private trigger!: HTMLButtonElement;
	private systemDark = false;
	private readyFrame = 0;
	private dismissCleanup: (() => void) | undefined;

	static override styles = [
		...BaseElement.styles,
		css`
			:host {
				display: block;
				position: relative;
				font: 14px var(--font-family-sans);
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
				width: 44px;
				height: 44px;
				display: grid;
				place-items: center;
				border: 1px solid var(--line);
				background: transparent;
				border-radius: 50%;
				transition:
					background 0.2s,
					border-color 0.2s,
					box-shadow 0.2s;
			}
			.trigger:hover {
				background: var(--background-secondary);
				border-color: var(--base-accent);
				box-shadow: 0 0 16px color-mix(in srgb, var(--base-accent) 14%, transparent);
			}
			.trigger[aria-expanded='true'] {
				border-color: var(--base-accent);
				background: color-mix(in srgb, var(--base-accent) 14%, var(--base-background));
				box-shadow: 0 0 20px color-mix(in srgb, var(--base-accent) 24%, transparent);
			}
			svg {
				width: 20px;
				height: 20px;
			}
			.theme-icon {
				color: var(--base-accent);
			}
			.theme-icon .sun,
			.theme-icon .moon {
				transform-origin: 12px 12px;
			}
			:host([data-ready]) .theme-icon .sun,
			:host([data-ready]) .theme-icon .moon {
				transition:
					transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1),
					opacity 0.3s ease;
			}
			.theme-icon[data-mode='dark'] .sun {
				opacity: 0;
				transform: rotate(180deg) scale(0.65);
			}
			.theme-icon[data-mode='dark'] .moon {
				opacity: 1;
				transform: rotate(0deg);
			}
			.theme-icon[data-mode='light'] .sun {
				opacity: 1;
				transform: rotate(0deg);
			}
			.theme-icon[data-mode='light'] .moon {
				opacity: 0;
				transform: rotate(-180deg) scale(0.65);
			}
			.trigger .theme-icon {
				transition:
					transform 0.25s ease,
					color 0.25s ease;
				overflow: visible;
			}
			.trigger:hover .theme-icon,
			.trigger:focus-visible .theme-icon {
				transform: scale(1.15) rotate(-8deg);
			}

			@keyframes panel-in {
				from {
					opacity: 0;
					transform: scale(0.96) translateY(-4px);
				}
				to {
					opacity: 1;
					transform: scale(1) translateY(0);
				}
			}

			.panel {
				position: absolute;
				right: 0;
				top: 54px;
				z-index: var(--z-popover);
				width: min(300px, calc(100vw - 32px));
				border: 1px solid color-mix(in srgb, var(--base-accent) 26%, var(--line));
				background: var(--base-background);
				padding: 18px 20px 16px;
				border-radius: 14px;
				corner-shape: squircle;
				box-shadow:
					inset 0 1px 0 rgba(255, 255, 255, 0.14),
					0 20px 56px rgba(0, 0, 0, 0.36),
					0 4px 16px color-mix(in srgb, var(--base-accent) 12%, transparent);
				transform-origin: top right;
				animation: panel-in 160ms var(--ease-out, cubic-bezier(0, 0, 0.2, 1)) both;
			}
			@supports (backdrop-filter: blur(1px)) {
				.panel {
					background: color-mix(in srgb, var(--base-background) 94%, transparent);
					backdrop-filter: blur(20px) saturate(1.4);
					-webkit-backdrop-filter: blur(20px) saturate(1.4);
				}
			}
			.panel[hidden] {
				display: none;
			}
			.heading {
				display: flex;
				align-items: flex-start;
				justify-content: space-between;
				gap: 12px;
				margin-bottom: 16px;
			}
			.title-group {
				display: flex;
				flex-direction: column;
				gap: 3px;
				min-width: 0;
			}
			.heading strong {
				font-weight: 600;
				font-size: 14px;
				letter-spacing: -0.01em;
				line-height: 1.3;
			}
			.readout {
				font-family: var(--font-family-mono);
				font-size: 11px;
				letter-spacing: 0.06em;
				text-transform: uppercase;
				color: var(--text-subtle);
				line-height: 1.3;
			}
			.close {
				display: grid;
				place-items: center;
				flex-shrink: 0;
				width: 32px;
				height: 32px;
				margin: -4px -6px 0 0;
				padding: 0;
				border: 0;
				border-radius: 50%;
				background: transparent;
				color: var(--text-muted);
				transition:
					background 160ms ease,
					color 160ms ease,
					transform 180ms var(--ease-out, cubic-bezier(0, 0, 0.2, 1));
			}
			.close svg {
				width: 15px;
				height: 15px;
				transition: transform 180ms var(--ease-out, cubic-bezier(0, 0, 0.2, 1));
			}
			.close:hover,
			.close:focus-visible {
				background: color-mix(in srgb, var(--base-accent) 14%, transparent);
				color: var(--base-text);
			}
			.close:hover svg {
				transform: rotate(90deg);
			}

			.modes {
				position: relative;
				display: grid;
				grid-template-columns: 1fr 1fr;
				padding: 3px;
				border-radius: 10px;
				background: var(--surface-soft);
				border: 1px solid var(--line);
			}
			.modes::before {
				content: '';
				position: absolute;
				top: 3px;
				bottom: 3px;
				left: 3px;
				width: calc(50% - 3px);
				border-radius: 7px;
				background: color-mix(in srgb, var(--base-accent) 18%, var(--base-background));
				border: 1px solid color-mix(in srgb, var(--base-accent) 45%, var(--line));
				box-shadow: 0 2px 8px rgba(0, 0, 0, 0.16);
				transition: transform 200ms var(--ease-out, cubic-bezier(0, 0, 0.2, 1));
				pointer-events: none;
			}
			.modes[data-mode='dark']::before {
				transform: translateX(100%);
			}
			.option {
				position: relative;
				z-index: 1;
				display: inline-flex;
				align-items: center;
				justify-content: center;
				gap: 7px;
				min-height: 36px;
				border: 0;
				background: transparent;
				border-radius: 7px;
				padding: 6px 10px;
				font-size: 13px;
				font-weight: 500;
				color: var(--text-muted);
				transition: color 160ms ease;
			}
			.option svg {
				width: 15px;
				height: 15px;
				flex-shrink: 0;
			}
			.option:hover,
			.option[aria-pressed='true'] {
				color: var(--base-text);
			}
			.option[aria-pressed='true'] svg {
				color: var(--base-accent);
			}

			fieldset {
				border: 0;
				padding: 0;
				margin: 18px 0 0;
				min-width: 0;
			}
			legend {
				margin-bottom: 10px;
				font-family: var(--font-family-mono);
				font-size: 11px;
				letter-spacing: 0.08em;
				text-transform: uppercase;
				color: var(--text-subtle);
			}
			.swatches {
				display: grid;
				grid-template-columns: repeat(5, minmax(0, 1fr));
				gap: 4px;
			}
			.swatch {
				display: flex;
				flex-direction: column;
				align-items: center;
				gap: 6px;
				padding: 4px 2px;
				border: 0;
				border-radius: 10px;
				background: transparent;
				color: var(--text-muted);
				transition: color 160ms ease;
			}
			.swatch-orb {
				position: relative;
				width: 30px;
				height: 30px;
				border-radius: 50%;
				display: grid;
				place-items: center;
				box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--base-text) 22%, transparent);
				transition:
					transform 180ms var(--ease-out, cubic-bezier(0, 0, 0.2, 1)),
					box-shadow 180ms ease;
			}
			.swatch:hover .swatch-orb {
				transform: scale(1.1);
				box-shadow:
					inset 0 0 0 1px color-mix(in srgb, var(--base-text) 32%, transparent),
					0 0 14px color-mix(in srgb, var(--swatch-accent) 45%, transparent);
			}
			.swatch[aria-pressed='true'] {
				color: var(--base-text);
			}
			.swatch[aria-pressed='true'] .swatch-orb {
				box-shadow:
					inset 0 0 0 1px color-mix(in srgb, var(--base-text) 24%, transparent),
					0 0 0 2px var(--base-background),
					0 0 0 4px var(--base-accent);
			}
			.swatch-check {
				width: 16px;
				height: 16px;
				padding: 2px;
				border-radius: 50%;
				background: rgba(0, 0, 0, 0.58);
				opacity: 0;
				transform: scale(0.7);
				color: #fff;
				transition:
					opacity 150ms ease,
					transform 180ms var(--ease-out, cubic-bezier(0, 0, 0.2, 1));
			}
			.swatch[aria-pressed='true'] .swatch-check {
				opacity: 1;
				transform: scale(1);
			}
			.swatch-label {
				font-size: 10px;
				line-height: 1.2;
				letter-spacing: 0.01em;
				white-space: nowrap;
			}
			.swatch[aria-pressed='true'] .swatch-label {
				font-weight: 600;
			}

			.panel-footer {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 12px;
				margin-top: 16px;
				padding-top: 12px;
				border-top: 1px solid var(--line);
			}
			.status {
				font-family: var(--font-family-mono);
				font-size: 11px;
				letter-spacing: 0.04em;
				color: var(--text-subtle);
			}
			.reset {
				padding: 4px 10px;
				min-height: 28px;
				border: 1px solid var(--line);
				border-radius: 6px;
				background: transparent;
				font-family: var(--font-family-mono);
				font-size: 11px;
				letter-spacing: 0.04em;
				color: var(--text-muted);
				transition:
					color 160ms ease,
					border-color 160ms ease,
					background 160ms ease,
					opacity 160ms ease;
			}
			.reset:not(:disabled):hover,
			.reset:not(:disabled):focus-visible {
				color: var(--base-text);
				border-color: var(--base-accent);
				background: color-mix(in srgb, var(--base-accent) 12%, transparent);
			}
			.reset:disabled {
				opacity: 0.42;
				cursor: default;
			}

			@media (prefers-reduced-motion: reduce) {
				.theme-icon .sun,
				.theme-icon .moon,
				.trigger .theme-icon,
				.trigger,
				.panel,
				.close,
				.close svg,
				.modes::before,
				.option,
				.swatch,
				.swatch-orb,
				.swatch-check,
				.reset {
					transition: none;
					animation: none;
				}
				.trigger:hover .theme-icon,
				.trigger:focus-visible .theme-icon,
				.close:hover svg,
				.swatch:hover .swatch-orb {
					transform: none;
				}
			}
			@media (max-width: 47.999rem) {
				.panel {
					position: fixed;
					top: 76px;
					right: 16px;
					max-width: calc(100vw - 32px);
				}
			}
		`,
	];

	override firstUpdated() {
		this.readyFrame = requestAnimationFrame(() => {
			this.readyFrame = 0;
			this.setAttribute('data-ready', '');
		});
	}

	override connectedCallback() {
		super.connectedCallback();
		try {
			const raw = localStorage.getItem('themeConfig');
			if (raw !== null) {
				const saved: unknown = JSON.parse(raw);
				const savedPalette =
					saved && typeof saved === 'object' && 'palette' in saved
						? palettes.find(id => id === saved.palette)
						: undefined;
				if (
					saved &&
					typeof saved === 'object' &&
					'mode' in saved &&
					(saved.mode === 'dark' || saved.mode === 'light') &&
					savedPalette
				) {
					this.currentTheme = { mode: saved.mode, palette: savedPalette };
					this.manual = true;
				} else {
					localStorage.removeItem('themeConfig');
				}
			}
		} catch {
			/* KEEP: storage may be unavailable in restricted contexts. */
		}
		this.addDisposable(
			onMediaQuery('(prefers-color-scheme: dark)', matches => {
				this.systemDark = matches;
				if (!this.manual) {
					this.currentTheme = { ...this.currentTheme, mode: matches ? 'dark' : 'light' };
					this.apply();
				}
			}),
		);
		if (this.manual) this.apply();
		this.addDisposable(() => {
			cancelAnimationFrame(this.readyFrame);
			this.readyFrame = 0;
			this.dismissCleanup?.();
			this.dismissCleanup = undefined;
		});
	}

	protected override updated(changed: PropertyValues) {
		if (changed.has('open')) {
			if (this.open && !this.dismissCleanup) {
				this.dismissCleanup = onDismiss(
					this,
					reason => {
						this.open = false;
						if (reason === 'escape') {
							this.trigger.focus({ preventScroll: true });
						}
					},
					{ focusOut: true },
				);
			} else if (!this.open && this.dismissCleanup) {
				this.dismissCleanup();
				this.dismissCleanup = undefined;
			}
		}
	}

	private apply() {
		const { mode, palette } = this.currentTheme;
		Object.assign(document.documentElement.dataset, { theme: mode, palette });
		const bg = getComputedStyle(document.documentElement).getPropertyValue('--base-background').trim();
		if (bg) {
			for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
				meta.content = bg;
			}
		}
	}
	private select(change: Partial<ThemeConfig>) {
		this.manual = true;
		this.currentTheme = { ...this.currentTheme, ...change };
		try {
			localStorage.setItem('themeConfig', JSON.stringify(this.currentTheme));
		} catch {
			/* KEEP: storage may be unavailable in restricted contexts. */
		}
		this.apply();
	}
	private reset() {
		this.manual = false;
		this.currentTheme = { mode: this.systemDark ? 'dark' : 'light', palette: 'purple' };
		try {
			localStorage.removeItem('themeConfig');
		} catch {
			/* KEEP: storage may be unavailable in restricted contexts. */
		}
		this.apply();
		this.renderRoot.querySelector<HTMLButtonElement>('.close')?.focus({ preventScroll: true });
	}
	override render() {
		const { mode, palette } = this.currentTheme;
		const paletteLabel = paletteMeta[palette].label.toLowerCase();
		return html` <button
				type="button"
				class="trigger"
				aria-label="Customize appearance"
				aria-description=${`${mode} mode, ${paletteLabel} palette`}
				title=${`Appearance: ${mode}, ${paletteLabel}`}
				aria-expanded=${this.open}
				aria-controls="appearance"
				@click=${() => {
					this.open = !this.open;
				}}
			>
				<svg
					class="theme-icon"
					data-mode=${mode}
					viewBox="0 0 24 24"
					aria-hidden="true"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					stroke-linecap="round"
				>
					<g class="sun">
						<circle cx="12" cy="12" r="4" fill="currentColor" fill-opacity=".3" />
						<path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
					</g>
					<g class="moon">
						<path
							d="M20.7 14.1A8.6 8.6 0 0 1 9.9 3.3a8.7 8.7 0 1 0 10.8 10.8Z"
							fill="currentColor"
							fill-opacity=".3"
						/>
						<path d="M17 3v4m-2-2h4" />
					</g>
				</svg>
			</button>
			<div class="panel" id="appearance" ?hidden=${!this.open} role="region" aria-label="Appearance">
				<div class="heading">
					<div class="title-group">
						<strong>Make yourself at home.</strong>
						<span class="readout">${paletteMeta[palette].label} · ${mode}</span>
					</div>
					<button
						type="button"
						class="close"
						aria-label="Close appearance settings"
						@click=${() => {
							this.open = false;
							this.trigger.focus({ preventScroll: true });
						}}
					>
						<svg
							viewBox="0 0 16 16"
							fill="none"
							stroke="currentColor"
							stroke-width="1.6"
							stroke-linecap="round"
							aria-hidden="true"
						>
							<path d="M4 4l8 8M12 4l-8 8" />
						</svg>
					</button>
				</div>
				<div class="modes" data-mode=${mode} role="group" aria-label="Color mode">
					<button
						type="button"
						class="option"
						aria-pressed=${mode === 'light'}
						@click=${() => this.select({ mode: 'light' })}
					>
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.7"
							stroke-linecap="round"
							aria-hidden="true"
						>
							<circle cx="12" cy="12" r="4" />
							<path
								d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4M5.3 18.7l1.4-1.4m10.6-10.6 1.4-1.4"
							/>
						</svg>
						Light
					</button>
					<button
						type="button"
						class="option"
						aria-pressed=${mode === 'dark'}
						@click=${() => this.select({ mode: 'dark' })}
					>
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.7"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<path d="M20.4 14.2A8.5 8.5 0 0 1 9.8 3.6a8.6 8.6 0 1 0 10.6 10.6Z" />
						</svg>
						Dark
					</button>
				</div>
				<fieldset>
					<legend>A little color</legend>
					<div class="swatches">
						${palettes.map(id => {
							const meta = paletteMeta[id];
							const bg = mode === 'dark' ? meta.darkBg : meta.lightBg;
							const accent = mode === 'dark' ? meta.darkAccent : meta.lightAccent;
							return html`<button
								type="button"
								class="swatch"
								style=${`--swatch-accent:${accent}`}
								aria-label=${meta.label}
								title=${meta.label}
								aria-pressed=${palette === id}
								@click=${() => this.select({ palette: id })}
							>
								<span
									class="swatch-orb"
									style=${`background:linear-gradient(135deg, ${bg} 50%, ${accent} 50%)`}
									aria-hidden="true"
								>
									<svg
										class="swatch-check"
										viewBox="0 0 16 16"
										fill="none"
										stroke="currentColor"
										stroke-width="2.2"
										stroke-linecap="round"
										stroke-linejoin="round"
										aria-hidden="true"
									>
										<path d="M3.5 8.5 6.5 11.5 12.5 5" />
									</svg>
								</span>
								<span class="swatch-label" aria-hidden="true">${meta.label}</span>
							</button>`;
						})}
					</div>
				</fieldset>
				<div class="panel-footer">
					<span class="status">${this.manual ? 'Custom theme' : 'Following system'}</span>
					<button
						type="button"
						class="reset"
						aria-label="Reset to system preference"
						?disabled=${!this.manual}
						@click=${() => this.reset()}
					>
						Reset
					</button>
				</div>
			</div>`;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'ea-theme-toggle': ThemeToggle;
	}
}
