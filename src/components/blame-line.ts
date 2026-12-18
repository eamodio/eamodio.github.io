import { type PropertyValues, html, css, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { BaseElement } from './base/base-element.js';
import { elapsedSince, onDismiss } from '../utils/function.js';

@customElement('ea-blame')
export class BlameLine extends BaseElement {
	static override styles = [
		...BaseElement.styles,
		css`
			:host {
				display: inline-flex;
				align-items: center;
				contain: layout style;
			}

			.blame {
				position: relative;
				display: inline-flex;
				align-items: center;
				margin: 0;
				font-family: var(--font-family-mono);
				font-size: 11.5px;
				font-style: italic;
				color: var(--text-muted);
			}

			.blame > span,
			.blame__trigger {
				opacity: 0.88;
				transition:
					opacity var(--duration-fast) var(--ease-out),
					color var(--duration-fast) var(--ease-out);
			}

			.blame__trigger {
				display: inline-flex;
				flex-wrap: wrap;
				align-items: center;
				column-gap: 0.35em;
				text-align: left;
				background: none;
				border: none;
				padding: 0;
				margin: 0;
				font: inherit;
				color: inherit;
				cursor: pointer;
				border-radius: var(--border-radius);
				corner-shape: squircle;
			}

			.blame__icon {
				width: 13px;
				height: 13px;
				color: var(--base-accent);
				margin-right: 0.15em;
				flex-shrink: 0;
			}

			.blame__trigger-avatar {
				width: 16px;
				height: 16px;
				border-radius: 50%;
				object-fit: cover;
				margin-right: 0.15em;
				border: 1px solid color-mix(in srgb, var(--base-accent) 40%, var(--line));
				background: var(--base-background);
				flex-shrink: 0;
			}

			.blame__date {
				font-style: normal;
				font-size: 10px;
				line-height: 1.4;
				padding: 1px 6px;
				border-radius: 4px;
				corner-shape: squircle;
				background: color-mix(in srgb, var(--base-text) 8%, transparent);
				color: var(--text-muted);
				margin-inline: 0.25em 0.35em;
			}

			.blame__message {
				border-bottom: 1px dotted color-mix(in srgb, var(--base-accent) 45%, transparent);
				padding-bottom: 1px;
				transition: border-color var(--duration-fast) var(--ease-out);
			}

			.blame__trigger > * {
				flex: 0 0 auto;
			}

			.blame__trigger:hover,
			.blame__trigger:focus-visible,
			.blame__trigger[aria-expanded='true'] {
				opacity: 1;
				color: var(--text-primary);
			}

			.blame__trigger:focus-visible {
				outline: 2px solid var(--base-accent);
				outline-offset: 3px;
			}

			@media (pointer: coarse) {
				.blame__trigger {
					min-height: 44px;
					padding-block: 6px;
				}
			}

			.blame__trigger:hover .blame__message,
			.blame__trigger:focus-visible .blame__message,
			.blame__trigger[aria-expanded='true'] .blame__message {
				border-color: var(--base-accent);
			}

			.blame__card {
				position: absolute;
				top: 100%;
				left: 0;
				margin-top: var(--spacing-xs);
				z-index: var(--z-popover);
				width: max-content;
				max-width: min(25rem, calc(100vw - 2 * var(--spacing-lg)));
				box-sizing: border-box;
				font-family: var(--font-body);
				font-style: normal;
				background: var(--surface-background);
				border: 0.0625rem solid var(--surface-border);
				border-radius: var(--border-radius-lg);
				corner-shape: squircle;
				box-shadow: var(--shadow-lg);
				padding: var(--spacing-sm) var(--spacing-md);
				text-align: left;
				opacity: 0;
				visibility: hidden;
				transform-origin: 24px top;
				transform: translateY(-6px) scale(0.96);
				pointer-events: none;
				transition:
					opacity 140ms var(--ease-out),
					transform 140ms var(--ease-out),
					visibility 0s linear 140ms;
			}

			.blame__card[data-placement='above'] {
				transform-origin: 24px bottom;
				transform: translateY(6px) scale(0.96);
			}

			.blame__card::before {
				content: '';
				position: absolute;
				left: 0;
				right: 0;
				top: -14px;
				height: 14px;
			}

			.blame__card[data-placement='above']::before {
				top: auto;
				bottom: -14px;
			}

			.blame__card.blame__card--open {
				opacity: 1;
				visibility: visible;
				transform: translateY(0) scale(1);
				pointer-events: auto;
				transition:
					opacity 200ms cubic-bezier(0.22, 1, 0.36, 1),
					transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
					visibility 0s linear 0s;
			}

			@media (prefers-reduced-motion: reduce) {
				.blame > span,
				.blame__trigger,
				.blame__message,
				.blame__card,
				.blame__card[data-placement='above'],
				.blame__card--open,
				.blame__card-link,
				.blame__card-link::after {
					transition: none;
					transform: none;
				}
			}

			.blame__card-head {
				display: flex;
				align-items: center;
				gap: var(--spacing-2xs);
				margin-bottom: var(--spacing-2xs);
			}

			.blame__avatar {
				flex-shrink: 0;
				width: 1.75rem;
				height: 1.75rem;
				border-radius: 50%;
				background: var(--background-secondary);
				border: 1px solid var(--surface-border);
				object-fit: cover;
				display: block;
			}

			.blame__card-meta {
				font-family: var(--font-family-mono);
				font-size: var(--font-size-xs);
				color: var(--text-muted);
			}

			.blame__card-message {
				font-size: var(--font-size-sm);
				font-weight: 700;
				color: var(--text-primary);
				margin: 0 0 var(--spacing-2xs) 0;
			}

			.blame__card-detail {
				font-size: var(--font-size-sm);
				line-height: var(--line-height-relaxed);
				color: var(--text-secondary);
				margin: 0;
				white-space: pre-line;
			}

			.blame__card-detail code {
				font-family: var(--font-family-mono);
				font-size: 0.85em;
				padding: 1px 5px;
				border-radius: 4px;
				corner-shape: squircle;
				background: color-mix(in srgb, var(--base-accent) 14%, var(--base-background));
				color: var(--text-primary);
				white-space: nowrap;
			}

			.blame__card-link {
				--link-line: color-mix(in srgb, var(--base-accent) 55%, transparent);
				--arrow-space: 1.45em;
				position: relative;
				display: inline-flex;
				align-items: baseline;
				margin-top: var(--spacing-2xs);
				padding-right: var(--arrow-space);
				font-family: var(--font-family-sans);
				font-size: 14px;
				font-weight: 500;
				line-height: 1.7;
				color: var(--base-text);
				text-decoration: none;
				background: linear-gradient(var(--link-line), var(--link-line)) 0
					calc(100% - 2px) / calc(100% - var(--arrow-space)) 1px no-repeat;
				transition: color 0.18s var(--ease-out);
			}

			.blame__card-link:hover,
			.blame__card-link:focus-visible {
				--link-line: var(--base-accent);
				color: var(--base-accent);
			}

			.blame__card-link::after {
				content: '→';
				content: '→' / '';
				position: absolute;
				right: 0;
				color: var(--base-accent);
				transition: transform 180ms var(--ease-out);
			}

			.blame__card-link:hover::after,
			.blame__card-link:focus-visible::after {
				transform: translateX(3px);
			}

			.blame__card-link[data-arrow='external'],
			.blame__card-link[data-arrow='down'] {
				--arrow-space: 1.15em;
			}

			.blame__card-link[data-arrow='external']::after {
				content: '↗';
				content: '↗' / '';
			}

			.blame__card-link[data-arrow='external']:hover::after,
			.blame__card-link[data-arrow='external']:focus-visible::after {
				transform: translate(2px, -2px);
			}

			.blame__card-link[data-arrow='down']::after {
				content: '↓';
				content: '↓' / '';
			}

			.blame__card-link[data-arrow='down']:hover::after,
			.blame__card-link[data-arrow='down']:focus-visible::after {
				transform: translateY(2px);
			}

			.blame__card-link:focus-visible {
				outline: 2px solid var(--base-accent);
				outline-offset: 3px;
				border-radius: 4px;
			}
		`,
	];

	@property() author = '';
	@property() when = '';
	@property() date = '';
	@property() message = '';
	@property() detail = '';
	@property() href = '';
	@property({ attribute: 'link-label' }) linkLabel = 'View details';

	@property({ type: Boolean, reflect: true })
	open = false;

	@state()
	private cardOffsetX: number | null = null;

	@state()
	private cardTop: number | null = null;

	@state()
	private cardPlacement: 'below' | 'above' = 'below';

	private static _nextId = 0;
	private readonly _cardId = `blame-card-${++BlameLine._nextId}`;
	private _activeCleanup: (() => void) | undefined;
	private _hoverTimer: number | undefined;
	private _closeTimer: number | undefined;
	private _focusAt = 0;
	private _openScrollY = 0;
	private _anchorBottom: number | undefined;
	private _hasExplicitOffsetX = false;
	private _positioned = false;
	private _suppressFocusOpen = false;
	private _pointerDown = false;
	private _pointerInCard = false;
	private _lastPointerUp = 0;

	override disconnectedCallback(): void {
		this.clearTimers();
		this.clearCardPointer();
		this._activeCleanup?.();
		this._activeCleanup = undefined;
		super.disconnectedCallback();
	}

	protected override willUpdate(changed: PropertyValues): void {
		if (changed.has('open') && this.open) {
			this._positioned = this.positionCard();
		}
	}

	protected override updated(changed: PropertyValues): void {
		if (changed.has('open')) {
			this.syncActiveListeners();
			if (this.open && !this._positioned) {
				this._positioned = this.positionCard();
			} else if (!this.open) {
				this._positioned = false;
				this._anchorBottom = undefined;
				this._hasExplicitOffsetX = false;
			}
		}
	}

	public openAt(clientX: number, anchorBottom?: number): void {
		if (!this.detail) return;
		this.clearTimers();
		if (this.open) return;
		const hostRect = this.getBoundingClientRect();
		const cardWidth = Math.min(400, window.innerWidth - 32);
		const rawLeft = clientX - hostRect.left - 24;
		const minLeft = 16 - hostRect.left;
		const maxLeft = window.innerWidth - 16 - cardWidth - hostRect.left;
		this.cardOffsetX = Math.round(Math.min(Math.max(rawLeft, minLeft), maxLeft));
		this._hasExplicitOffsetX = true;
		this._anchorBottom = anchorBottom;
		this.cardTop = anchorBottom != null ? Math.round(anchorBottom - hostRect.top + 8) : null;
		this.cardPlacement = 'below';
		this._openScrollY = window.scrollY;
		this.open = true;
		this.syncActiveListeners();
	}

	public scheduleOpen(clientX: number, anchorBottom?: number): void {
		if (!this.detail) return;
		this.clearCloseTimer();
		if (this.open) return;
		this.clearHoverTimer();
		this._hoverTimer = window.setTimeout(() => {
			this._hoverTimer = undefined;
			this.openAt(clientX, anchorBottom);
		}, 150);
		this.syncActiveListeners();
	}

	public scheduleClose(): void {
		this.clearHoverTimer();
		this.syncActiveListeners();
		if (!this.open || this._closeTimer != null) return;
		this._closeTimer = window.setTimeout(() => {
			this._closeTimer = undefined;
			this.open = false;
			this.syncActiveListeners();
		}, 220);
	}

	public close(): void {
		this.clearTimers();
		this.open = false;
		this.syncActiveListeners();
	}

	private syncActiveListeners(): void {
		const active = this.open || this._hoverTimer != null;
		if (active && !this._activeCleanup) {
			const disposeDismiss = onDismiss(this, reason => {
				if (!this.open) return;
				const hadFocus = reason === 'escape' && this.shadowRoot?.activeElement != null;
				this.close();
				if (hadFocus) {
					this._suppressFocusOpen = true;
					this.shadowRoot
						?.querySelector<HTMLButtonElement>('.blame__trigger')
						?.focus({ preventScroll: true });
					this._suppressFocusOpen = false;
				}
			});
			window.addEventListener('scroll', this.handleScroll, { passive: true });
			window.addEventListener('resize', this.handleResize, { passive: true });
			this._activeCleanup = () => {
				disposeDismiss();
				window.removeEventListener('scroll', this.handleScroll);
				window.removeEventListener('resize', this.handleResize);
			};
		} else if (!active && this._activeCleanup) {
			this._activeCleanup();
			this._activeCleanup = undefined;
		}
	}

	private clearHoverTimer(): void {
		if (this._hoverTimer != null) {
			window.clearTimeout(this._hoverTimer);
			this._hoverTimer = undefined;
		}
	}

	private clearCloseTimer(): void {
		if (this._closeTimer != null) {
			window.clearTimeout(this._closeTimer);
			this._closeTimer = undefined;
		}
	}

	private clearTimers(): void {
		this.clearHoverTimer();
		this.clearCloseTimer();
	}

	private positionCard(): boolean {
		const blame = this.shadowRoot?.querySelector<HTMLElement>('.blame');
		const trigger = this.shadowRoot?.querySelector<HTMLElement>('.blame__trigger');
		const card = this.shadowRoot?.querySelector<HTMLElement>('.blame__card');
		if (!blame || !trigger || !card) return false;

		const blameRect = blame.getBoundingClientRect();
		const triggerRect = trigger.getBoundingClientRect();
		const cardHeight = card.offsetHeight;
		if (cardHeight <= 0) return false;

		const edgeMargin = 12;
		const gap = 8;
		const viewportBottomLimit = window.innerHeight - edgeMargin;
		const belowTop = (this._anchorBottom ?? triggerRect.bottom) + gap;

		if (this._anchorBottom == null && triggerRect.bottom + 16 + cardHeight <= viewportBottomLimit) {
			this.cardPlacement = 'below';
			this.cardTop = null;
		} else if (belowTop + cardHeight <= viewportBottomLimit) {
			this.cardPlacement = 'below';
			this.cardTop = Math.round(belowTop - blameRect.top);
		} else if (triggerRect.top - cardHeight - gap >= edgeMargin) {
			this.cardPlacement = 'above';
			this.cardTop = Math.round(triggerRect.top - cardHeight - gap - blameRect.top);
		} else {
			this.cardPlacement = 'below';
			const maxViewportTop = Math.max(edgeMargin, window.innerHeight - cardHeight - edgeMargin);
			const clampedViewportTop = Math.min(Math.max(belowTop, edgeMargin), maxViewportTop);
			this.cardTop = Math.round(clampedViewportTop - blameRect.top);
		}

		const cardWidth = card.offsetWidth;
		if (cardWidth > 0) {
			const minLeft = 16 - blameRect.left;
			const maxLeft = Math.max(minLeft, window.innerWidth - 16 - cardWidth - blameRect.left);
			const baseOffset = this._hasExplicitOffsetX && this.cardOffsetX != null ? this.cardOffsetX : 0;
			const clampedLeft = Math.round(Math.min(Math.max(baseOffset, minLeft), maxLeft));
			this.cardOffsetX = !this._hasExplicitOffsetX && clampedLeft === 0 ? null : clampedLeft;
		}

		return true;
	}

	private handleResize = (): void => {
		if (!this.open) return;
		this._anchorBottom = undefined;
		this.positionCard();
	};

	private handleScroll = (): void => {
		if (performance.now() - this._focusAt < 150) return;
		if (window.scrollY === this._openScrollY) return;
		if (this.open || this._hoverTimer != null) {
			this.close();
		}
	};

	private handlePointerDown = (): void => {
		this._pointerDown = true;
	};

	private handlePointerUp = (): void => {
		this._pointerDown = false;
		this._lastPointerUp = performance.now();
	};

	private handlePointerCancel = (): void => {
		this._pointerDown = false;
	};

	private handleToggle = (): void => {
		if (!this.detail) return;
		this._pointerDown = false;
		if (!this.open) {
			this.clearTimers();
			this._hasExplicitOffsetX = false;
			this._anchorBottom = undefined;
			this.cardOffsetX = null;
			this.cardTop = null;
			this.cardPlacement = 'below';
			this._openScrollY = window.scrollY;
		}
		this.open = !this.open;
	};

	private handlePointerEnter = (e: PointerEvent): void => {
		if (!this.detail || e.pointerType !== 'mouse') return;
		this.openAt(e.clientX);
	};

	private handleCardPointerDown = (): void => {
		this._pointerInCard = true;
		window.addEventListener('pointerup', this.clearCardPointer, { once: true });
		window.addEventListener('pointercancel', this.clearCardPointer, { once: true });
	};

	private clearCardPointer = (): void => {
		this._pointerInCard = false;
		window.removeEventListener('pointerup', this.clearCardPointer);
		window.removeEventListener('pointercancel', this.clearCardPointer);
	};

	private handlePointerLeave = (e: PointerEvent): void => {
		if (e.pointerType !== 'mouse') return;
		this.clearHoverTimer();
		if (e.relatedTarget instanceof Node && this.shadowRoot?.contains(e.relatedTarget)) {
			return;
		}
		this.scheduleClose();
	};

	private handleFocusIn = (): void => {
		if (!this.detail || this._suppressFocusOpen) return;
		if (this._pointerDown || performance.now() - this._lastPointerUp < 100) return;
		this.clearTimers();
		this._focusAt = performance.now();
		this._hasExplicitOffsetX = false;
		this._anchorBottom = undefined;
		this.cardOffsetX = null;
		this.cardTop = null;
		this.cardPlacement = 'below';
		this._openScrollY = window.scrollY;
		this.open = true;
	};

	private handleFocusOut = (e: FocusEvent): void => {
		if (this._pointerInCard) return;
		if (e.relatedTarget instanceof Node && this.shadowRoot?.contains(e.relatedTarget)) return;
		this.open = false;
	};

	private elapsed(): string {
		if (this.when) return this.when;
		return elapsedSince(this.date);
	}

	private renderDetail(text: string) {
		return text
			.split(/(`[^`]+`)/g)
			.map(part => (part.startsWith('`') && part.endsWith('`') ? html`<code>${part.slice(1, -1)}</code>` : part));
	}

	private renderCard(elapsed: string) {
		const external = this.href.startsWith('http');
		const cardStyle = [
			this.cardOffsetX != null ? `left: ${this.cardOffsetX}px` : '',
			this.cardTop != null ? `top: ${this.cardTop}px; margin-top: 0` : '',
		]
			.filter(Boolean)
			.join('; ');
		return html`
			<div
				id=${this._cardId}
				class="blame__card ${this.open ? 'blame__card--open' : ''}"
				data-placement=${this.cardPlacement === 'above' ? 'above' : nothing}
				?inert=${!this.open}
				aria-hidden=${!this.open}
				style=${cardStyle || nothing}
				@pointerdown=${this.handleCardPointerDown}
			>
				<div class="blame__card-head">
					<img class="blame__avatar" src="/assets/avatar.png" alt="" width="28" height="28" />
					<span class="blame__card-meta">${this.author}</span>
					${elapsed ? html`<span class="blame__date">${elapsed}</span>` : nothing}
				</div>
				<p class="blame__card-message">${this.message}</p>
				${this.detail ? html`<p class="blame__card-detail">${this.renderDetail(this.detail)}</p>` : nothing}
				${
					this.href
						? html`
								<a
									class="blame__card-link"
									href=${this.href}
									data-arrow=${external ? 'external' : this.href.startsWith('#') ? 'down' : nothing}
									target=${external ? '_blank' : nothing}
									rel=${external ? 'noopener noreferrer' : nothing}
								>
									${this.linkLabel}
								</a>
							`
						: nothing
				}
			</div>
		`;
	}

	override render() {
		const elapsed = this.elapsed();
		const content = html`<svg class="blame__icon" viewBox="0 0 16 16" aria-hidden="true">
				<path
					fill="currentColor"
					d="M11.93 8.5a4.002 4.002 0 0 1-7.86 0H.75a.75.75 0 0 1 0-1.5h3.32a4.002 4.002 0 0 1 7.86 0h3.32a.75.75 0 0 1 0 1.5Zm-1.43-.75a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z"
				/></svg
			><img class="blame__trigger-avatar" src="/assets/avatar.png" alt="" width="16" height="16" /><span
				class="blame__message"
				>${this.message}</span
			>`;

		if (!this.detail) {
			return html`<div class="blame">${content}</div>`;
		}

		return html`
			<div
				class="blame"
				@pointerenter=${this.handlePointerEnter}
				@pointerleave=${this.handlePointerLeave}
				@focusin=${this.handleFocusIn}
				@focusout=${this.handleFocusOut}
			>
				<button
					type="button"
					class="blame__trigger"
					aria-expanded=${this.open}
					aria-controls=${this._cardId}
					@pointerdown=${this.handlePointerDown}
					@pointerup=${this.handlePointerUp}
					@pointercancel=${this.handlePointerCancel}
					@click=${this.handleToggle}
				>
					${content}
				</button>
				${this.renderCard(elapsed)}
			</div>
		`;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'ea-blame': BlameLine;
	}
}
