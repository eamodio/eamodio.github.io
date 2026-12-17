import { css, html, svg } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { BaseElement } from './base/base-element.js';

const thoughts = [
	'I build things.',
	'I build tools for developers.',
	'I build in the open.',
	'I build with agents.',
	'I build teams, too.',
];

@customElement('ea-builder-line')
export class BuilderLine extends BaseElement {
	@state() private index = 0;
	@state() private visual = thoughts[0]!;
	@state() private paused = false;
	private frame = 0;
	private timer = 0;
	private visible = false;

	protected override get enablePrefersReducedMotionTracking(): boolean {
		return true;
	}

	protected override onReducedMotionChange(): void {
		this.syncMotion();
		this.requestUpdate();
	}

	override connectedCallback() {
		super.connectedCallback();
		document.addEventListener('visibilitychange', this.syncMotion);
		this.addDisposable(() => document.removeEventListener('visibilitychange', this.syncMotion));
		const observer = new IntersectionObserver(entries => {
			this.visible = entries[0]?.isIntersecting ?? false;
			this.syncMotion();
		});
		observer.observe(this.closest('.hero') ?? this);
		this.addDisposable(() => observer.disconnect());
		this.addDisposable(() => this.stop());
		this.syncMotion();
	}

	private stop() {
		clearTimeout(this.timer);
		cancelAnimationFrame(this.frame);
		this.visual = thoughts[this.index]!;
		this.removeAttribute('motion-active');
	}

	private syncMotion = () => {
		this.stop();
		if (!this.isConnected || this.paused || this.prefersReducedMotion || !this.visible || document.hidden) return;
		this.setAttribute('motion-active', '');
		this.timer = window.setTimeout(() => this.next(), 4000);
	};

	private next() {
		const previous = thoughts[this.index]!;
		this.index = (this.index + 1) % thoughts.length;
		const target = thoughts[this.index]!;
		let prefix = 0;
		while (prefix < Math.min(previous.length, target.length) && previous[prefix] === target[prefix]) prefix++;
		this.visual = target.slice(0, prefix);
		const start = performance.now();
		const animate = (now: number) => {
			const progress = Math.min(1, (now - start) / 580);
			const revealed = prefix + Math.floor((target.length - prefix) * progress);
			this.visual = target.slice(0, revealed);
			if (progress < 1) this.frame = requestAnimationFrame(animate);
			else this.syncMotion();
		};
		this.frame = requestAnimationFrame(animate);
	}

	static override styles = [
		...BaseElement.styles,
		css`
			:host {
				display: block;
				margin-bottom: 20px;
			}
			.line {
				display: flex;
				align-items: center;
				gap: 12px;
			}
			.words {
				display: grid;
				align-items: start;
				flex: 1;
				min-width: 0;
				min-height: 75px;
				font: 500 var(--builder-font-size, clamp(18px, 2.1vw, 25px))/var(--builder-line-height, 1.5)
					var(--font-family-headings);
				color: var(--base-accent);
			}
			.words > span {
				grid-area: 1 / 1;
			}
			.glyph--edge {
				text-shadow: 0 0 0.3em currentColor;
				opacity: 0.75;
			}
			.measure {
				visibility: hidden;
			}
			button {
				flex-shrink: 0;
				display: grid;
				place-items: center;
				width: 32px;
				height: 44px;
				border: 0;
				border-radius: 4px;
				corner-shape: squircle;
				padding: 0;
				color: var(--text-muted);
				background: transparent;
				cursor: pointer;
			}
			button:hover {
				color: var(--base-accent);
			}
			button:focus-visible {
				outline: 2px solid var(--base-accent);
				outline-offset: 2px;
			}
			button svg {
				width: 13px;
				height: 13px;
			}
			@media (hover: hover) {
				button {
					opacity: 0;
					transition: opacity 0.2s;
				}
				.line:hover button,
				button:focus-visible,
				button[aria-pressed='true'] {
					opacity: 1;
				}
			}
			@media (prefers-reduced-motion: reduce) {
				button {
					transition: none;
				}
			}
		`,
	];

	private renderThought(target: string, visual: string) {
		if (!visual || visual === target) return visual;
		return html`${visual.slice(0, -1)}<span class="glyph--edge">${visual.slice(-1)}</span>`;
	}

	override render() {
		return html`<div class="line">
				<div class="words" aria-hidden="true">
					${thoughts.map(thought => html`<span class="measure">${this.renderThought(thought, thought)}</span>`)}
					<span class="thought">${this.renderThought(thoughts[this.index]!, this.visual)}</span>
				</div>
				${
					this.prefersReducedMotion
						? ''
						: html`<button
								type="button"
								aria-label=${this.paused ? 'Resume hero animations' : 'Pause hero animations'}
								aria-pressed=${this.paused}
								@click=${() => {
									this.paused = !this.paused;
									this.syncMotion();
								}}
							>
								<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
									${
										this.paused
											? svg`<path d="m4 2 10 6-10 6z" />`
											: svg`<path d="M3 2h3v12H3zm7 0h3v12h-3z" />`
									}
								</svg>
							</button>`
				}
			</div>
			<span class="sr-only"
				>I build things. Tools for developers, open source, with agents, and teams, too.</span
			>`;
	}
}
declare global {
	interface HTMLElementTagNameMap {
		'ea-builder-line': BuilderLine;
	}
}
