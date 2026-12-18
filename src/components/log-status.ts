import { type PropertyValues, css, html, svg } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import { BaseElement } from './base/base-element.js';
import { onDismiss } from '../utils/function.js';

export interface LogStatusBranch {
	slug: string;
	branch: string;
	label: string;
	meta: string;
	color: string;
}

export interface LogStatusEntry {
	slug?: string;
	label: string;
	title: string;
	branch: string;
	tag?: string | undefined;
	color: string;
}

export type LogStatusStep = -1 | 1;

const branchIcon = svg`<path
	fill="currentColor"
	d="M11.75 2.5a.75.75 0 100 1.5.75.75 0 000-1.5zm-2.25.75a2.25 2.25 0 113 2.122V6A2.5 2.5 0 0110 8.5H6a1 1 0 00-1 1v1.128a2.25 2.25 0 11-1.5 0V5.372a2.25 2.25 0 111.5 0v1.836A2.5 2.5 0 016 7h4a1 1 0 001-1v-.628A2.25 2.25 0 019.5 3.25zM4.25 12a.75.75 0 100 1.5.75.75 0 000-1.5zM3.5 3.25a.75.75 0 111.5 0 .75.75 0 01-1.5 0z"
/>`;
const chevronUp = svg`<path
	fill="currentColor"
	d="M3.22 10.53a.749.749 0 0 1 0-1.06l4.25-4.25a.749.749 0 0 1 1.06 0l4.25 4.25a.749.749 0 1 1-1.06 1.06L8 6.811 4.28 10.53a.749.749 0 0 1-1.06 0Z"
/>`;
const chevronDown = svg`<path
	fill="currentColor"
	d="M12.78 5.22a.749.749 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.06 0L3.22 6.28a.749.749 0 1 1 1.06-1.06L8 8.939l3.72-3.719a.749.749 0 0 1 1.06 0Z"
/>`;

@customElement('ea-log-status')
export class LogStatus extends BaseElement {
	static override styles = [
		...BaseElement.styles,
		css`
			:host {
				--status-height: 28px;
				--status-background: var(--background-secondary);

				position: fixed;
				left: 0;
				right: 0;
				bottom: 0;
				z-index: 25;
				display: block;
				padding-bottom: env(safe-area-inset-bottom);
				background: var(--status-background);
				border-top: 1px solid var(--surface-border);
				color: var(--text-secondary);
				font-family: var(--font-family-sans);
				font-size: 12px;
				line-height: 1;
				transform: translateY(calc(100% + 1px));
				visibility: hidden;
				transition:
					transform 220ms var(--ease-in),
					visibility 0s linear 220ms;
			}

			:host([visible]) {
				transform: none;
				visibility: visible;
				transition:
					transform 220ms var(--ease-out),
					visibility 0s linear 0s;
			}

			.bar {
				display: flex;
				align-items: stretch;
				height: var(--status-height);
				min-width: 0;
			}

			.item {
				display: flex;
				align-items: center;
				flex: none;
				padding: 0 8px;
				white-space: nowrap;
			}

			.branch {
				--fill: color-mix(in srgb, var(--lane) 25%, var(--status-background));
				flex: 0 1 auto;
				gap: 6px;
				width: auto;
				min-width: 0;
				overflow: hidden;
				height: var(--status-height);
				padding: 0 10px;
				background: var(--fill);
				color: var(--text-primary);
				font-family: var(--font-family-mono);
				font-size: 11px;
				transition:
					background-color var(--duration-normal) var(--ease-out),
					color var(--duration-normal) var(--ease-out),
					filter var(--duration-fast) var(--ease-out);
			}

			@supports (color: color(from red xyz-d65 x y z)) {
				.branch {
					--fill: color-mix(in srgb, var(--lane) 82%, var(--status-background));
					color: color(
						from var(--fill) xyz-d65 calc(0.95047 * clamp(0, (0.179 - y) * 100000, 1))
							clamp(0, (0.179 - y) * 100000, 1) calc(1.08883 * clamp(0, (0.179 - y) * 100000, 1))
					);
				}
			}

			.branch svg {
				width: 12px;
				height: 12px;
				flex: none;
			}

			.branch__text {
				min-width: 0;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
			}

			.branch__tag {
				font-weight: 500;
				margin-left: 6px;
			}

			.branch svg.branch__chevron {
				width: 10px;
				height: 10px;
				opacity: 0.75;
				transition: transform var(--duration-fast) var(--ease-out);
			}

			.branch svg.branch__chevron.is-open {
				transform: rotate(180deg);
			}

			.label {
				font-family: var(--font-family-mono);
				font-size: 10px;
				letter-spacing: var(--letter-spacing-wide);
				text-transform: uppercase;
				color: var(--text-muted);
				padding-left: 10px;
			}

			.title {
				flex: 1 1 auto;
				min-width: 0;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
				align-self: center;
				padding: 0 8px;
				color: var(--text-secondary);
			}

			.blame {
				font-family: var(--font-family-mono);
				font-size: 11px;
				font-style: italic;
				color: var(--text-muted);
			}

			.position {
				font-family: var(--font-family-mono);
				font-size: 11px;
				font-variant-numeric: tabular-nums;
				color: var(--text-secondary);
			}

			.controls {
				display: flex;
				align-items: center;
				flex: none;
				border-left: 1px solid var(--surface-border);
				padding-left: 8px;
				gap: 4px;
			}

			.steps {
				display: flex;
				flex: none;
				padding-right: 4px;
			}

			button {
				margin: 0;
				border: 0;
				border-radius: 0;
				background: transparent;
				cursor: pointer;
			}

			button.depth {
				position: relative;
				display: inline-flex;
				align-items: center;
				gap: 2px;
				height: 20px;
				padding: 2px;
				border: 1px solid var(--surface-border);
				border-radius: 6px;
				corner-shape: squircle;
				background: color-mix(in srgb, var(--base-background) 65%, transparent);
				font-family: var(--font-family-mono);
				font-size: 10.5px;
				color: var(--text-muted);
				transition: border-color var(--duration-fast) var(--ease-out);
			}

			button.depth:hover {
				border-color: color-mix(in srgb, var(--base-accent) 55%, var(--surface-border));
			}

			.depth__thumb {
				position: absolute;
				top: 2px;
				bottom: 2px;
				left: 0;
				width: var(--thumb-w, 0px);
				border-radius: 4px;
				corner-shape: squircle;
				background: color-mix(in srgb, var(--base-accent) 30%, var(--status-background));
				border: 1px solid color-mix(in srgb, var(--base-accent) 45%, transparent);
				transform: translateX(var(--thumb-x, 2px));
				pointer-events: none;
			}

			button.depth[data-ready] .depth__thumb {
				transition:
					transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1),
					width 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
			}

			.depth__opt {
				position: relative;
				z-index: 1;
				display: inline-flex;
				align-items: center;
				height: 100%;
				padding: 0 6px;
				border-radius: 4px;
				corner-shape: squircle;
				transition: color var(--duration-fast) var(--ease-out);
			}

			.depth__opt.is-active {
				color: var(--text-primary);
			}

			button:focus-visible {
				outline: 2px solid var(--base-accent);
				outline-offset: -3px;
			}

			.steps button:focus-visible,
			.depth:focus-visible,
			.branch:focus-visible {
				border-radius: 4px;
				corner-shape: squircle;
			}

			.branch:focus-visible {
				outline-color: currentColor;
			}

			button.branch:hover {
				filter: brightness(1.1);
			}

			.steps button {
				display: grid;
				place-items: center;
				width: var(--status-height);
				min-width: 28px;
				height: var(--status-height);
				min-height: 28px;
				padding: 0;
				color: var(--text-secondary);
				transition: background-color var(--duration-fast) var(--ease-out);
			}

			.steps button svg {
				width: 14px;
				height: 14px;
			}

			.steps button:hover:not([aria-disabled='true']) {
				background: color-mix(in srgb, var(--text-primary) 10%, transparent);
				color: var(--text-primary);
			}

			.steps button[aria-disabled='true'] {
				color: var(--text-muted);
				opacity: 0.45;
				cursor: default;
			}

			.switcher {
				position: absolute;
				left: 8px;
				bottom: calc(100% + 8px);
				min-width: 240px;
				max-width: min(300px, calc(100vw - 16px));
				max-height: min(60vh, 360px);
				overflow-y: auto;
				padding: 6px;
				background: var(--surface-background);
				border: 1px solid var(--surface-border);
				border-radius: 10px;
				corner-shape: squircle;
				box-shadow: var(--shadow-xl);
			}

			.switcher__header {
				font-family: var(--font-family-mono);
				font-size: 10px;
				text-transform: uppercase;
				letter-spacing: 0.08em;
				color: var(--text-muted);
				padding: 6px 10px 4px;
			}

			.switcher__item {
				display: flex;
				align-items: center;
				gap: 10px;
				width: 100%;
				height: auto;
				min-height: 34px;
				padding: 6px 10px;
				border-radius: 6px;
				corner-shape: squircle;
				text-align: left;
				font-family: var(--font-body);
				font-size: 13px;
				color: var(--text-secondary);
				transition:
					background-color var(--duration-fast) var(--ease-out),
					color var(--duration-fast) var(--ease-out);
			}

			.switcher__item.is-active {
				color: var(--text-primary);
				font-weight: 600;
				background: color-mix(in srgb, var(--item-color) 10%, transparent);
			}

			.switcher__item:hover,
			.switcher__item:focus-visible {
				background: color-mix(in srgb, var(--item-color) 14%, transparent);
				color: var(--text-primary);
			}

			.switcher__dot {
				width: 7px;
				height: 7px;
				border-radius: 50%;
				background: var(--item-color);
				flex: none;
			}

			.switcher__meta {
				margin-left: auto;
				font-family: var(--font-family-mono);
				font-size: 10px;
				color: var(--text-muted);
			}

			@media (max-width: 63.999rem) {
				.blame {
					display: none;
				}
			}

			@media (max-width: 47.999rem) {
				:host {
					--status-height: 44px;
				}

				button.depth {
					min-height: 36px;
					height: 36px;
				}

				.label {
					padding-left: 8px;
				}

				.title {
					padding: 0 6px;
				}
			}

			@media (max-width: 35.999rem) {
				.title {
					display: none;
				}

				.controls {
					margin-left: auto;
				}
			}

			@media (max-width: 29.999rem) {
				.label,
				.position {
					display: none;
				}

				.controls {
					padding-left: 6px;
					gap: 2px;
				}

				.depth__opt {
					padding: 0 5px;
				}

				.steps button {
					width: 34px;
				}
			}

			@media (prefers-reduced-motion: reduce) {
				:host,
				:host([visible]),
				.branch,
				.branch svg.branch__chevron,
				.depth,
				.depth__thumb,
				button.depth[data-ready] .depth__thumb,
				.depth__opt,
				.steps button,
				.switcher__item {
					transition: none;
				}
			}

			@media print {
				:host {
					display: none;
				}
			}
		`,
	];

	@property({ attribute: false })
	entry: LogStatusEntry | undefined;

	@property()
	blame = '';

	@property({ type: Number })
	index = 0;

	@property({ type: Number })
	total = 0;

	@property({ type: Boolean })
	showAll = false;

	@property({ type: Number })
	hiddenCount = 0;

	@property({ type: Boolean, reflect: true })
	visible = false;

	@property({ attribute: false })
	step: ((direction: LogStatusStep) => void) | undefined;

	@property({ attribute: false })
	branches: LogStatusBranch[] = [];

	@property({ attribute: false })
	jump: ((slug: string) => void) | undefined;

	@state()
	private _announcement = '';

	@state()
	private _menuOpen = false;

	private _dismissCleanup: (() => void) | undefined;
	private _depthObserver: ResizeObserver | undefined;
	private _depthReadyFrame = 0;

	override disconnectedCallback(): void {
		cancelAnimationFrame(this._depthReadyFrame);
		this._depthReadyFrame = 0;
		this._depthObserver?.disconnect();
		this._depthObserver = undefined;
		this._dismissCleanup?.();
		this._dismissCleanup = undefined;
		super.disconnectedCallback();
	}

	protected override firstUpdated(): void {
		const depth = this.renderRoot.querySelector<HTMLButtonElement>('button.depth');
		if (depth) {
			this.syncDepthThumb();
			this._depthObserver = new ResizeObserver(() => this.syncDepthThumb());
			this._depthObserver.observe(depth);
			this._depthReadyFrame = requestAnimationFrame(() => {
				this._depthReadyFrame = 0;
				depth.setAttribute('data-ready', '');
			});
		}
	}

	private syncDepthThumb(): void {
		const depth = this.renderRoot.querySelector<HTMLButtonElement>('button.depth');
		const active = depth?.querySelector<HTMLElement>('.depth__opt.is-active');
		if (!depth || !active || active.offsetWidth === 0) return;
		depth.style.setProperty('--thumb-x', `${active.offsetLeft}px`);
		depth.style.setProperty('--thumb-w', `${active.offsetWidth}px`);
	}

	protected override willUpdate(changed: PropertyValues): void {
		if (changed.has('visible') && !this.visible) {
			this._menuOpen = false;
		}
	}

	protected override updated(changed: PropertyValues): void {
		if (changed.has('showAll') || changed.has('visible')) {
			this.syncDepthThumb();
		}
		if (changed.has('_menuOpen')) {
			if (this._menuOpen && !this._dismissCleanup) {
				this._dismissCleanup = onDismiss(this, reason => {
					this._menuOpen = false;
					if (reason === 'escape') {
						this.renderRoot
							.querySelector<HTMLButtonElement>('button.branch')
							?.focus({ preventScroll: true });
					}
				});
			} else if (!this._menuOpen && this._dismissCleanup) {
				this._dismissCleanup();
				this._dismissCleanup = undefined;
			}
		}
	}

	announce(text: string): void {
		this._announcement = text;
	}

	private onStep(direction: LogStatusStep, disabled: boolean): void {
		if (disabled) return;
		this.step?.(direction);
	}

	private toggleMenu = (): void => {
		if (!this.branches.length) return;
		this._menuOpen = !this._menuOpen;
		if (this._menuOpen) {
			void this.updateComplete.then(() => {
				if (!this.isConnected || !this._menuOpen) return;
				const target =
					this.renderRoot.querySelector<HTMLButtonElement>('.switcher__item.is-active') ??
					this.renderRoot.querySelector<HTMLButtonElement>('.switcher__item');
				target?.focus();
			});
		}
	};

	private onMenuKeyDown = (event: KeyboardEvent): void => {
		const items = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('.switcher__item')];
		if (!items.length) return;

		if (event.key === 'Tab') {
			this._menuOpen = false;
			this.renderRoot.querySelector<HTMLButtonElement>('button.branch')?.focus({ preventScroll: true });
			return;
		}

		const active = this.shadowRoot?.activeElement;
		const currentIndex = active instanceof HTMLButtonElement ? items.indexOf(active) : -1;
		let nextIndex = -1;

		if (event.key === 'ArrowDown') {
			nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
		} else if (event.key === 'ArrowUp') {
			nextIndex = currentIndex < 0 ? items.length - 1 : (currentIndex - 1 + items.length) % items.length;
		} else if (event.key === 'Home') {
			nextIndex = 0;
		} else if (event.key === 'End') {
			nextIndex = items.length - 1;
		}

		if (nextIndex >= 0) {
			event.preventDefault();
			items[nextIndex]?.focus();
		}
	};

	private selectBranch(item: LogStatusBranch): void {
		this._menuOpen = false;
		this.renderRoot.querySelector<HTMLButtonElement>('button.branch')?.focus({ preventScroll: true });
		this.jump?.(item.slug);
	}

	private toggleDepth = (): void => {
		this.dispatchEvent(new CustomEvent('toggle-depth', { bubbles: true, composed: true }));
	};

	override render() {
		const entry = this.entry;
		const newestDisabled = this.index <= 0;
		const oldestDisabled = this.index >= this.total - 1;
		const activeSlug =
			(entry?.slug && this.branches.find(item => item.slug === entry.slug)?.slug) ??
			this.branches.find(item => item.branch === entry?.branch)?.slug;

		return html`${
				this._menuOpen && this.branches.length > 0
					? html`<div
							class="switcher"
							role="menu"
							aria-label="Jump to a chapter"
							@keydown=${this.onMenuKeyDown}
						>
							<div class="switcher__header">Jump to chapter</div>
							${this.branches.map(item => {
								const isActive = item.slug === activeSlug;
								return html`
									<button
										type="button"
										role="menuitem"
										class="switcher__item ${isActive ? 'is-active' : ''}"
										style=${styleMap({ '--item-color': item.color })}
										@click=${() => this.selectBranch(item)}
									>
										<span class="switcher__dot" aria-hidden="true"></span>
										<span class="switcher__label">${item.label}</span>
										<span class="switcher__meta">${item.meta}</span>
									</button>
								`;
							})}
						</div>`
					: null
			}
			<div
				class="bar"
				role="region"
				aria-label="Career log status"
				?inert=${!this.visible}
				style=${styleMap({ '--lane': entry?.color ?? 'var(--base-accent)' })}
			>
				<button
					type="button"
					class="item branch"
					aria-haspopup="menu"
					aria-expanded=${this._menuOpen ? 'true' : 'false'}
					aria-label="Switch branch or chapter"
					title="Jump to a branch"
					@click=${this.toggleMenu}
				>
					<svg viewBox="0 0 16 16" aria-hidden="true">${branchIcon}</svg
					><span class="branch__text"
						>${entry?.branch ?? ''}${
							entry?.tag ? html`<span class="branch__tag">· ${entry.tag}</span>` : null
						}</span
					><svg
						class="branch__chevron ${this._menuOpen ? 'is-open' : ''}"
						viewBox="0 0 16 16"
						aria-hidden="true"
					>
						${chevronUp}
					</svg>
				</button>
				<span class="item label" aria-hidden="true">${entry?.label ?? ''}</span>
				<span class="title" aria-hidden="true">${entry?.title ?? ''}</span>
				${this.blame ? html`<span class="item blame" aria-hidden="true">${this.blame}</span>` : null}
				<div class="controls">
					<button
						type="button"
						class="depth"
						aria-label="Show all commits"
						aria-pressed=${this.showAll ? 'true' : 'false'}
						title=${this.hiddenCount > 0 ? `Toggle between highlights and all commits (+${this.hiddenCount} more)` : 'Toggle between highlights and all commits'}
						@click=${this.toggleDepth}
					>
						<span class="depth__thumb" aria-hidden="true"></span>
						<span class="depth__opt ${!this.showAll ? 'is-active' : ''}" aria-hidden="true"
							>Highlights</span
						>
						<span class="depth__opt ${this.showAll ? 'is-active' : ''}" aria-hidden="true">All</span>
					</button>
					<span class="item position" aria-hidden="true">${this.index + 1} of ${this.total}</span>
					<span class="steps">
						<button
							type="button"
							aria-label="Newer entry"
							title="Newer entry (↑ or k)"
							aria-disabled=${newestDisabled ? 'true' : 'false'}
							@click=${() => this.onStep(-1, newestDisabled)}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true">${chevronUp}</svg>
						</button>
						<button
							type="button"
							aria-label="Older entry"
							title="Older entry (↓ or j)"
							aria-disabled=${oldestDisabled ? 'true' : 'false'}
							@click=${() => this.onStep(1, oldestDisabled)}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true">${chevronDown}</svg>
						</button>
					</span>
				</div>
				<span class="sr-only" aria-live="polite">${this._announcement}</span>
			</div>`;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'ea-log-status': LogStatus;
	}
}
