import { type SVGTemplateResult, type TemplateResult, css, html, nothing, svg } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import {
	type GraphGeometry,
	type GraphLayout,
	DEFAULT_BRANCH,
	DEFAULT_COLOR,
	branchOf,
	branchJunctions,
	buildPaths,
	graphMetrics,
	laneX,
} from '../utils/commit-graph.js';
import type { LogRow, LogRowBlame } from '../data/log.js';

const BAND_PADDING = 6;

export type StoryLogEntry = Pick<LogRow, 'slug' | 'branch' | 'tag' | 'kind' | 'label' | 'title' | 'size' | 'date'> & {
	blame?: Pick<LogRowBlame, 'when'>;
};

interface CurrentLineRenderState {
	ready: boolean;
	entries: StoryLogEntry[];
	layout: GraphLayout;
	nodeYs: number[];
	titleBoxes: { top: number; height: number }[];
	current: number;
	headJumpKey: number;
}

interface GraphSvgRenderState {
	ready: boolean;
	entries: StoryLogEntry[];
	layout: GraphLayout;
	geometry: GraphGeometry;
	nodeYs: number[];
	width: number;
	height: number;
	laneWidth: number;
	current: number;
	hovered: number | null;
	hoveredBranch: string | undefined;
	headJumpKey: number;
	onNodeEnter: (index: number, clientX: number) => void;
	onNodeLeave: () => void;
	onNodeClick: (index: number) => void;
}

interface TooltipRenderState {
	entries: StoryLogEntry[];
	layout: GraphLayout;
	nodeYs: number[];
	hovered: number | null;
	hoverSource: 'node' | 'row';
	hasBlame: boolean;
	graphLeftPad: number;
	laneWidth: number;
}

export const storyLogGraphStyles = css`
	.graph {
		position: absolute;
		z-index: 2;
		top: 0;
		left: var(--graph-left-pad, 14px);
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}

	.branch {
		fill: none;
		stroke-width: var(--line-width, 2);
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
	}

	.branch--trunk {
		opacity: 0.45;
	}

	.working-stub {
		fill: none;
		stroke-width: var(--line-width, 2);
		stroke-linecap: round;
		stroke-dasharray: 2 6;
		opacity: 0.75;
	}

	.node {
		opacity: 0;
		transition: opacity var(--duration-slow) var(--ease-out);
		pointer-events: all;
	}

	.node:not(.node--junction) {
		cursor: pointer;
	}

	.node .dot {
		transform-box: fill-box;
		transform-origin: center;
		transition:
			transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
			filter var(--duration-fast) var(--ease-out),
			stroke-width var(--duration-fast) var(--ease-out);
	}

	.node.is-current .dot {
		transform: scale(1.22);
		filter: drop-shadow(0 0 6px var(--lane-color));
	}

	.node.is-hover .dot {
		transform: scale(1.34);
		stroke-width: calc(var(--ring-width, 3) * 0.6);
		filter: drop-shadow(0 0 8px var(--lane-color));
		animation: dot-hover-pulse 1.5s var(--ease-in-out) infinite;
	}

	@keyframes dot-hover-pulse {
		0%,
		100% {
			transform: scale(1.32);
			filter: drop-shadow(0 0 8px var(--lane-color));
		}
		50% {
			transform: scale(1.46);
			filter: drop-shadow(0 0 12px var(--lane-color));
		}
	}

	.dot--tiny {
		stroke-width: calc(var(--ring-width, 3) * 0.7);
		opacity: 0.85;
	}

	.dot--junction {
		stroke-width: calc(var(--ring-width, 3) * 0.8);
	}

	:host([data-current-branch]) .branch:not(.is-current) {
		opacity: 0.26;
	}

	:host([data-current-branch]) .branch--trunk:not(.is-current) {
		opacity: 0.2;
	}

	.branch.is-current {
		stroke-width: calc(var(--line-width, 2) * 1.65);
		filter: drop-shadow(0 0 6px color-mix(in srgb, var(--lane-color) 65%, transparent));
	}

	.branch--trunk.is-current {
		opacity: 0.85;
	}

	/* KEEP: hover rules must follow current-branch rules at equal specificity so hover wins. */
	:host([data-hover-branch]) .branch:not(.is-hover),
	:host([data-hover-branch]) .working-stub {
		opacity: 0.22;
	}

	:host([data-hover-branch]) .branch.is-hover {
		opacity: 1;
		stroke-width: calc(var(--line-width, 2) * 1.75);
		filter: drop-shadow(0 0 8px color-mix(in srgb, var(--lane-color) 75%, transparent));
	}

	.branch,
	.working-stub {
		transition:
			opacity 220ms var(--ease-out),
			stroke-width 220ms var(--ease-out),
			filter 220ms var(--ease-out);
	}

	.head-marker {
		pointer-events: none;
		opacity: 1;
		transition:
			transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity var(--duration-fast) var(--ease-out);
	}

	.head-marker__mask {
		fill: var(--base-background);
	}

	.head-marker__halo {
		fill: var(--head-color);
		opacity: 0.2;
		transform-box: fill-box;
		transform-origin: center;
		animation: head-settle 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
		transition: fill 220ms var(--ease-out);
	}

	.head-marker__ring {
		fill: var(--base-background);
		stroke: var(--head-color);
		stroke-width: 1.75;
		filter: drop-shadow(0 0 6px var(--head-color));
		transition: stroke 220ms var(--ease-out);
	}

	@keyframes head-settle {
		from {
			opacity: 0;
			transform: scale(0.7);
		}
		to {
			transform: scale(1);
		}
	}

	.current-line {
		position: absolute;
		z-index: -1;
		top: 0;
		left: 0;
		right: 0;
		border-left: 2px solid var(--band-color);
		border-radius: 0 8px 8px 0;
		corner-shape: squircle;
		background: linear-gradient(
			90deg,
			color-mix(in srgb, var(--band-color) 14%, transparent) 0%,
			color-mix(in srgb, var(--band-color) 6%, transparent) 55%,
			transparent 100%
		);
		box-shadow: inset 2px 0 12px -4px color-mix(in srgb, var(--band-color) 55%, transparent);
		pointer-events: none;
		opacity: 1;
		animation: current-line-in 200ms var(--ease-out) both;
		transition:
			transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
			height 220ms cubic-bezier(0.22, 1, 0.36, 1),
			background 220ms var(--ease-out),
			border-color 220ms var(--ease-out),
			box-shadow 220ms var(--ease-out),
			opacity var(--duration-fast) var(--ease-out);
	}

	@keyframes current-line-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	.tip {
		position: absolute;
		z-index: 3;
		transform: translateY(-100%);
		white-space: nowrap;
		max-width: 280px;
		overflow: hidden;
		text-overflow: ellipsis;
		padding: 6px 10px;
		border: 1px solid var(--surface-border);
		border-radius: var(--border-radius);
		corner-shape: squircle;
		background: var(--surface-background);
		box-shadow: var(--shadow-md);
		pointer-events: none;
		font-family: var(--font-family-sans);
		font-size: 12px;
		line-height: 1.4;
		color: var(--text-primary);
		animation: tip-in 140ms var(--ease-out) both;
	}

	@keyframes tip-in {
		from {
			opacity: 0;
			transform: translateY(calc(-100% + 4px));
		}
		to {
			opacity: 1;
			transform: translateY(-100%);
		}
	}

	.tip__label {
		display: block;
		font-family: var(--font-family-mono);
		font-size: 9px;
		letter-spacing: var(--letter-spacing-wide);
		text-transform: uppercase;
		color: var(--base-accent);
		margin-bottom: 2px;
	}

	.node.is-committed {
		opacity: 1;
	}

	.dot {
		stroke: var(--background-primary);
		stroke-width: var(--ring-width, 3);
	}

	.dot--now {
		fill: var(--background-primary);
		stroke-width: calc(var(--line-width, 2) + 0.5);
	}

	.dot--hollow,
	.dot--root {
		fill: var(--background-primary);
	}

	.dot--root {
		stroke-width: calc(var(--ring-width, 3) * 1.6);
	}

	.strike {
		stroke-linecap: round;
	}

	.merge-ring {
		fill: var(--base-background);
		stroke-width: 1.25;
		opacity: 0.85;
	}

	.ring {
		fill: none;
		stroke-width: 1.25;
		stroke-dasharray: 2.5 4;
		opacity: 0.85;
		transform-box: fill-box;
		transform-origin: center;
		animation: log-ring-spin 14s linear infinite;
	}

	.glow {
		fill: none;
		stroke-width: 5;
		opacity: 0.16;
		animation: log-glow-pulse 2.8s var(--ease-in-out) infinite;
	}

	@keyframes log-ring-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes log-glow-pulse {
		0%,
		100% {
			opacity: 0.08;
			stroke-width: 4;
		}
		50% {
			opacity: 0.26;
			stroke-width: 7;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ring,
		.glow,
		.tip,
		.head-marker__ring,
		.head-marker__halo,
		.current-line,
		.node.is-hover .dot {
			animation: none;
		}

		.glow {
			opacity: 0.14;
		}

		.node,
		.node .dot,
		.branch,
		.working-stub,
		.head-marker,
		.head-marker__halo,
		.head-marker__ring,
		.current-line {
			transition: none;
		}
	}
`;

function nodeStateClass(index: number, hovered: number | null, current: number): string {
	return `${index === hovered ? 'is-hover' : ''} ${index === current ? 'is-current' : ''}`;
}

function renderCommitNode(
	entry: StoryLogEntry,
	nodeRadius: number,
	color: string,
	cx: number,
	cy: number,
	index: number,
	state: GraphSvgRenderState,
): SVGTemplateResult {
	const hitR = Math.max(12, Math.round(state.laneWidth * 0.55));
	const hitX = Math.max(0, cx - hitR);
	const hitW = Math.max(hitR * 2, state.width - hitX);
	const hitH = entry.size === 'tiny' ? hitR * 2 : hitR * 2 + 16;
	const hit = svg`<rect class="hit" x="${hitX}" y="${cy - hitH / 2}" width="${hitW}" height="${hitH}" fill="transparent" />`;
	const stateClass = nodeStateClass(index, state.hovered, state.current);
	const onEnter = (event: PointerEvent) => state.onNodeEnter(index, event.clientX);
	const onLeave = () => state.onNodeLeave();
	const onClick = () => state.onNodeClick(index);

	if (entry.kind === 'now') {
		return svg`<g class="node ${stateClass}" style="--lane-color: ${color}" data-kind="now" data-row="${index}" @pointerenter=${onEnter} @pointerleave=${onLeave} @click=${onClick}>
			${hit}
			<circle class="glow" cx="${cx}" cy="${cy}" r="${nodeRadius + 5}" style="stroke: ${color}" />
			<circle class="ring" cx="${cx}" cy="${cy}" r="${nodeRadius + 3.5}" style="stroke: ${color}" />
			<circle class="dot dot--now" cx="${cx}" cy="${cy}" r="${nodeRadius}" style="stroke: ${color}" />
		</g>`;
	}

	if (entry.kind === 'merge') {
		return svg`<g class="node ${stateClass}" style="--lane-color: ${color}" data-kind="merge" data-row="${index}" @pointerenter=${onEnter} @pointerleave=${onLeave} @click=${onClick}>
			${hit}
			<circle class="merge-ring" cx="${cx}" cy="${cy}" r="${nodeRadius + 3}" style="stroke: ${color}" />
			<circle class="dot" cx="${cx}" cy="${cy}" r="${nodeRadius}" style="fill: ${color}" />
		</g>`;
	}

	if (entry.kind === 'revert') {
		const len = nodeRadius * 1.3;
		return svg`<g class="node ${stateClass}" style="--lane-color: ${color}" data-kind="revert" data-row="${index}" @pointerenter=${onEnter} @pointerleave=${onLeave} @click=${onClick}>
			${hit}
			<circle class="dot dot--hollow" cx="${cx}" cy="${cy}" r="${nodeRadius}" style="stroke: ${color}" />
			<line
				class="strike"
				x1="${cx - len / 2}"
				y1="${cy - len / 2}"
				x2="${cx + len / 2}"
				y2="${cy + len / 2}"
				style="stroke: ${color}"
			/>
		</g>`;
	}

	if (entry.kind === 'root') {
		return svg`<g class="node ${stateClass}" style="--lane-color: ${color}" data-kind="root" data-row="${index}" @pointerenter=${onEnter} @pointerleave=${onLeave} @click=${onClick}>
			${hit}
			<circle class="dot dot--root" cx="${cx}" cy="${cy}" r="${nodeRadius}" style="stroke: ${color}" />
		</g>`;
	}

	const r = entry.size === 'tiny' ? nodeRadius * 0.68 : nodeRadius;
	return svg`<g class="node ${stateClass}" style="--lane-color: ${color}" data-kind="commit" data-size="${entry.size ?? 'minor'}" data-row="${index}" @pointerenter=${onEnter} @pointerleave=${onLeave} @click=${onClick}>
		${hit}
		<circle class="dot ${entry.size === 'tiny' ? 'dot--tiny' : ''}" cx="${cx}" cy="${cy}" r="${r}" style="fill: ${color}" />
	</g>`;
}

function renderBranchPaths(
	layout: GraphLayout,
	geometry: GraphGeometry,
	currentBranch: string | undefined,
	hoveredBranch: string | undefined,
): SVGTemplateResult[] {
	const results: SVGTemplateResult[] = [];
	for (const { branch, d } of buildPaths(layout, geometry)) {
		results.push(
			svg`<path
				class="branch ${branch.spec.name === DEFAULT_BRANCH ? 'branch--trunk' : ''} ${branch.spec.name === currentBranch ? 'is-current' : ''} ${branch.spec.name === hoveredBranch ? 'is-hover' : ''}"
				data-branch="${branch.spec.name}"
				pathLength="1"
				style="stroke: ${branch.spec.color}; --lane-color: ${branch.spec.color}"
				d="${d}"
			/>`,
		);
	}
	return results;
}

function renderJunctions(
	entries: StoryLogEntry[],
	layout: GraphLayout,
	geometry: GraphGeometry,
	laneWidth: number,
	nodeRadius: number,
): SVGTemplateResult[] {
	const committedIndices: number[] = [];
	for (let i = 0; i < entries.length; i++) {
		if (entries[i]!.kind !== 'now') {
			committedIndices.push(i);
		}
	}

	const results: SVGTemplateResult[] = [];
	for (const branch of layout.branches.values()) {
		const { fork, merge } = branchJunctions(layout, branch, geometry);
		for (const point of [fork, merge]) {
			if (!point) continue;
			const entryIndex = committedIndices[point.row];
			if (entryIndex == null) continue;
			const rowEntry = entries[entryIndex]!;
			const rowLane = branchOf(layout, rowEntry)?.lane ?? 0;
			if (laneX(rowLane, laneWidth) === point.x) continue;
			const color = layout.branches.get(point.on)?.spec.color ?? DEFAULT_COLOR;
			results.push(
				svg`<g class="node node--junction" data-kind="junction" data-row="${entryIndex}">
					<circle class="dot dot--junction" cx="${point.x}" cy="${point.y}" r="${nodeRadius * 0.62}" style="fill: ${color}" />
				</g>`,
			);
		}
	}
	return results;
}

function renderWorkingStubs(
	entries: StoryLogEntry[],
	layout: GraphLayout,
	nodeYs: number[],
	laneWidth: number,
	nodeRadius: number,
): SVGTemplateResult[] {
	const results: SVGTemplateResult[] = [];
	for (let index = 0; index < entries.length; index++) {
		const entry = entries[index]!;
		if (entry.kind !== 'now') continue;
		const branchLayout = branchOf(layout, entry);
		const tipIndex = entries.findIndex(
			candidate =>
				candidate.kind !== 'now' && (candidate.branch ?? DEFAULT_BRANCH) === (entry.branch ?? DEFAULT_BRANCH),
		);
		if (!branchLayout || tipIndex < 0) continue;
		const x = laneX(branchLayout.lane, laneWidth);
		const y1 = nodeYs[index] ?? 0;
		const y2 = nodeYs[tipIndex] ?? 0;
		results.push(
			svg`<path
				class="working-stub"
				style="stroke: ${branchLayout.spec.color}"
				d="M ${x} ${y1 + nodeRadius + 2} L ${x} ${y2 - nodeRadius - 2}"
			/>`,
		);
	}
	return results;
}

export function renderCurrentLine(state: CurrentLineRenderState): ReturnType<typeof keyed> | typeof nothing {
	const current = state.ready ? state.entries[state.current] : undefined;
	if (!current) return nothing;

	const branchLayout = branchOf(state.layout, current);
	const color = branchLayout?.spec.color ?? DEFAULT_COLOR;
	const y = state.nodeYs[state.current] ?? 0;
	const box = state.titleBoxes[state.current] ?? { top: y, height: 0 };

	return keyed(
		state.headJumpKey,
		html`<div
			class="current-line"
			style="transform: translateY(${box.top - BAND_PADDING}px); height: ${box.height + BAND_PADDING * 2}px; --band-color: ${color}"
		></div>`,
	);
}

export function renderGraphSvg(state: GraphSvgRenderState): TemplateResult {
	const { lanes } = state.layout;
	const { nodeRadius, lineWidth, ringWidth } = graphMetrics(state.laneWidth);
	const currentEntry = state.ready ? state.entries[state.current] : undefined;
	const currentBranch = currentEntry ? (currentEntry.branch ?? DEFAULT_BRANCH) : undefined;

	const paths = state.ready
		? renderBranchPaths(state.layout, state.geometry, currentBranch, state.hoveredBranch)
		: nothing;
	const stubs = state.ready
		? renderWorkingStubs(state.entries, state.layout, state.nodeYs, state.laneWidth, nodeRadius)
		: nothing;
	const junctions = state.ready
		? renderJunctions(state.entries, state.layout, state.geometry, state.laneWidth, nodeRadius)
		: nothing;

	let nodes: SVGTemplateResult[] | typeof nothing = nothing;
	if (state.ready) {
		nodes = [];
		for (let index = 0; index < state.entries.length; index++) {
			const entry = state.entries[index]!;
			const branchLayout = branchOf(state.layout, entry);
			const color = branchLayout?.spec.color ?? DEFAULT_COLOR;
			const cx = laneX(branchLayout?.lane ?? 0, state.laneWidth);
			const cy = state.nodeYs[index] ?? 0;
			nodes.push(renderCommitNode(entry, nodeRadius, color, cx, cy, index, state));
		}
	}

	let headMarker: ReturnType<typeof keyed> | typeof nothing = nothing;
	if (currentEntry) {
		const branchLayout = branchOf(state.layout, currentEntry);
		const color = branchLayout?.spec.color ?? DEFAULT_COLOR;
		const x = laneX(branchLayout?.lane ?? 0, state.laneWidth);
		const y = state.nodeYs[state.current] ?? 0;
		const r = nodeRadius + state.laneWidth * 0.25;
		headMarker = keyed(
			state.headJumpKey,
			svg`<g class="head-marker" style="transform: translate(${x}px, ${y}px); --head-color: ${color}">
				<circle class="head-marker__mask" r="${r}" />
				<circle class="head-marker__halo" r="${r + 2.5}" />
				<circle class="head-marker__ring" r="${r}" />
			</g>`,
		);
	}

	return html`<svg
		class="graph"
		aria-hidden="true"
		focusable="false"
		width="${state.width}"
		viewBox="0 0 ${state.width} ${state.height}"
		style="--line-width: ${lineWidth}; --ring-width: ${ringWidth}; --lanes: ${lanes}"
	>
		${paths}${stubs}${headMarker}${junctions}${nodes}
	</svg>`;
}

export function renderTooltip(state: TooltipRenderState): TemplateResult | typeof nothing {
	if (state.hoverSource !== 'node') return nothing;
	if (state.hovered == null) return nothing;
	if (state.hasBlame) return nothing;
	const entry = state.entries[state.hovered];
	const branchLayout = entry ? branchOf(state.layout, entry) : undefined;
	if (!entry || !branchLayout) return nothing;

	const { nodeRadius } = graphMetrics(state.laneWidth);
	const x = Math.max(0, state.graphLeftPad + laneX(branchLayout.lane, state.laneWidth) - nodeRadius - 6);
	const y = (state.nodeYs[state.hovered] ?? 0) - nodeRadius - 10;
	return html`<div class="tip" role="presentation" style="left: ${x}px; top: ${y}px">
		<span class="tip__label">${entry.label}</span>${entry.title ?? ''}
	</div>`;
}
