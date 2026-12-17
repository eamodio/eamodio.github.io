import { html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { BaseElement } from './base/base-element.js';

@customElement('ea-project-preview')
export class ProjectPreview extends BaseElement {
	@property() kind: 'amethyst' | 'pure' = 'amethyst';
	@state() private alternate = false;
	private frame = 0;

	protected override get enablePrefersReducedMotionTracking(): boolean {
		return true;
	}

	protected override onReducedMotionChange(): void {
		this.reset();
	}

	override connectedCallback() {
		super.connectedCallback();
		this.addDisposable(() => this.reset());
	}
	private reset = () => {
		cancelAnimationFrame(this.frame);
		this.style.removeProperty('--art-x');
		this.style.removeProperty('--art-y');
	};
	private move(event: PointerEvent) {
		if (event.pointerType !== 'mouse' || this.prefersReducedMotion) return;
		if (!(event.currentTarget instanceof HTMLElement)) return;
		const rect = event.currentTarget.getBoundingClientRect();
		cancelAnimationFrame(this.frame);
		this.frame = requestAnimationFrame(() => {
			this.style.setProperty('--art-x', `${((event.clientX - rect.left) / rect.width - 0.5) * 10}px`);
			this.style.setProperty('--art-y', `${((event.clientY - rect.top) / rect.height - 0.5) * 8}px`);
		});
	}
	static override styles = [
		...BaseElement.styles,
		css`
			:host {
				display: block;
			}
			* {
				box-sizing: border-box;
			}
			.preview {
				height: var(--project-preview-height, 290px);
				display: flex;
				align-items: center;
				justify-content: center;
				padding: var(--project-preview-padding, 24px 24px 12px);
				overflow: hidden;
			}
			img {
				display: block;
				max-width: 100%;
				max-height: var(--project-image-height, 254px);
				width: auto;
				height: auto;
				object-fit: contain;
				transform: translate(var(--art-x, 0px), var(--art-y, 0px));
				transition: transform 0.18s ease-out;
			}
			.amethyst img {
				border: 1px solid color-mix(in srgb, var(--base-accent) 30%, transparent);
				border-radius: 6px;
				corner-shape: squircle;
				box-shadow: 0 16px 36px #0003;
			}
			.pure img {
				width: var(--project-watch-size, 230px);
				height: var(--project-watch-size, 230px);
				border-radius: 26%;
				border: 8px solid #25222c;
				box-shadow:
					0 0 0 2px #76717d,
					0 14px 30px #0004;
			}
			.controls {
				display: flex;
				justify-content: center;
				gap: 6px;
				padding: 12px 0 20px;
			}
			button {
				font: 11px var(--font-family-mono);
				min-height: 36px;
				padding: 8px 14px;
				border: 1px solid var(--line);
				border-radius: 8px;
				corner-shape: squircle;
				background: transparent;
				color: var(--base-text);
				cursor: pointer;
			}
			button[aria-pressed='true'] {
				background: var(--background-secondary);
				border-color: var(--base-accent);
			}
			button:focus-visible {
				outline: 2px solid var(--base-accent);
				outline-offset: 4px;
			}
			@media (prefers-reduced-motion: reduce) {
				img {
					transform: none;
					transition: none;
				}
			}
			@media (max-width: 30rem) {
				.preview {
					height: var(--project-preview-height, 240px);
					padding: var(--project-preview-padding, 16px);
				}
				img {
					max-height: var(--project-image-height, 208px);
				}
				.pure img {
					width: var(--project-watch-size, 200px);
					height: var(--project-watch-size, 200px);
				}
			}
		`,
	];
	override render() {
		const amethyst = this.kind === 'amethyst';
		const src = amethyst
			? `/assets/amethyst-${this.alternate ? 'light' : 'dark'}.webp`
			: `/assets/pure${this.alternate ? '-activity' : ''}.webp`;
		const alt = amethyst
			? `Amethyst ${this.alternate ? 'light' : 'dark'} theme in VS Code`
			: `Pure clock face showing ${this.alternate ? 'activity statistics' : 'the time on a purple geometric background'}`;
		return html`<div
				class="preview ${this.kind}"
				@pointermove=${(event: PointerEvent) => this.move(event)}
				@pointerleave=${() => this.reset()}
				@pointercancel=${() => this.reset()}
			>
				<img
					src=${src}
					alt=${alt}
					width=${amethyst ? 727 : 336}
					height=${amethyst ? 483 : 336}
					loading="lazy"
				/>
			</div>
			<div class="controls" role="group" aria-label=${amethyst ? 'Amethyst preview' : 'Pure preview'}>
				<button
					type="button"
					aria-pressed=${!this.alternate}
					@click=${() => {
						this.alternate = false;
					}}
				>
					${amethyst ? 'Dark' : 'Clock'}
				</button>
				<button
					type="button"
					aria-pressed=${this.alternate}
					@click=${() => {
						this.alternate = true;
					}}
				>
					${amethyst ? 'Light' : 'Activity'}
				</button>
			</div>`;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'ea-project-preview': ProjectPreview;
	}
}
