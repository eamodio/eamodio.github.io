import { type PropertyValues, css, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { BaseElement } from './base/base-element.js';
import type { LogStatus, LogStatusBranch, LogStatusStep } from './log-status.js';
import type { BlameLine } from './blame-line.js';
import './log-status.js';
import {
	type StoryLogEntry,
	renderCurrentLine,
	renderGraphSvg,
	renderTooltip,
	storyLogGraphStyles,
} from './story-log-graph.js';
import {
	type GraphGeometry,
	type GraphLayout,
	DEFAULT_BRANCH,
	DEFAULT_COLOR,
	LANE_WIDTH_NARROW,
	LANE_WIDTH_WIDE,
	branchOf,
	branchJunctions,
	computeLayout,
	emptyLayout,
	laneX,
} from '../utils/commit-graph.js';
import { createDisposable } from '../utils/disposable.js';
import { elapsedSince, onMediaQuery } from '../utils/function.js';
import { logChapters } from '../data/log.js';
import type { BranchSpec } from '../types.js';

const GRAPH_LEFT_PAD = 14;
const GRAPH_LEFT_PAD_NARROW = 8;
const GRAPH_GUTTER = 24;
const GRAPH_GUTTER_NARROW = 14;
const MAX_GLIDE_DISTANCE = 180;
const READ_LINE = 0.7;
const CURRENT_LINE = 0.55;
const STEP_SETTLE_MS = 1200;

function blameFor(entry: StoryLogEntry): string {
	let when: string | undefined;
	if (entry.blame?.when) {
		when = entry.blame.when;
	} else if (entry.kind === 'now') {
		when = 'just now';
	} else if (entry.date) {
		when = elapsedSince(entry.date);
	} else if (/^growing up$/i.test(entry.label)) {
		when = 'growing up';
	} else {
		const year = /\b(1[89]|20)\d{2}\b/.exec(entry.label)?.[0];
		when = year ? elapsedSince(year) : undefined;
	}
	return when ? `Eric Amodio, ${when}` : 'Eric Amodio';
}

@customElement('ea-story-log')
export class StoryLog extends BaseElement {
	static override styles = [
		...BaseElement.styles,
		css`
			:host {
				display: block;
				position: relative;
				/* KEEP: contains the current-line band's negative z-index between rows and page background. */
				isolation: isolate;
			}
		`,
		storyLogGraphStyles,
	];

	@property({ type: Array })
	entries: StoryLogEntry[] = [];

	@property({ type: Array })
	branches: BranchSpec[] = [];

	@state()
	private _nodeYs: number[] = [];

	@state()
	private _graphHeight = 0;

	@state()
	private _laneWidth = LANE_WIDTH_WIDE;

	@state() private _hovered: number | null = null;
	@state() private _hoverSource: 'node' | 'row' = 'node';

	@state()
	private _collapsed = false;

	@state()
	private _curated = true;

	@state()
	private _current = -1;

	private _layout: GraphLayout = emptyLayout;
	private _allRows: HTMLElement[] = [];
	private _activeEntries: StoryLogEntry[] = [];
	private _rows: HTMLElement[] = [];
	private _rowIndex = new Map<Element, number>();
	private _committedRows = new Set<HTMLElement>();
	private _revealing = new Set<number>();
	private _pendingEffects = new Set<number>();
	private _revealTimers = new Map<number, number>();
	private _effectAnimations = new Set<Animation>();
	private _lastRevealScroll = 0;
	private _drawProgress = new Map<string, number>();
	private _branchBounds: { path: SVGPathElement; key: string; y: number; height: number }[] = [];
	private _titleBoxes: { top: number; height: number }[] = [];
	private _blames = new Map<string, string>();
	private _status: LogStatus | undefined;
	private _statusBranches: LogStatusBranch[] = [];
	private _scheduleScroll: (() => void) | undefined;
	private _stepTarget: number | undefined;
	private _stepTimer: number | undefined;
	private _headJumpKey = 0;
	private _lastHeadPos: { x: number; y: number } | undefined;

	protected override get enablePrefersReducedMotionTracking(): boolean {
		return true;
	}

	protected override onReducedMotionChange(): void {
		if (this.prefersReducedMotion) {
			this.clearRevealEffects();
			for (let index = 0; index < this._rows.length; index++) this.commitRow(index);
		}
		this.requestUpdate();
	}

	override connectedCallback(): void {
		super.connectedCallback();

		this.addDisposable(
			onMediaQuery(`(min-width: 48rem)`, matches => {
				this._laneWidth = matches ? LANE_WIDTH_WIDE : LANE_WIDTH_NARROW;
			}),
		);

		this._allRows = [...this.querySelectorAll<HTMLElement>('.log-row')];
		const hashRow = this.targetRowForHash(window.location.hash);
		const hasOlder = this._allRows.some(row => row.hasAttribute('data-older'));
		this._collapsed = hasOlder && !hashRow?.hasAttribute('data-older');
		this._curated = hashRow?.dataset.size !== 'tiny';
		this.applyFilters();
		if (hashRow && this._curated) {
			hashRow.scrollIntoView({ behavior: 'instant', block: 'start' });
		}
		this.setAttribute('data-reveal-ready', '');

		const expandButton = this.querySelector<HTMLButtonElement>('[data-log-expand]');
		const onExpandClick = () => this.expand();
		expandButton?.addEventListener('click', onExpandClick);

		const onHashChange = () => {
			this.revealRowForHash(window.location.hash);
		};
		window.addEventListener('hashchange', onHashChange);

		const onDocumentClick = (event: MouseEvent) => {
			if ((!this._collapsed && !this._curated) || event.defaultPrevented) return;
			const link =
				event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
			const href = link?.getAttribute('href');
			if (href) {
				this.revealRowForHash(href);
			}
		};
		document.addEventListener('click', onDocumentClick);

		const onPointerOver = (event: PointerEvent) => {
			if (event.pointerType === 'touch') return;
			const headerEl =
				event.target instanceof Element
					? event.target.closest<HTMLElement>('.log-row__meta, .log-row__pills, .log-row__title')
					: null;
			const row = headerEl?.closest<HTMLElement>('.log-row') ?? null;
			const index = row ? this._rowIndex.get(row) : undefined;
			if (index != null) {
				this.setHover(index, 'row');
				if (event.pointerType === 'mouse' && row) {
					const blame = row.querySelector<BlameLine>('ea-blame');
					if (blame && event.target instanceof Node && !blame.contains(event.target)) {
						const titleBottom = row
							.querySelector<HTMLElement>('.log-row__title')
							?.getBoundingClientRect().bottom;
						if (headerEl?.classList.contains('log-row__title')) {
							blame.scheduleOpen(event.clientX, titleBottom);
						} else {
							blame.openAt(event.clientX, titleBottom);
						}
					}
				}
			} else if (this._hoverSource === 'row') {
				this.setHover(null);
			}
		};
		const onPointerLeave = () => {
			if (this._hoverSource === 'row') this.setHover(null);
		};
		const onHeaderClick = (event: MouseEvent) => {
			if (event.defaultPrevented || !(event.target instanceof Element)) return;
			if (event.target.closest('a, button, ea-blame')) return;
			const headerEl = event.target.closest<HTMLElement>('.log-row__meta, .log-row__title, .log-row__pills');
			if (!headerEl) return;
			const row = headerEl.closest<HTMLElement>('.log-row');
			const index = row ? this._rowIndex.get(row) : undefined;
			if (index == null) return;
			row?.querySelector<BlameLine>('ea-blame')?.close();
			this.scrollToEntry(index);
			if (row?.id) history.replaceState(null, '', `#${row.id}`);
		};
		this.addEventListener('pointerover', onPointerOver);
		this.addEventListener('pointerleave', onPointerLeave);
		this.addEventListener('click', onHeaderClick);

		this.addDisposable(
			createDisposable(() => {
				expandButton?.removeEventListener('click', onExpandClick);
				window.removeEventListener('hashchange', onHashChange);
				document.removeEventListener('click', onDocumentClick);
				this.removeEventListener('pointerover', onPointerOver);
				this.removeEventListener('pointerleave', onPointerLeave);
				this.removeEventListener('click', onHeaderClick);
			}),
		);

		const resizeObserver = new ResizeObserver(() => this.measure());
		resizeObserver.observe(this);
		for (const row of this._allRows) {
			resizeObserver.observe(row);
		}
		this.addDisposable(createDisposable(() => resizeObserver.disconnect()));

		void document.fonts.ready.then(() => {
			if (!this.isConnected) return;
			this.measure();
		});

		this.setupStatus();
		this.setupScroll();
		this.setupKeyboard();
	}

	override disconnectedCallback(): void {
		super.disconnectedCallback();

		this.clearRevealEffects();
		this.removeAttribute('data-reveal-ready');
		this.removeAttribute('data-collapsed');
		this.removeAttribute('data-curated');
		this.setCurrent(-1);
		this.clearStepTarget();
		this._allRows = [];
		this._activeEntries = [];
		this._rows = [];
		this._rowIndex.clear();
		this._committedRows.clear();
		this._drawProgress.clear();
		this._branchBounds = [];
	}

	private syncActiveEntries(): void {
		if (this.entries.length === this._allRows.length) {
			const visible = new Set(this._rows);
			this._activeEntries = this.entries.filter((_, index) => visible.has(this._allRows[index]!));
		} else {
			this._activeEntries = this.entries.filter(entry => !this._curated || entry.size !== 'tiny');
		}
	}

	private targetRowForHash(hash: string): HTMLElement | null {
		if (!hash || hash.length < 2) return null;
		let id: string;
		try {
			id = decodeURIComponent(hash.slice(1));
		} catch {
			return null;
		}
		const target = document.getElementById(id);
		if (!target || !this.contains(target)) return null;
		return target.closest<HTMLElement>('.log-row');
	}

	private revealRowForHash(hash: string): void {
		const row = this.targetRowForHash(hash);
		if (!row) return;
		const needsExpand = this._collapsed && row.hasAttribute('data-older');
		const needsUncurate = this._curated && row.dataset.size === 'tiny';
		if (!needsExpand && !needsUncurate) return;
		if (needsExpand) this._collapsed = false;
		if (needsUncurate) this._curated = false;
		this.refreshAfterFilterChange();
	}

	private applyFilters(): void {
		this.toggleAttribute('data-collapsed', this._collapsed);
		this.toggleAttribute('data-curated', this._curated);
		const more = this.querySelector<HTMLElement>('[data-log-more]');
		if (more) {
			more.hidden = !this._collapsed;
		}
		const olderCountEl = this.querySelector<HTMLElement>('[data-log-older-count]');
		if (olderCountEl) {
			const olderVisibleCount = this._allRows.filter(
				row => row.hasAttribute('data-older') && (!this._curated || row.dataset.size !== 'tiny'),
			).length;
			olderCountEl.textContent = String(olderVisibleCount);
		}
		this._rows = this._allRows.filter(
			row =>
				(!this._collapsed || !row.hasAttribute('data-older')) &&
				(!this._curated || row.dataset.size !== 'tiny'),
		);
		this._rowIndex.clear();
		for (const [index, row] of this._rows.entries()) {
			this._rowIndex.set(row, index);
			if (row.classList.contains('is-committed')) {
				this._committedRows.add(row);
			}
		}
		this.syncActiveEntries();
	}

	private commitVisibleAboveReadLine(): void {
		const threshold = window.innerHeight * READ_LINE;
		for (let index = 0; index < this._rows.length; index++) {
			const row = this._rows[index]!;
			if (this._committedRows.has(row)) continue;
			if (this.prefersReducedMotion || row.getBoundingClientRect().top <= threshold) {
				this.commitRow(index, false);
			}
		}
	}

	private refreshAfterFilterChange(anchor?: { row: HTMLElement; top: number }): void {
		this.setHover(null);
		this.clearStepTarget();
		this.clearRevealEffects();
		if (this._current >= 0) {
			this._rows[this._current]?.classList.remove('is-current');
			this._current = -1;
			this._lastHeadPos = undefined;
			this.removeAttribute('data-current-branch');
		}
		this.applyFilters();
		this._drawProgress.clear();
		const tipBranch = this._activeEntries[0]?.branch ?? DEFAULT_BRANCH;
		this._layout = computeLayout(this.committedEntries, this.branches, tipBranch);
		this.requestUpdate();
		void this.updateComplete.then(() => {
			if (!this.isConnected) return;
			if (anchor) {
				const newTop = anchor.row.getBoundingClientRect().top;
				const delta = newTop - anchor.top;
				if (Math.abs(delta) > 0.5) {
					window.scrollBy(0, delta);
				}
			}
			this.measure();
			this.commitVisibleAboveReadLine();
			this.applyCommittedState();
			this.cacheBranchBounds();
			const hostRect = this.getBoundingClientRect();
			this.updateJsDraw(hostRect.top + window.scrollY);
			this.updateCurrent(hostRect);
			this.syncStatus();
		});
	}

	public expand(): void {
		if (!this._collapsed) return;
		this._collapsed = false;
		this.refreshAfterFilterChange();
	}

	public toggleCurated(): void {
		const nextCurated = !this._curated;
		let anchorRow: HTMLElement | undefined;
		if (this._current >= 0) {
			const currentRow = this._rows[this._current];
			if (currentRow && (!nextCurated || currentRow.dataset.size !== 'tiny')) {
				anchorRow = currentRow;
			} else {
				for (let i = this._current - 1; i >= 0; i--) {
					if (this._rows[i]?.dataset.size !== 'tiny') {
						anchorRow = this._rows[i];
						break;
					}
				}
				if (!anchorRow) {
					for (let i = this._current + 1; i < this._rows.length; i++) {
						if (this._rows[i]?.dataset.size !== 'tiny') {
							anchorRow = this._rows[i];
							break;
						}
					}
				}
			}
		}
		const anchor = anchorRow ? { row: anchorRow, top: anchorRow.getBoundingClientRect().top } : undefined;
		this._curated = nextCurated;
		this.refreshAfterFilterChange(anchor);
	}

	protected override willUpdate(changed: PropertyValues): void {
		if (changed.has('entries')) {
			this._blames = new Map(this.entries.map(entry => [entry.slug, blameFor(entry)]));
			this.syncActiveEntries();
		}
		if (changed.has('entries') || changed.has('branches') || changed.has('_collapsed') || changed.has('_curated')) {
			const tipBranch = this._activeEntries[0]?.branch ?? DEFAULT_BRANCH;
			this._layout = computeLayout(this.committedEntries, this.branches, tipBranch);
		}
		if (changed.has('entries') || changed.has('branches')) {
			this._statusBranches = this.buildStatusBranches();
		}
	}

	protected override updated(changed: PropertyValues): void {
		const layoutChanged =
			changed.has('entries') ||
			changed.has('branches') ||
			changed.has('_laneWidth') ||
			changed.has('_collapsed') ||
			changed.has('_curated');

		if (layoutChanged) {
			this.style.setProperty('--graph-width', `${this.graphWidth}px`);
			this.style.setProperty('--graph-left-pad', `${this.graphLeftPad}px`);
		}
		if (changed.has('entries') || changed.has('branches') || changed.has('_collapsed') || changed.has('_curated')) {
			this.syncStatus();
		}
		if (layoutChanged) {
			this.measure();
		}
		this.applyCommittedState();
		if (layoutChanged || changed.has('_nodeYs') || changed.has('_graphHeight')) {
			this.cacheBranchBounds();
			this.updateJsDraw();
		}
		if (this._nodeYs.length === this._activeEntries.length) {
			for (const index of this._pendingEffects) this.playCommitEffect(index);
			this._pendingEffects.clear();
		}
	}

	private measure(): void {
		const rows = this._rows;
		if (!rows.length || rows.length !== this._activeEntries.length) return;

		const hostRect = this.getBoundingClientRect();
		const ys: number[] = [];
		const boxes: { top: number; height: number }[] = [];
		const dateOffsets: { row: HTMLElement; offset: number }[] = [];
		for (const row of rows) {
			const target = row.querySelector<HTMLElement>('.log-row__title') ?? row;
			const rect = target.getBoundingClientRect();
			const lineHeight = Number.parseFloat(getComputedStyle(target).lineHeight);
			const line = Number.isFinite(lineHeight) ? Math.min(lineHeight, rect.height) : rect.height;
			ys.push(Math.round((rect.top - hostRect.top + line / 2) * 100) / 100);
			boxes.push({ top: Math.round(rect.top - hostRect.top), height: Math.round(rect.height) });

			const meta = row.querySelector<HTMLElement>('.log-row__meta');
			const dateEl = meta?.querySelector<HTMLElement>('.log-row__date');
			if (meta && dateEl) {
				const metaRect = meta.getBoundingClientRect();
				const dateHeight = dateEl.getBoundingClientRect().height;
				const offset = Math.max(0, Math.round(rect.top - metaRect.top + line / 2 - dateHeight / 2));
				dateOffsets.push({ row, offset });
			}
		}

		for (const { row, offset } of dateOffsets) {
			row.style.setProperty('--date-offset', `${offset}px`);
		}

		const height = Math.round(hostRect.height * 100) / 100;
		if (height !== this._graphHeight) {
			this._graphHeight = height;
		}
		if (
			ys.length !== this._nodeYs.length ||
			ys.some((y, i) => y !== this._nodeYs[i]) ||
			boxes.some((box, i) => box.top !== this._titleBoxes[i]?.top || box.height !== this._titleBoxes[i]?.height)
		) {
			this._titleBoxes = boxes;
			this._nodeYs = ys;
			this._scheduleScroll?.();
		}
	}

	private setupScroll(): void {
		let frame = 0;
		this._lastRevealScroll = window.scrollY;
		const onFrame = (initial = false) => {
			frame = 0;
			const hostRect = this.getBoundingClientRect();
			const jump = Math.abs(window.scrollY - this._lastRevealScroll) > window.innerHeight * 0.55;
			this._lastRevealScroll = window.scrollY;
			if (jump) this.clearRevealEffects();
			const threshold = window.innerHeight * READ_LINE;
			for (let index = 0; index < this._rows.length; index++) {
				const row = this._rows[index]!;
				if (this._committedRows.has(row)) continue;
				const top = row.getBoundingClientRect().top;
				if (this.prefersReducedMotion || top <= threshold) {
					this.commitRow(index, !initial && !jump && !this.prefersReducedMotion && top > 84);
				}
			}
			this.updateCurrent(hostRect);
			this.updateJsDraw(hostRect.top + window.scrollY);
		};
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(() => onFrame());
		};
		const onScroll = () => {
			if (this._hovered != null) {
				this.setHover(null);
			}
			schedule();
		};
		this._scheduleScroll = schedule;
		const focus = (event: FocusEvent) => {
			const row = event.target instanceof Element ? event.target.closest('.log-row') : null;
			const index = row ? this._rowIndex.get(row) : undefined;
			if (index == null) return;
			for (let i = 0; i <= index; i++) this.commitRow(i);
		};
		// KEEP: wait one frame so Lit has rendered the slot; unslotted rows have zero-size bounds.
		frame = requestAnimationFrame(() => onFrame(true));
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', schedule, { passive: true });
		this.addEventListener('focusin', focus);
		this.addDisposable(() => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', schedule);
			this.removeEventListener('focusin', focus);
			cancelAnimationFrame(frame);
			this._scheduleScroll = undefined;
		});
	}

	private commitRow(index: number, animate = false): void {
		const row = this._rows[index];
		if (!row || this._committedRows.has(row)) return;
		this._committedRows.add(row);
		row.classList.add('is-committed');
		if (animate && this._revealing.size < 4) {
			row.classList.add('is-revealing');
			this._revealing.add(index);
			this._pendingEffects.add(index);
			this._revealTimers.set(
				index,
				window.setTimeout(() => {
					row.classList.remove('is-revealing');
					this._revealing.delete(index);
					this._revealTimers.delete(index);
					this.applyCommittedState();
				}, 1200),
			);
		} else {
			row.classList.add('is-catchup');
		}
		this.requestUpdate();
	}

	private clearRevealEffects(): void {
		for (const timer of this._revealTimers.values()) clearTimeout(timer);
		this._revealTimers.clear();
		for (const index of this._revealing) {
			this._rows[index]?.classList.remove('is-revealing');
			this._rows[index]?.classList.add('is-catchup');
		}
		this._revealing.clear();
		this._pendingEffects.clear();
		for (const animation of this._effectAnimations) animation.cancel();
		this._effectAnimations.clear();
		for (const effect of this.renderRoot.querySelectorAll('.commit-effect')) effect.remove();
		this.applyCommittedState();
	}

	private playCommitEffect(index: number): void {
		if (this.prefersReducedMotion || !this._revealing.has(index)) return;
		const entry = this._activeEntries[index];
		const y = this._nodeYs[index];
		const graph = this.renderRoot.querySelector<SVGSVGElement>('svg.graph');
		if (!entry || y == null || !graph) return;
		const committedIndex = this._activeEntries.slice(0, index + 1).filter(item => item.kind !== 'now').length - 1;
		const lanes = new Set([entry.branch ?? DEFAULT_BRANCH]);
		let junction = false;
		for (const branch of this._layout.branches.values()) {
			const points = branchJunctions(this._layout, branch, this.geometry);
			for (const point of [points.fork, points.merge]) {
				if (point?.row !== committedIndex || entry.kind === 'now') continue;
				lanes.add(branch.spec.name);
				lanes.add(point.on);
				junction = true;
			}
		}
		const ns = 'http://www.w3.org/2000/svg';
		const animate = (element: SVGElement, frames: Keyframe[], options: KeyframeAnimationOptions) => {
			element.classList.add('commit-effect');
			graph.append(element);
			const animation = element.animate(frames, options);
			this._effectAnimations.add(animation);
			const cleanup = () => {
				element.remove();
				this._effectAnimations.delete(animation);
			};
			animation.onfinish = cleanup;
			animation.oncancel = cleanup;
		};
		for (const path of this.renderRoot.querySelectorAll<SVGPathElement>('.branch')) {
			if (!lanes.has(path.dataset.branch ?? '')) continue;
			const bounds = path.getBBox();
			if (y < bounds.y - 1 || y > bounds.y + bounds.height + 1) continue;
			const length = path.getTotalLength();
			const ascending = path.getPointAtLength(0).y < path.getPointAtLength(length).y;
			const atY = (target: number) => {
				let low = 0,
					high = length;
				for (let i = 0; i < 18; i++) {
					const mid = (low + high) / 2;
					if (path.getPointAtLength(mid).y < target === ascending) low = mid;
					else high = mid;
				}
				return (low + high) / 2;
			};
			const start = atY(y - (junction ? 110 : 70));
			const end = atY(y + 32);
			if (Math.abs(end - start) < 2) continue;
			const points = Array.from({ length: 20 }, (_, i) =>
				path.getPointAtLength(start + ((end - start) * i) / 19),
			);
			const trace = document.createElementNS(ns, 'path');
			trace.setAttribute('d', points.map((point, i) => `${i ? 'L' : 'M'}${point.x} ${point.y}`).join(' '));
			trace.setAttribute('pathLength', '1');
			trace.setAttribute('fill', 'none');
			trace.setAttribute('stroke', path.style.stroke);
			trace.setAttribute('stroke-width', junction ? '4' : '3');
			trace.setAttribute('stroke-linecap', 'round');
			trace.style.strokeDasharray = '0.18 1';
			animate(
				trace,
				[
					{ strokeDashoffset: '0.18', opacity: 0 },
					{ opacity: 0.95, offset: 0.22 },
					{ strokeDashoffset: '-1', opacity: 0 },
				],
				{ duration: junction ? 800 : 650, easing: 'ease-out' },
			);
		}
		const color = branchOf(this._layout, entry)?.spec.color ?? DEFAULT_COLOR;
		const x = laneX(branchOf(this._layout, entry)?.lane ?? 0, this._laneWidth);
		const pulse = document.createElementNS(ns, 'circle');
		pulse.setAttribute('cx', String(x));
		pulse.setAttribute('cy', String(y));
		pulse.setAttribute('r', junction ? '12' : '9');
		pulse.setAttribute('fill', 'none');
		pulse.setAttribute('stroke', color);
		pulse.style.transformOrigin = `${x}px ${y}px`;
		animate(
			pulse,
			[
				{ transform: 'scale(0.45)', opacity: 0, strokeWidth: '3px' },
				{ opacity: 0.8, offset: 0.2 },
				{ transform: 'scale(1.9)', opacity: 0, strokeWidth: '0.5px' },
			],
			{ duration: 700, delay: 180, easing: 'ease-out', fill: 'backwards' },
		);
	}

	private updateCurrent(hostRect: DOMRect): void {
		const ys = this._nodeYs;
		const line = window.innerHeight * CURRENT_LINE;
		let index = -1;
		if (ys.length && ys.length === this._activeEntries.length && hostRect.top <= line && hostRect.bottom >= line) {
			index = 0;
			for (let i = 0; i < ys.length; i++) {
				const titleY = hostRect.top + ys[i]!;
				const prevTitleY = i > 0 ? hostRect.top + ys[i - 1]! : -Infinity;
				const prevIsFeature = i > 0 && this._activeEntries[i - 1]?.size === 'feature';
				const threshold = prevIsFeature ? titleY : (prevTitleY + titleY) / 2;
				if (threshold > line) break;
				index = i;
			}
		}
		this.setCurrent(index);
	}

	private setCurrent(index: number): void {
		if (index === this._current) return;

		this._rows[this._current]?.classList.remove('is-current');
		this._current = index;

		const entry = this._activeEntries[index];
		if (entry) {
			const layout = branchOf(this._layout, entry);
			const x = laneX(layout?.lane ?? 0, this._laneWidth);
			const y = this._nodeYs[index] ?? 0;
			const prev = this._lastHeadPos;
			if (!prev || prev.x !== x || Math.abs(prev.y - y) > MAX_GLIDE_DISTANCE) {
				this._headJumpKey++;
			}
			this._lastHeadPos = { x, y };

			this._rows[index]?.classList.add('is-current');
			this.setAttribute('data-current-branch', entry.branch ?? DEFAULT_BRANCH);
		} else {
			this._lastHeadPos = undefined;
			this.removeAttribute('data-current-branch');
		}
		if (index === this._stepTarget) {
			this.clearStepTarget();
		}
		this.syncStatus();
	}

	private setupStatus(): void {
		const status = document.createElement('ea-log-status');
		status.step = direction => this.step(direction);
		status.jump = slug => void this.jumpToSlug(slug);
		const onToggleDepth = () => this.toggleCurated();
		status.addEventListener('toggle-depth', onToggleDepth);
		document.body.append(status);
		this._status = status;
		this.addDisposable(
			createDisposable(() => {
				status.removeEventListener('toggle-depth', onToggleDepth);
				status.remove();
				this._status = undefined;
			}),
		);
	}

	private setupKeyboard(): void {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
			if (this._current < 0) return;

			let direction: LogStatusStep | undefined;
			if (event.key === 'ArrowDown' || event.key === 'j') direction = 1;
			else if (event.key === 'ArrowUp' || event.key === 'k') direction = -1;
			if (!direction) return;

			const path = event.composedPath();
			const target = path[0];
			if (
				target instanceof HTMLElement &&
				(target.isContentEditable ||
					target.closest('input, textarea, select, dialog[open], [role="dialog"], [role="menu"], details'))
			) {
				return;
			}
			if (
				path.some(
					node =>
						node instanceof HTMLElement &&
						node.matches('ea-theme-toggle, [role="menu"], dialog[open], [role="dialog"], details'),
				)
			) {
				return;
			}

			if (event.key === 'j' || event.key === 'k') {
				const inLogScope =
					target === document.body ||
					target === document.documentElement ||
					path.some(node => node === this || node === this._status);
				if (!inLogScope) return;
			} else if (!path.some(node => node === this._status)) {
				return;
			}

			const from = this._stepTarget ?? this._current;
			if ((direction === -1 && from <= 0) || (direction === 1 && from >= this._activeEntries.length - 1)) return;

			event.preventDefault();
			this.step(direction);
		};
		window.addEventListener('keydown', onKeyDown);
		this.addDisposable(createDisposable(() => window.removeEventListener('keydown', onKeyDown)));
	}

	private buildStatusBranches(): LogStatusBranch[] {
		const branchByName = new Map(this.branches.map(branch => [branch.name, branch]));
		const entryBySlug = new Map(this.entries.map(entry => [entry.slug, entry]));
		const items: LogStatusBranch[] = [];
		for (const chapter of logChapters) {
			const entry = entryBySlug.get(chapter.slug);
			if (!entry) continue;
			const spec = branchByName.get(chapter.branch);
			items.push({
				slug: chapter.slug,
				branch: spec?.label ?? chapter.branch,
				label: chapter.label,
				meta: entry.label,
				color: spec?.color ?? chapter.color,
			});
		}
		return items;
	}

	private syncStatus(): void {
		const status = this._status;
		if (!status) return;

		status.branches = this._statusBranches;
		status.showAll = !this._curated;
		status.hiddenCount = this._allRows.filter(
			row => (!this._collapsed || !row.hasAttribute('data-older')) && row.dataset.size === 'tiny',
		).length;

		const index = this._current;
		const entry = this._activeEntries[index];
		status.visible = entry != null;
		if (!entry) return;

		const spec = branchOf(this._layout, entry)?.spec;
		status.entry = {
			slug: entry.slug,
			label: entry.label,
			title: entry.title ?? '',
			branch: spec?.label ?? entry.branch ?? DEFAULT_BRANCH,
			tag: entry.tag,
			color: spec?.color ?? DEFAULT_COLOR,
		};
		status.blame = this._blames.get(entry.slug) ?? '';
		status.index = index;
		status.total = this._activeEntries.length;
	}

	private async jumpToSlug(slug: string): Promise<void> {
		const targetRow = this._allRows.find(row => row.dataset.slug === slug);
		const needsExpand = Boolean(this._collapsed && targetRow?.hasAttribute('data-older'));
		const needsUncurate = Boolean(this._curated && targetRow?.dataset.size === 'tiny');

		if (needsExpand || needsUncurate) {
			if (needsExpand) this._collapsed = false;
			if (needsUncurate) this._curated = false;
			this.refreshAfterFilterChange();
			await this.updateComplete;
			if (!this.isConnected) return;
			this.measure();
		}

		const index = this._activeEntries.findIndex(entry => entry.slug === slug);
		if (index < 0) return;

		if (this._nodeYs[index] != null) {
			this.scrollToEntry(index);
		} else {
			this._rows[index]?.scrollIntoView({
				behavior: this.prefersReducedMotion ? 'instant' : 'smooth',
				block: 'start',
			});
		}

		this._stepTarget = index;
		clearTimeout(this._stepTimer);
		this._stepTimer = window.setTimeout(() => this.clearStepTarget(), STEP_SETTLE_MS);

		const entry = this._activeEntries[index];
		if (entry) {
			this._status?.announce(`${entry.label}: ${entry.title ?? ''}`);
		}
	}

	private step(direction: LogStatusStep): void {
		const from = this._stepTarget ?? this._current;
		if (from < 0) return;

		const target = Math.min(this._activeEntries.length - 1, Math.max(0, from + direction));
		if (target === from) return;

		this.scrollToEntry(target);
		this._stepTarget = target;
		clearTimeout(this._stepTimer);
		this._stepTimer = window.setTimeout(() => this.clearStepTarget(), STEP_SETTLE_MS);

		const entry = this._activeEntries[target];
		if (entry) {
			this._status?.announce(`${entry.label}: ${entry.title ?? ''}`);
		}
	}

	private clearStepTarget(): void {
		clearTimeout(this._stepTimer);
		this._stepTimer = undefined;
		this._stepTarget = undefined;
	}

	private scrollToEntry(index: number): void {
		const y = this._nodeYs[index];
		if (y == null) return;

		const top = window.scrollY + this.getBoundingClientRect().top + y - window.innerHeight * CURRENT_LINE + 4;
		window.scrollTo({ top: Math.max(0, top), behavior: this.prefersReducedMotion ? 'instant' : 'smooth' });
	}

	private applyCommittedState(): void {
		const nodes = this.renderRoot.querySelectorAll<SVGGElement>('.node[data-row]');
		for (const node of nodes) {
			const index = Number(node.dataset.row);
			const row = this._rows[index];
			if (row && this._committedRows.has(row)) node.classList.add('is-committed');
			node.classList.toggle('is-revealing', this._revealing.has(index));
		}
	}

	private cacheBranchBounds(): void {
		const paths = this.renderRoot.querySelectorAll<SVGPathElement>('.branch');
		const bounds: { path: SVGPathElement; key: string; y: number; height: number }[] = [];
		for (const [index, path] of paths.entries()) {
			const bbox = path.getBBox();
			bounds.push({
				path,
				key: `${path.dataset.branch}:${index}`,
				y: bbox.y,
				height: bbox.height,
			});
		}
		this._branchBounds = bounds;
	}

	private updateJsDraw(hostTop?: number): void {
		if (!this._branchBounds.length) return;

		const top = hostTop ?? this.getBoundingClientRect().top + window.scrollY;
		const point = window.scrollY + window.innerHeight * READ_LINE;
		for (const { path, key, y, height } of this._branchBounds) {
			const pathTop = top + y;
			const pathBottom = pathTop + height;
			const span = pathBottom - pathTop;
			const progress = span > 0 ? Math.min(1, Math.max(0, (point - pathTop) / span)) : 1;
			const drawn = Math.max(progress, this._drawProgress.get(key) ?? 0);
			this._drawProgress.set(key, drawn);
			path.style.strokeDashoffset = String(drawn - 1);
		}
	}

	private get committedEntries(): StoryLogEntry[] {
		return this._activeEntries.filter(entry => entry.kind !== 'now');
	}

	private get geometry(): GraphGeometry {
		const rowCenters = this._nodeYs.filter((_, index) => this._activeEntries[index]?.kind !== 'now');
		return { rowCenters, height: this._graphHeight, laneWidth: this._laneWidth };
	}

	private get graphLeftPad(): number {
		return this._laneWidth === LANE_WIDTH_NARROW ? GRAPH_LEFT_PAD_NARROW : GRAPH_LEFT_PAD;
	}

	private get graphGutter(): number {
		return this._laneWidth === LANE_WIDTH_NARROW ? GRAPH_GUTTER_NARROW : GRAPH_GUTTER;
	}

	private get graphWidth(): number {
		return this.graphLeftPad + this._layout.lanes * this._laneWidth + this.graphGutter;
	}

	private setHover(index: number | null, source: 'node' | 'row' = 'node', clientX?: number): void {
		if (this._hovered === index && (index == null || this._hoverSource === source)) return;
		if (this._hovered != null) {
			const prevRow = this._rows[this._hovered];
			prevRow?.classList.remove('is-hovered');
			if (this._hovered !== index) {
				prevRow?.querySelector<BlameLine>('ea-blame')?.scheduleClose();
			}
		}
		this._hovered = index;
		this._hoverSource = source;
		if (index == null || source !== 'node') {
			this.removeAttribute('data-hover-branch');
			return;
		}
		const row = this._rows[index];
		row?.classList.add('is-hovered');
		if (clientX != null) {
			const titleBottom = row?.querySelector<HTMLElement>('.log-row__title')?.getBoundingClientRect().bottom;
			row?.querySelector<BlameLine>('ea-blame')?.openAt(clientX, titleBottom);
		}
		const branch = this._activeEntries[index]?.branch ?? DEFAULT_BRANCH;
		this.setAttribute('data-hover-branch', branch);
	}

	override render() {
		const width = Math.max(0, this.graphWidth - this.graphLeftPad);
		const height = this._graphHeight;
		const ready =
			this._nodeYs.length === this._activeEntries.length && this._activeEntries.length > 0 && height > 0;

		return html`
			${renderCurrentLine({
				ready,
				entries: this._activeEntries,
				layout: this._layout,
				nodeYs: this._nodeYs,
				titleBoxes: this._titleBoxes,
				current: this._current,
				headJumpKey: this._headJumpKey,
			})}
			${renderGraphSvg({
				ready,
				entries: this._activeEntries,
				layout: this._layout,
				geometry: this.geometry,
				nodeYs: this._nodeYs,
				width,
				height,
				laneWidth: this._laneWidth,
				current: this._current,
				hovered: this._hovered,
				hoveredBranch:
					this._hovered != null && this._hoverSource === 'node'
						? (this._activeEntries[this._hovered]?.branch ?? DEFAULT_BRANCH)
						: undefined,
				headJumpKey: this._headJumpKey,
				onNodeEnter: (index, clientX) => this.setHover(index, 'node', clientX),
				onNodeLeave: () => this.setHover(null),
				onNodeClick: index => this.scrollToEntry(index),
			})}
			${renderTooltip({
				entries: this._activeEntries,
				layout: this._layout,
				nodeYs: this._nodeYs,
				hovered: this._hovered,
				hoverSource: this._hoverSource,
				hasBlame: this._hovered != null && Boolean(this._rows[this._hovered]?.querySelector('ea-blame')),
				graphLeftPad: this.graphLeftPad,
				laneWidth: this._laneWidth,
			})}
			<slot></slot>
		`;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'ea-story-log': StoryLog;
	}
}
