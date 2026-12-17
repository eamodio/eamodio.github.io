import { css, html, nothing } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { BaseElement } from './base/base-element.js';

interface LightboxImage {
	src: string;
	alt: string;
	width?: number | undefined;
	height?: number | undefined;
}

@customElement('ea-image-lens')
export class ImageLens extends BaseElement {
	@property({ type: Boolean, reflect: true }) lightbox = false;
	@property() caption = '';

	@query('.lens') private lens!: HTMLElement;
	@query('dialog.lightbox') private dialog: HTMLDialogElement | null | undefined;
	@state() private lightboxImage: LightboxImage | undefined;

	private frame = 0;
	private pending: { image: HTMLImageElement; x: number; y: number } | undefined;
	private scrollY = 0;
	private lastTrigger: HTMLElement | null = null;
	private previousOverflow: string | undefined;

	protected override get enablePrefersReducedMotionTracking(): boolean {
		return true;
	}

	protected override onReducedMotionChange(): void {
		this.reset();
	}

	override connectedCallback() {
		super.connectedCallback();
		this.addEventListener('pointermove', this.move);
		this.addEventListener('pointerleave', this.reset);
		this.addEventListener('pointercancel', this.reset);
		window.addEventListener('scroll', this.onScroll, { passive: true });
		this.addDisposable(() => {
			this.reset();
			this.unlockScroll();
			this.removeEventListener('pointermove', this.move);
			this.removeEventListener('pointerleave', this.reset);
			this.removeEventListener('pointercancel', this.reset);
			window.removeEventListener('scroll', this.onScroll);
		});
	}

	private onScroll = () => {
		if (window.scrollY !== this.scrollY) this.reset();
	};
	private reset = () => {
		cancelAnimationFrame(this.frame);
		if (this.pending) {
			this.pending.image.removeEventListener('load', this.onImageLoad);
			this.pending = undefined;
		}
		this.removeAttribute('active');
	};
	private onImageLoad = () => {
		if (!this.pending) return;
		const { image, x, y } = this.pending;
		this.pending = undefined;
		this.showLens(image, x, y);
	};
	private showLens(image: HTMLImageElement, rawX: number, rawY: number) {
		if (!this.lens || this.prefersReducedMotion) return;
		const width = image.clientWidth;
		const height = image.clientHeight;
		if (!width || !height) return;
		const x = Math.max(0, Math.min(width, rawX));
		const y = Math.max(0, Math.min(height, rawY));
		const size = Math.min(180, width * 0.4, height);
		const left = x - size / 2;
		const top = y - size / 2;
		Object.assign(this.lens.style, {
			width: `${size}px`,
			height: `${size}px`,
			left: `${left}px`,
			top: `${top}px`,
			backgroundImage: `url("${image.currentSrc}")`,
			backgroundSize: `${width * 2}px ${height * 2}px`,
			backgroundPosition: `${size / 2 - x * 2}px ${size / 2 - y * 2}px`,
		});
		this.setAttribute('active', '');
	}
	private move = (event: PointerEvent) => {
		if (event.pointerType !== 'mouse' || this.prefersReducedMotion || !this.lens) return;
		this.scrollY = window.scrollY;
		const image = this.querySelector('img');
		if (!image || event.target !== image) {
			this.reset();
			return;
		}
		if (!image.complete) {
			if (!this.pending) image.addEventListener('load', this.onImageLoad, { once: true });
			this.pending = { image, x: event.offsetX, y: event.offsetY };
			return;
		}
		cancelAnimationFrame(this.frame);
		this.frame = requestAnimationFrame(() => this.showLens(image, event.offsetX, event.offsetY));
	};

	private onSlotClick = (event: MouseEvent) => {
		if (!this.lightbox) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
		event.preventDefault();
		const target = event.target instanceof HTMLElement ? (event.target.closest('a') ?? event.target) : null;
		void this.openLightbox(target);
	};

	private onSlotKeyDown = (event: KeyboardEvent) => {
		if (!this.lightbox) return;
		if (event.key !== 'Enter' && event.key !== ' ') return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		const target = event.target instanceof HTMLElement ? (event.target.closest('a') ?? event.target) : null;
		void this.openLightbox(target);
	};

	private async openLightbox(trigger: HTMLElement | null) {
		const image = this.querySelector('img');
		const link = this.querySelector('a');
		const src = link?.getAttribute('href') || image?.currentSrc || image?.src;
		if (!src) return;

		this.reset();
		this.lastTrigger = trigger ?? link ?? image;
		this.lightboxImage = {
			src,
			alt: image?.alt ?? '',
			width: image?.naturalWidth || image?.width || undefined,
			height: image?.naturalHeight || image?.height || undefined,
		};
		await this.updateComplete;
		if (!this.isConnected || !this.dialog) return;
		if (!this.dialog.open) {
			this.lockScroll();
			this.dialog.showModal();
		}
	}

	private lockScroll() {
		if (this.previousOverflow != null) return;
		this.previousOverflow = document.documentElement.style.overflow;
		document.documentElement.style.overflow = 'hidden';
	}

	private unlockScroll() {
		if (this.previousOverflow == null) return;
		document.documentElement.style.overflow = this.previousOverflow;
		this.previousOverflow = undefined;
	}

	private closeLightbox() {
		this.dialog?.close();
	}

	private onDialogClose = () => {
		this.unlockScroll();
		this.lastTrigger?.focus({ preventScroll: true });
		this.lastTrigger = null;
	};

	static override styles = [
		...BaseElement.styles,
		css`
			:host {
				display: block;
				position: relative;
				overflow: visible;
			}
			::slotted(a),
			:host([lightbox]) ::slotted(img) {
				display: block;
				cursor: zoom-in;
			}
			.lens {
				display: none;
				position: absolute;
				pointer-events: none;
				border: 2px solid var(--base-accent);
				border-radius: 50%;
				box-shadow:
					0 0 0 5px color-mix(in srgb, var(--base-background) 35%, transparent),
					0 8px 24px #0006;
				background-repeat: no-repeat;
				background-color: var(--base-background);
				box-sizing: border-box;
			}
			:host([active]) .lens {
				display: block;
			}
			dialog.lightbox {
				padding: 0;
				border: 0;
				background: transparent;
				max-width: min(94vw, 1320px);
				max-height: 92vh;
				overflow: visible;
				color: var(--base-text);
			}
			dialog.lightbox::backdrop {
				background: rgba(0, 0, 0, 0.72);
				backdrop-filter: blur(10px);
			}
			.lightbox__bar {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 16px;
				margin-bottom: 10px;
				color: rgba(255, 255, 255, 0.85);
			}
			.lightbox__caption {
				font-family: var(--font-family-mono);
				font-size: 11px;
				letter-spacing: 0.12em;
				text-transform: uppercase;
			}
			.lightbox__inner {
				border: 1px solid color-mix(in srgb, var(--base-accent) 45%, var(--line));
				border-radius: 12px;
				corner-shape: squircle;
				overflow: hidden;
				background: var(--base-background);
				box-shadow: 0 32px 96px #0009;
			}
			.lightbox__inner img {
				display: block;
				max-width: min(94vw, 1320px);
				max-height: 82vh;
				width: auto;
				height: auto;
			}
			.lightbox__close {
				display: inline-flex;
				align-items: center;
				gap: 6px;
				padding: 6px 12px;
				border: 1px solid var(--line);
				border-radius: 6px;
				corner-shape: squircle;
				background: color-mix(in srgb, var(--base-background) 78%, transparent);
				color: var(--text-secondary);
				font-family: var(--font-family-mono);
				font-size: 11px;
				letter-spacing: 0.08em;
				text-transform: uppercase;
				cursor: pointer;
				transition:
					border-color 0.2s var(--ease-out),
					color 0.2s var(--ease-out);
			}
			.lightbox__close:hover,
			.lightbox__close:focus-visible {
				border-color: var(--base-accent);
				color: var(--base-accent);
			}
			.lightbox__close:focus-visible {
				outline: 2px solid var(--base-accent);
				outline-offset: 2px;
			}
			.lightbox__close svg {
				width: 13px;
				height: 13px;
			}
			@media (prefers-reduced-motion: reduce) {
				.lightbox__close {
					transition: none;
				}
			}
		`,
	];

	override render() {
		return html`<slot @click=${this.onSlotClick} @keydown=${this.onSlotKeyDown}></slot
			><span class="lens" aria-hidden="true"></span>${
				this.lightbox
					? html`<dialog
							class="lightbox"
							aria-label=${this.caption ? `${this.caption} full-size preview` : 'Full-size image preview'}
							@close=${this.onDialogClose}
							@click=${(event: MouseEvent) => {
								if (event.target === this.dialog) this.closeLightbox();
							}}
						>
							<div class="lightbox__bar">
								${this.caption ? html`<span class="lightbox__caption">${this.caption}</span>` : html`<span></span>`}
								<button
									type="button"
									class="lightbox__close"
									aria-label="Close full-size preview"
									@click=${() => this.closeLightbox()}
								>
									Close
									<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
										<path
											d="M4 4l8 8M12 4l-8 8"
											stroke="currentColor"
											stroke-width="1.6"
											stroke-linecap="round"
										/>
									</svg>
								</button>
							</div>
							<div class="lightbox__inner">
								${
									this.lightboxImage
										? html`<img
												src=${this.lightboxImage.src}
												alt=${this.lightboxImage.alt}
												width=${this.lightboxImage.width ?? nothing}
												height=${this.lightboxImage.height ?? nothing}
											/>`
										: nothing
								}
							</div>
						</dialog>`
					: nothing
			}`;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'ea-image-lens': ImageLens;
	}
}
