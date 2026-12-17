import { LitElement } from 'lit';
import { baseStyles } from '../../styles/base.css.js';
import { onMediaQuery } from '../../utils/function.js';
import type { Disposable } from '../../utils/disposable.js';

export abstract class BaseElement extends LitElement {
	static override styles = baseStyles;

	private _disposables: (() => void)[] = [];
	protected prefersReducedMotion = false;

	protected get enablePrefersReducedMotionTracking(): boolean {
		return false;
	}

	override connectedCallback(): void {
		super.connectedCallback();

		if (this.enablePrefersReducedMotionTracking) {
			this.addDisposable(
				onMediaQuery('(prefers-reduced-motion: reduce)', matches => {
					this.prefersReducedMotion = matches;
					this.onReducedMotionChange?.(matches);
				}),
			);
		}
	}

	override disconnectedCallback(): void {
		super.disconnectedCallback();

		for (const dispose of this._disposables) {
			dispose();
		}
		this._disposables = [];
	}

	protected addDisposable<T extends Disposable | (() => void)>(disposable: T): T {
		this._disposables.push(typeof disposable === 'function' ? disposable : () => disposable.dispose());
		return disposable;
	}

	protected onReducedMotionChange?(prefersReduced: boolean): void;
}
