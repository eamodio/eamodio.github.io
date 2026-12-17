import { css, html, nothing } from 'lit';
import { customElement, query, state } from 'lit/decorators.js';
import { BaseElement } from './base/base-element.js';

@customElement('ea-marvin')
export class Marvin extends BaseElement {
	@state() private open = false;
	@query('.trigger') private trigger!: HTMLButtonElement;
	@query('dialog.takeover') private dialog!: HTMLDialogElement;
	private audio: HTMLAudioElement | undefined;

	override connectedCallback() {
		super.connectedCallback();
		this.addDisposable(() => this.stopAudio());
	}

	private stopAudio() {
		if (!this.audio) return;
		this.audio.pause();
		this.audio.currentTime = 0;
		this.audio = undefined;
	}

	private openTakeover() {
		this.open = true;
		if (this.dialog && !this.dialog.open) {
			this.dialog.showModal();
		}
		this.stopAudio();
		const audio = new Audio('/assets/kaboom.mp3');
		this.audio = audio;
		void audio.play().catch(() => {});
	}

	private close(restoreFocus = false) {
		this.open = false;
		this.stopAudio();
		if (this.dialog?.open) {
			this.dialog.close();
		}
		if (restoreFocus) {
			this.trigger?.focus({ preventScroll: true });
		}
	}

	static override styles = [
		...BaseElement.styles,
		css`
			:host {
				display: inline-block;
				position: relative;
			}
			.trigger {
				display: grid;
				place-items: center;
				width: 44px;
				height: 44px;
				border: 0;
				border-radius: 8px;
				corner-shape: squircle;
				padding: 0;
				background: transparent;
				opacity: 0.45;
				cursor: pointer;
				transition:
					opacity 250ms ease,
					transform 250ms ease-out;
			}
			.trigger:hover,
			.trigger:focus-visible {
				opacity: 1;
				transform: translateY(-2px) rotate(-4deg);
			}
			.trigger:focus-visible {
				outline: 2px solid var(--base-accent);
				outline-offset: 3px;
			}
			.trigger img {
				display: block;
				width: 32px;
				height: 32px;
				object-fit: contain;
			}
			dialog.takeover {
				position: fixed;
				inset: 0;
				width: 100vw;
				height: 100dvh;
				max-width: none;
				max-height: none;
				margin: 0;
				padding: 0;
				border: 0;
				background: #000 url('/assets/marvin-takeover.svg') center center / contain no-repeat;
				cursor: pointer;
			}
			dialog.takeover[open] {
				animation: marvin-fade 180ms ease-out both;
			}
			dialog.takeover::backdrop {
				background: #000;
			}
			@keyframes marvin-fade {
				from {
					opacity: 0;
				}
				to {
					opacity: 1;
				}
			}
			@media (prefers-reduced-motion: reduce) {
				.trigger,
				dialog.takeover[open] {
					animation: none;
					transition: none;
				}
				.trigger:hover,
				.trigger:focus-visible {
					transform: none;
				}
			}
		`,
	];

	override render() {
		return html`<button
				class="trigger"
				type="button"
				aria-label="Say hello to Marvin the Martian"
				aria-expanded=${this.open}
				aria-controls="marvin-visitor"
				@click=${() => {
					if (this.open) this.close();
					else this.openTakeover();
				}}
			>
				<img src="/assets/marvin.svg" alt="" width="32" height="32" loading="lazy" />
			</button>
			<dialog
				id="marvin-visitor"
				class="takeover"
				aria-label="Marvin the Martian, click or press Escape to dismiss"
				@cancel=${(event: Event) => {
					event.preventDefault();
					this.close(true);
				}}
				@close=${() => {
					if (this.open) this.close(true);
				}}
				@click=${() => this.close(true)}
			>
				${
					this.open
						? html`<span class="sr-only" role="status"
								>Marvin the Martian, click or press Escape to dismiss</span
							>`
						: nothing
				}
			</dialog>`;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'ea-marvin': Marvin;
	}
}
