import { html, css, svg, unsafeCSS } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { BaseElement } from './base/base-element.js';
import {
	OUTDOOR_ART_VIEWBOX,
	OUTDOOR_BIKE,
	OUTDOOR_BIKE_FRAME_DELAY,
	OUTDOOR_BIKE_WHEEL_DELAY,
	OUTDOOR_DRAW_DURATION,
	OUTDOOR_DRAW_EASING,
	OUTDOOR_MOUNTAIN_DELAY,
	OUTDOOR_MOUNTAIN_DETAILS,
	OUTDOOR_MOUNTAIN_RIDGE,
} from '../data/outdoor-art.js';

@customElement('ea-dev-card')
export class DevCard extends BaseElement {
	@state() private flipped = false;
	private tiltFrame = 0;

	protected override get enablePrefersReducedMotionTracking(): boolean {
		return true;
	}

	protected override onReducedMotionChange(): void {
		this.resetTilt();
	}

	override connectedCallback() {
		super.connectedCallback();
		this.addDisposable(() => this.resetTilt());
	}

	private resetTilt = () => {
		cancelAnimationFrame(this.tiltFrame);
		this.removeAttribute('tracking');
		for (const name of ['--tilt-x', '--tilt-y', '--shine-x', '--shine-y']) this.style.removeProperty(name);
	};

	private tilt(event: PointerEvent) {
		if (event.pointerType !== 'mouse' || this.prefersReducedMotion) return;
		const rect = this.getBoundingClientRect();
		const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
		const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
		const range = this.flipped ? 8 : 15;
		cancelAnimationFrame(this.tiltFrame);
		this.tiltFrame = requestAnimationFrame(() => {
			this.setAttribute('tracking', '');
			this.style.setProperty('--tilt-x', `${(0.5 - y) * range * 2}deg`);
			this.style.setProperty('--tilt-y', `${(x - 0.5) * range * 2}deg`);
			this.style.setProperty('--shine-x', `${15 + x * 70}%`);
			this.style.setProperty('--shine-y', `${15 + y * 70}%`);
		});
	}

	private flip() {
		this.resetTilt();
		this.flipped = !this.flipped;
	}

	static override styles = [
		...BaseElement.styles,
		css`
			:host {
				container-type: inline-size;
				display: block;
				position: relative;
				width: 100%;
			}
			* {
				box-sizing: border-box;
			}
			.stage {
				position: relative;
				perspective: 1000px;
			}
			.surface {
				position: relative;
				aspect-ratio: 5 / 7;
				transform-style: preserve-3d;
				transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
			}
			.tilt,
			.card {
				position: absolute;
				inset: 0;
				transform-style: preserve-3d;
			}
			.tilt {
				transform: rotateX(var(--tilt-x, 0.01deg)) rotateY(var(--tilt-y, 0.01deg));
				transition: transform 0.3s ease-out;
			}
			:host([tracking]) .tilt {
				transition-duration: 0.1s;
			}
			.card {
				transform: rotateY(0deg);
				transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
			}
			.flipped .card {
				transform: rotateY(180deg);
			}
			.face {
				position: absolute;
				inset: 0;
				backface-visibility: hidden;
				border: 6px solid transparent;
				background-clip: padding-box;
				border-radius: 12px;
				corner-shape: squircle;
				box-shadow:
					0 16px 38px color-mix(in srgb, var(--base-text) 16%, transparent),
					0 0 0 3px color-mix(in srgb, var(--base-accent) 14%, transparent);
				overflow: hidden;
				color: var(--base-text);
				background:
					linear-gradient(var(--surface-background), var(--surface-background)) padding-box,
					linear-gradient(
							135deg,
							color-mix(in srgb, var(--base-accent) 45%, var(--base-text)),
							color-mix(in srgb, var(--base-accent) 65%, var(--base-background)) 25%,
							var(--base-accent) 45%,
							var(--accent-secondary) 65%,
							color-mix(in srgb, var(--base-accent) 50%, var(--base-background)) 85%,
							color-mix(in srgb, var(--base-accent) 70%, var(--base-text))
						)
						border-box;
			}
			.face::before {
				content: '';
				position: absolute;
				inset: 0;
				border: 1px solid color-mix(in srgb, var(--base-accent) 55%, transparent);
				border-radius: 6px;
				corner-shape: squircle;
				pointer-events: none;
				z-index: 2;
			}
			.shine {
				position: absolute;
				inset: 0;
				pointer-events: none;
				background: linear-gradient(
					115deg,
					transparent 40%,
					color-mix(in srgb, var(--base-accent) 14%, transparent) 48%,
					color-mix(in srgb, var(--base-text) 25%, transparent) 50%,
					color-mix(in srgb, var(--accent-secondary) 16%, transparent) 52%,
					transparent 60%
				);
				background-size: 300% 100%;
				background-position: 150% 0;
				animation: card-shine 8s ease-in-out infinite;
				animation-play-state: var(--hero-animation-state, paused);
			}
			@keyframes card-shine {
				0%,
				65% {
					background-position: 150% 0;
					opacity: 0;
				}
				70% {
					opacity: 0.8;
				}
				93% {
					opacity: 0.8;
				}
				100% {
					background-position: -150% 0;
					opacity: 0;
				}
			}
			.face::after {
				content: '';
				position: absolute;
				inset: 0;
				pointer-events: none;
				border-radius: inherit;
				box-shadow: inset 0 0 0 3px color-mix(in srgb, var(--base-accent) 14%, transparent);
				background:
					radial-gradient(
						ellipse at var(--shine-x, 20%) var(--shine-y, 10%),
						color-mix(in srgb, var(--base-accent) 20%, transparent),
						transparent 60%
					),
					linear-gradient(
						120deg,
						color-mix(in srgb, var(--base-accent) 8%, transparent),
						transparent 35%,
						color-mix(in srgb, var(--accent-secondary) 10%, transparent) 70%,
						transparent
					);
			}
			.lattice {
				position: absolute;
				inset: 0;
				pointer-events: none;
				opacity: 0;
				background:
					repeating-linear-gradient(0deg, transparent 0 25px, var(--base-accent) 25px 26px),
					repeating-linear-gradient(60deg, transparent 0 25px, var(--accent-secondary) 25px 26px),
					repeating-linear-gradient(120deg, transparent 0 25px, var(--base-accent) 25px 26px);
				transition: opacity 0.25s;
			}
			:host([tracking]) .lattice {
				opacity: 0.11;
			}
			.landscape .art-line {
				stroke-dasharray: 1;
				stroke-dashoffset: 0;
			}
			@media (prefers-reduced-motion: no-preference) {
				.flipped .landscape .art-line {
					animation: trace-mountains ${unsafeCSS(OUTDOOR_DRAW_DURATION)} ${unsafeCSS(OUTDOOR_DRAW_EASING)}
						both;
				}
				.flipped .landscape .trail-ridge-detail {
					animation-delay: ${unsafeCSS(OUTDOOR_MOUNTAIN_DELAY)};
				}
				.flipped .landscape .trail-bike-frame .art-line {
					animation-delay: ${unsafeCSS(OUTDOOR_BIKE_FRAME_DELAY)};
				}
				.flipped .landscape .trail-bike-wheels .art-line {
					animation-delay: ${unsafeCSS(OUTDOOR_BIKE_WHEEL_DELAY)};
				}
			}
			@keyframes trace-mountains {
				from {
					stroke-dashoffset: 1;
				}
				to {
					stroke-dashoffset: 0;
				}
			}
			.foil {
				position: absolute;
				inset: 0;
				pointer-events: none;
				background: repeating-linear-gradient(
					115deg,
					transparent 0%,
					color-mix(in srgb, var(--base-accent) 10%, transparent) 18%,
					color-mix(in srgb, var(--accent-secondary) 12%, transparent) 30%,
					transparent 45%
				);
				background-size: 250% 250%;
				background-position: var(--shine-x, 50%) var(--shine-y, 50%);
				mix-blend-mode: screen;
				opacity: 0;
				transition: opacity 0.3s;
			}
			:host([tracking]) .foil {
				opacity: 1;
			}
			.portrait {
				position: absolute;
				inset: 0;
				overflow: hidden;
			}
			::slotted(img) {
				width: 100%;
				height: auto;
				display: block;
				transform: scale(1.08);
				transform-origin: 50% 12%;
			}
			.label {
				text-align: center;
				position: absolute;
				inset: auto 0 0;
				padding: 72px 22px 22px;
				color: #f2e8f7;
				background: linear-gradient(transparent, rgba(12, 6, 22, 0.9) 58%, rgba(12, 6, 22, 0.96));
			}
			.serial {
				display: block;
				font: 10px/1.5 var(--font-family-mono);
				letter-spacing: 0.12em;
				color: color-mix(in srgb, var(--base-accent) 55%, #f2e8f7);
			}
			.name {
				display: block;
				margin-top: 6px;
				font: 24px var(--font-family-headings);
				color: #f2e8f7;
			}
			.traits {
				margin: 8px 0 0;
				font: 10px/1.5 var(--font-family-mono);
				letter-spacing: 0.04em;
				white-space: nowrap;
				color: rgba(242, 232, 247, 0.85);
			}
			.flip-hint {
				position: absolute;
				right: 14px;
				bottom: 12px;
				z-index: 3;
				font: 13px/1 var(--font-family-mono);
				color: var(--base-accent);
				opacity: 0.45;
				transition:
					opacity 0.25s,
					transform 0.4s ease-out;
				pointer-events: none;
			}
			.front .flip-hint {
				color: color-mix(in srgb, var(--base-accent) 55%, #f2e8f7);
			}
			:host(:hover) .flip-hint {
				opacity: 1;
				transform: rotate(180deg);
			}
			:host(:focus-within) .flip-hint {
				opacity: 1;
			}
			@media (hover: none) {
				.flip-hint {
					opacity: 0.85;
				}
			}
			.back {
				text-align: center;
				transform: rotateY(180deg);
				padding: 22px;
				display: flex;
				flex-direction: column;
				background:
					radial-gradient(
							ellipse at 100% 0%,
							color-mix(in srgb, var(--base-accent) 28%, transparent),
							transparent 65%
						)
						padding-box,
					linear-gradient(var(--surface-background), var(--surface-background)) padding-box,
					linear-gradient(
							135deg,
							color-mix(in srgb, var(--base-accent) 45%, var(--base-text)),
							color-mix(in srgb, var(--base-accent) 65%, var(--base-background)) 25%,
							var(--base-accent) 45%,
							var(--accent-secondary) 65%,
							color-mix(in srgb, var(--base-accent) 50%, var(--base-background)) 85%,
							color-mix(in srgb, var(--base-accent) 70%, var(--base-text))
						)
						border-box;
			}
			.back-header {
				position: absolute;
				bottom: 10px;
				left: 14px;
			}
			.monogram {
				display: block;
				width: 24px;
				height: 22px;
				color: var(--base-accent);
			}
			.monogram svg {
				display: block;
				width: 100%;
				height: 100%;
			}
			.back .back-title {
				font: 500 23px/1.15 var(--font-family-headings);
				letter-spacing: -0.04em;
				margin: 10px 0 8px;
			}
			.back .back-title span {
				color: var(--base-accent);
			}
			.back dl {
				margin: 0;
			}
			.back dl div {
				border-top: 1px solid color-mix(in srgb, var(--base-accent) 22%, transparent);
				padding: 8px 0;
			}
			.back dt {
				color: var(--base-accent);
				font: 9px/1.4 var(--font-family-mono);
				letter-spacing: 0.12em;
				text-transform: uppercase;
			}
			.back dd {
				margin: 4px 0 0;
				font: 12px/1.5 var(--font-family-sans);
			}
			.landscape {
				width: 100%;
				height: 58px;
				min-height: 40px;
				flex-shrink: 1;
				margin-top: auto;
				color: var(--base-accent);
				opacity: 0.65;
			}
			.back-footer {
				margin: 8px 0 0;
				font: 9px/1.5 var(--font-family-mono);
				letter-spacing: 0.05em;
				color: var(--base-accent);
			}
			button {
				position: absolute;
				inset: 0;
				z-index: 1;
				width: 100%;
				height: 100%;
				border: 0;
				border-radius: 12px;
				corner-shape: squircle;
				padding: 0;
				background: transparent;
				cursor: pointer;
				-webkit-tap-highlight-color: transparent;
			}
			button:focus-visible {
				outline: 3px solid var(--base-accent);
				outline-offset: 8px;
			}
			@media (min-width: 48rem) {
				.surface.flipped {
					transform: scale(1.1);
				}
			}
			@container (max-width: 270px) {
				.back {
					padding: 18px;
				}
				.back .back-title {
					font-size: 19px;
					margin: 10px 0 6px;
				}
				.back dl div {
					padding: 5px 0;
				}
				.landscape {
					height: 44px;
				}
				.back-footer {
					font-size: 8px;
					letter-spacing: 0.02em;
					padding: 0 26px;
				}
				.monogram {
					width: 20px;
					height: 18px;
				}
				.back dd {
					font-size: 11px;
				}
				.name {
					font-size: 22px;
				}
				.traits {
					font-size: 8.5px;
				}
			}
			@media (prefers-reduced-motion: reduce) {
				.shine {
					animation: none;
					opacity: 0;
				}
				.surface,
				.tilt,
				.card,
				.foil,
				.lattice,
				.flip-hint {
					transition: none;
				}
				.surface.flipped,
				.tilt,
				:host(:hover) .flip-hint {
					transform: none;
				}
			}
		`,
	];

	override render() {
		return html`<div
			class="stage"
			@pointermove=${(event: PointerEvent) => this.tilt(event)}
			@pointerleave=${() => this.resetTilt()}
			@pointercancel=${() => this.resetTilt()}
		>
			<div class="surface ${this.flipped ? 'flipped' : ''}">
				<div class="tilt">
					<div class="card">
						<div class="face front" ?inert=${this.flipped} aria-hidden=${this.flipped}>
							<div class="portrait"><slot name="front-image"></slot></div>
							<div class="label">
								<span class="serial">SHIPPING SINCE 1996</span>
								<span class="name">Eric Amodio</span>
								<p class="traits">BUILDER · ENTREPRENEUR · EXPLORER</p>
							</div>
							<div class="foil" aria-hidden="true"></div>
							<div class="lattice" aria-hidden="true"></div>
							<div class="shine" aria-hidden="true"></div>
							<span class="flip-hint" aria-hidden="true">↻</span>
						</div>
						<div class="face back" ?inert=${!this.flipped} aria-hidden=${!this.flipped} id="card-details">
							<div class="back-header">
								<span class="monogram" aria-hidden="true"
									><svg viewBox="6 8 42 36" fill="none">
										<path
											fill="currentColor"
											d="M37.71 18.02a2 2 0 0 1 2.22 1.46l4.14 15.46a2 2 0 0 1-3.86 1.03l-3.29-12.26L31.65 30H34l.2.01A2 2 0 0 1 34 34H28.3l-4.76 5.67a2 2 0 0 1-3.06-2.57l2.6-3.1H10a2 2 0 0 1-1.52-3.3l1.85-2.2h5.3L14.35 30h12.07l9.47-11.29a2 2 0 0 1 1.82-.69Z"
										/>
										<path
											fill="currentColor"
											d="M16.8 21H26a2 2 0 0 1 0 4H13.44L16.8 21ZM42 12a2 2 0 0 1 0 4H26.35l-1.26 1.5h-5.27l4.09-4.8c.3-.35.68-.56 1.09-.65V12h17Z"
										/></svg
								></span>
							</div>
							<p class="back-title">Always <span>exploring.</span></p>
							<dl>
								<div>
									<dt>At home</dt>
									<dd>Dad. Husband. Family first.</dd>
								</div>
								<div>
									<dt>Off hours</dt>
									<dd>Hacking on open source, watch faces, and home automation.</dd>
								</div>
								<div>
									<dt>Outside</dt>
									<dd>On my bike, as often as I can.</dd>
								</div>
								<div>
									<dt>Far away</dt>
									<dd>New places. New adventures.</dd>
								</div>
							</dl>
							<div class="lattice" aria-hidden="true"></div>
							<svg class="landscape" viewBox=${OUTDOOR_ART_VIEWBOX} fill="none" aria-hidden="true">
								<g class="trail-mountains" stroke="currentColor" stroke-width="1">
									<path class="trail-ridge art-line" d=${OUTDOOR_MOUNTAIN_RIDGE} pathLength="1" />
									${OUTDOOR_MOUNTAIN_DETAILS.map(d => svg`<path class="trail-ridge-detail art-line" d=${d} pathLength="1" />`)}
								</g>
								<g
									class="trail-bike"
									transform="translate(105.5 55) scale(0.48)"
									stroke="currentColor"
									stroke-width="2.2"
									stroke-linecap="round"
									stroke-linejoin="round"
								>
									<g class="trail-bike-frame">
										<path class="art-line" d=${OUTDOOR_BIKE.frame} pathLength="1" />
										<path class="art-line" d=${OUTDOOR_BIKE.seatPost} pathLength="1" />
										<path class="art-line" d=${OUTDOOR_BIKE.saddle} pathLength="1" />
										<path class="art-line" d=${OUTDOOR_BIKE.crank} pathLength="1" />
										<path class="art-line" d=${OUTDOOR_BIKE.handlebar} pathLength="1" />
									</g>
									<g class="trail-bike-wheels">
										<circle
											class="art-line"
											cx=${OUTDOOR_BIKE.rearWheel.cx}
											cy=${OUTDOOR_BIKE.rearWheel.cy}
											r=${OUTDOOR_BIKE.rearWheel.r}
											pathLength="1"
										/>
										<circle
											class="art-line"
											cx=${OUTDOOR_BIKE.frontWheel.cx}
											cy=${OUTDOOR_BIKE.frontWheel.cy}
											r=${OUTDOOR_BIKE.frontWheel.r}
											pathLength="1"
										/>
									</g>
								</g>
							</svg>
							<p class="back-footer">IMAGINE. SHIP. GET OUTSIDE.</p>
							<div class="shine" aria-hidden="true"></div>
							<span class="flip-hint" aria-hidden="true">↻</span>
						</div>
					</div>
				</div>
			</div>
			<button
				type="button"
				aria-label=${this.flipped ? 'Flip back to Eric’s portrait' : 'Flip Eric’s card'}
				aria-expanded=${this.flipped}
				aria-controls="card-details"
				@click=${() => this.flip()}
			></button>
		</div>`;
	}
}
declare global {
	interface HTMLElementTagNameMap {
		'ea-dev-card': DevCard;
	}
}
