import { css, html, nothing } from 'lit';
import { customElement, query, state } from 'lit/decorators.js';
import { BaseElement } from './base/base-element.js';
import { navLinks, socialLinks } from '../data/site.js';
import { onMediaQuery } from '../utils/function.js';

@customElement('ea-site-menu')
export class SiteMenu extends BaseElement {
	@query('dialog') private dialog!: HTMLDialogElement;
	@query('.trigger') private trigger!: HTMLButtonElement;
	@state() private open = false;
	private focusAfterClose: HTMLElement | null = null;
	private closing: Animation | undefined;
	private previousOverflow: string | undefined;

	protected override get enablePrefersReducedMotionTracking(): boolean {
		return true;
	}

	override connectedCallback() {
		super.connectedCallback();
		this.addDisposable(
			onMediaQuery('(min-width: 48rem)', matches => {
				if (matches && this.dialog?.open) {
					this.focusAfterClose = document.querySelector('.wordmark');
					this.close(true);
				}
			}),
		);
		this.addDisposable(() => {
			this.closing?.cancel();
			this.unlockScroll();
		});
	}

	static override styles = [
		...BaseElement.styles,
		css`
			:host {
				display: none;
			}
			* {
				box-sizing: border-box;
			}
			button,
			a {
				font: inherit;
				color: inherit;
			}
			button {
				cursor: pointer;
			}
			button:focus-visible,
			a:focus-visible {
				outline: 2px solid var(--base-accent);
				outline-offset: 5px;
			}
			.trigger {
				border: 1px solid var(--line);
				background: transparent;
				border-radius: 6px;
				corner-shape: squircle;
				padding: 10px 14px;
				min-height: 44px;
			}
			dialog {
				position: fixed;
				inset: 0 0 0 auto;
				margin: 0;
				background: var(--base-background);
				color: var(--base-text);
				border: 0;
				border-left: 1px solid var(--line);
				border-radius: 0;
				width: min(88vw, 420px);
				max-width: none;
				height: 100dvh;
				max-height: none;
				padding: 0;
				overflow-y: auto;
				overscroll-behavior: contain;
				box-shadow: var(--shadow-xl);
			}
			dialog[open] {
				animation: drawer-enter 320ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
			}
			dialog::backdrop {
				background: color-mix(in srgb, var(--base-background) 55%, transparent);
				backdrop-filter: blur(4px);
				animation: backdrop-enter 240ms ease-out both;
			}
			.panel {
				display: flex;
				flex-direction: column;
				min-height: 100%;
				padding: max(24px, env(safe-area-inset-top)) 24px max(24px, env(safe-area-inset-bottom));
				background: linear-gradient(
					150deg,
					color-mix(in srgb, var(--base-accent) 10%, transparent),
					transparent 45%
				);
			}
			@keyframes drawer-enter {
				from {
					transform: translateX(100%);
				}
				to {
					transform: translateX(0);
				}
			}
			@keyframes backdrop-enter {
				from {
					opacity: 0;
				}
				to {
					opacity: 1;
				}
			}
			@media (prefers-reduced-motion: reduce) {
				dialog[open],
				dialog::backdrop {
					animation: none;
				}
			}
			.top {
				display: flex;
				align-items: center;
				justify-content: space-between;
			}
			.top p {
				font: 12px var(--font-family-mono);
				text-transform: uppercase;
				letter-spacing: 0.12em;
			}
			.close {
				width: 44px;
				height: 44px;
				background: transparent;
				border: 1px solid var(--line);
				border-radius: 50%;
				font-size: 24px;
			}
			nav {
				display: grid;
				margin-top: 32px;
			}
			a {
				text-decoration: none;
				font: 500 clamp(24px, 6vw, 32px)/1.3 var(--font-family-headings);
				padding: 16px 0;
				border-bottom: 1px solid var(--line);
			}
			a[aria-current] {
				color: var(--base-accent);
			}
			.social {
				grid-template-columns: 1fr 1fr;
				gap: 0 20px;
				margin-top: auto;
				padding-top: 40px;
			}
			.social a {
				font: 13px/1.5 var(--font-family-mono);
				padding: 12px 0;
			}
			@media (max-width: 47.999rem) {
				:host {
					display: block;
				}
			}
		`,
	];

	private show() {
		if (this.dialog.open) return;
		this.previousOverflow = document.documentElement.style.overflow;
		document.documentElement.style.overflow = 'hidden';
		this.dialog.showModal();
		this.open = true;
	}
	private close(immediate = false) {
		if (!this.dialog.open) return;
		if (this.closing) {
			if (!immediate) return;
			this.closing.cancel();
			this.closing = undefined;
		}
		if (immediate || this.prefersReducedMotion) {
			this.dialog.close();
			return;
		}
		this.closing = this.dialog.animate(
			[{ transform: getComputedStyle(this.dialog).transform }, { transform: 'translateX(100%)' }],
			{ duration: 180, easing: 'ease-in', fill: 'forwards' },
		);
		this.closing.onfinish = () => {
			this.dialog.close();
			this.closing?.cancel();
			this.closing = undefined;
		};
	}
	private unlockScroll() {
		if (this.previousOverflow == null) return;
		document.documentElement.style.overflow = this.previousOverflow;
		this.previousOverflow = undefined;
	}
	private onClose() {
		this.open = false;
		this.unlockScroll();
		(this.focusAfterClose ?? this.trigger).focus({ preventScroll: true });
		this.focusAfterClose = null;
	}
	private navigate(event: MouseEvent) {
		const link = event.target instanceof Element ? event.target.closest('a') : null;
		if (!link) return;
		const url = new URL(link.href);
		if (url.pathname === location.pathname && url.hash) {
			const target = document.getElementById(url.hash.slice(1));
			if (target && !target.hasAttribute('tabindex')) {
				target.setAttribute('tabindex', '-1');
				target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
			}
			this.focusAfterClose = target;
		}
		this.close(true);
	}
	private cycleFocus(event: KeyboardEvent) {
		if (event.key !== 'Tab') return;
		const controls = this.dialog.querySelectorAll<HTMLElement>('button, a[href]');
		const first = controls[0];
		const last = controls[controls.length - 1];
		const active = this.shadowRoot?.activeElement;
		if (event.shiftKey && active === first) {
			event.preventDefault();
			last?.focus();
		} else if (!event.shiftKey && active === last) {
			event.preventDefault();
			first?.focus();
		}
	}

	override render() {
		const onHome = location.pathname === '/';
		const home = onHome ? '' : '/';
		return html` <button
				type="button"
				class="trigger"
				aria-haspopup="dialog"
				aria-expanded=${this.open}
				@click=${() => this.show()}
			>
				Menu
			</button>
			<dialog
				aria-label="Site navigation"
				@close=${() => this.onClose()}
				@cancel=${(event: Event) => {
					event.preventDefault();
					this.close();
				}}
				@keydown=${(event: KeyboardEvent) => this.cycleFocus(event)}
				@click=${(event: MouseEvent) => {
					if (event.target === this.dialog) this.close();
				}}
			>
				<div class="panel">
					<div class="top">
						<p>Explore</p>
						<button type="button" class="close" aria-label="Close menu" @click=${() => this.close()}>
							×
						</button>
					</div>
					<nav aria-label="Mobile navigation" @click=${(event: MouseEvent) => this.navigate(event)}>
						${navLinks.map(
							link => html`
								<a
									href=${onHome ? link.hash : (link.page ?? `${home}${link.hash}`)}
									aria-current=${
										link.page &&
										(location.pathname === link.page ||
											location.pathname.startsWith(`${link.page}/`))
											? 'page'
											: nothing
									}
									>${link.label}</a
								>
							`,
						)}
					</nav>
					<nav
						class="social"
						aria-label="Social profiles"
						@click=${(event: MouseEvent) => this.navigate(event)}
					>
						${socialLinks.map(
							link => html`
								<a
									href=${link.url}
									target=${link.external ? '_blank' : nothing}
									rel=${link.external ? 'noopener noreferrer' : nothing}
									>${link.label}</a
								>
							`,
						)}
					</nav>
				</div>
			</dialog>`;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'ea-site-menu': SiteMenu;
	}
}
