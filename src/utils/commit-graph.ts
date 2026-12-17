import type { BranchSpec } from '../types.js';

const MAX_LANES = 6;
export const LANE_WIDTH_WIDE = 24;
export const LANE_WIDTH_NARROW = 16;
export const DEFAULT_BRANCH = 'main';
export const DEFAULT_COLOR = 'var(--text-secondary)';

export interface GraphEntry {
	slug: string;
	branch?: string;
}

export interface BranchLayout {
	spec: BranchSpec;
	lane: number;
	first: number;
	last: number;
	mergeRow: number | undefined;
}

export interface GraphLayout {
	lanes: number;
	branches: Map<string, BranchLayout>;
}

export interface GraphGeometry {
	rowCenters: readonly number[];
	height: number;
	laneWidth: number;
}

export interface GraphMetrics {
	nodeRadius: number;
	lineWidth: number;
	ringWidth: number;
}

export const emptyLayout: GraphLayout = { lanes: 1, branches: new Map() };

export function laneX(lane: number, laneWidth: number): number {
	return lane * laneWidth + laneWidth / 2;
}

export function graphMetrics(laneWidth: number): GraphMetrics {
	const scale = laneWidth / LANE_WIDTH_WIDE;
	return {
		nodeRadius: Math.max(4, 5 * scale),
		lineWidth: Math.max(1.75, 2 * scale),
		ringWidth: Math.max(2.5, 3 * scale),
	};
}

export function branchOf(layout: GraphLayout, entry: GraphEntry): BranchLayout | undefined {
	return layout.branches.get(entry.branch || DEFAULT_BRANCH);
}

export function computeLayout(
	entries: readonly GraphEntry[],
	branches: readonly BranchSpec[],
	tipBranch?: string,
): GraphLayout {
	if (!entries.length) return emptyLayout;

	const specs = new Map<string, BranchSpec>();
	for (const spec of branches) {
		specs.set(spec.name, spec);
	}

	const rowBySlug = new Map<string, number>();
	const ordered: { name: string; first: number; last: number }[] = [];
	const seen = new Map<string, { name: string; first: number; last: number }>();
	for (const [index, entry] of entries.entries()) {
		if (!rowBySlug.has(entry.slug)) {
			rowBySlug.set(entry.slug, index);
		}

		const name = entry.branch || DEFAULT_BRANCH;
		const existing = seen.get(name);
		if (existing == null) {
			const record = { name: name, first: index, last: index };
			seen.set(name, record);
			ordered.push(record);
		} else {
			existing.last = index;
		}
	}

	const priority = (name: string): number => {
		if (tipBranch && name === tipBranch) return 0;
		if (name === DEFAULT_BRANCH) return 1;
		return 2;
	};
	const sorted = [...ordered].sort((a, b) => priority(a.name) - priority(b.name));

	const layouts = new Map<string, BranchLayout>();
	const occupied: { start: number; end: number }[][] = [];
	let lanes = 1;

	for (const { name, first, last } of sorted) {
		const spec = specs.get(name) ?? { name: name, label: name, color: DEFAULT_COLOR };

		let mergeRow: number | undefined;
		if (spec.mergesInto != null) {
			const named = spec.mergeAt != null ? rowBySlug.get(spec.mergeAt) : undefined;
			mergeRow = named != null && named < first ? named : first > 0 ? first - 1 : undefined;
		}

		const start = name === DEFAULT_BRANCH ? first : (mergeRow ?? first);
		const end = name === DEFAULT_BRANCH ? last : Math.min(entries.length - 1, last + 1);

		let lane = 0;
		while (lane < MAX_LANES) {
			const spans = occupied[lane];
			if (spans == null || !spans.some(span => start < span.end && end > span.start)) break;
			lane++;
		}
		lane = Math.min(lane, MAX_LANES - 1);

		(occupied[lane] ??= []).push({ start: start, end: end });
		lanes = Math.max(lanes, lane + 1);
		layouts.set(name, { spec: spec, lane: lane, first: first, last: last, mergeRow: mergeRow });
	}

	return { lanes: lanes, branches: layouts };
}

function buildPath(layout: GraphLayout, branch: BranchLayout, geometry: GraphGeometry): string {
	const { rowCenters: ys, height, laneWidth } = geometry;
	const x = laneX(branch.lane, laneWidth);

	if (branch.spec.name === DEFAULT_BRANCH) {
		return `M ${x} ${ys[branch.last] ?? height} L ${x} ${ys[branch.first] ?? 0}`;
	}

	const maxSpan = laneWidth * 2.5;
	const yNewest = ys[branch.first] ?? 0;
	const yOldest = ys[branch.last] ?? 0;
	const parent = layout.branches.get(branch.spec.parent ?? DEFAULT_BRANCH);
	const parentX = laneX(parent?.lane ?? 0, laneWidth);
	const yFork = ys[branch.last + 1] ?? height;

	const parts: string[] = [];
	if (parentX !== x && yFork > yOldest) {
		const span = Math.min(yFork - yOldest, maxSpan);
		const yCurve = yOldest + span;
		parts.push(`M ${parentX} ${yFork}`);
		if (yFork - yCurve > 0.5) {
			parts.push(`L ${parentX} ${yCurve}`);
		}
		parts.push(`C ${parentX} ${yOldest + span / 2} ${x} ${yOldest + span / 2} ${x} ${yOldest}`);
	} else {
		parts.push(`M ${x} ${yFork}`);
	}

	parts.push(`L ${x} ${yNewest}`);

	const mergeName = branch.spec.mergesInto;
	if (mergeName != null && branch.mergeRow != null) {
		const mergeX = laneX(layout.branches.get(mergeName)?.lane ?? 0, laneWidth);
		const yMerge = ys[branch.mergeRow] ?? 0;
		if (mergeX !== x && yNewest > yMerge) {
			const span = Math.min(yNewest - yMerge, maxSpan);
			const yCurve = yMerge + span;
			if (yNewest - yCurve > 0.5) {
				parts.push(`L ${x} ${yCurve}`);
			}
			parts.push(`C ${x} ${yMerge + span / 2} ${mergeX} ${yMerge + span / 2} ${mergeX} ${yMerge}`);
		}
	}

	return parts.join(' ');
}

export interface GraphJunction {
	x: number;
	y: number;
	row: number;
	on: string;
}

export function branchJunctions(
	layout: GraphLayout,
	branch: BranchLayout,
	geometry: GraphGeometry,
): { fork?: GraphJunction; merge?: GraphJunction } {
	if (branch.spec.name === DEFAULT_BRANCH) return {};
	const { rowCenters: ys, laneWidth } = geometry;
	const x = laneX(branch.lane, laneWidth);
	const result: { fork?: GraphJunction; merge?: GraphJunction } = {};

	const parentName = branch.spec.parent ?? DEFAULT_BRANCH;
	const parent = layout.branches.get(parentName);
	const parentX = laneX(parent?.lane ?? 0, laneWidth);
	const yOldest = ys[branch.last] ?? 0;
	const forkRow = branch.last + 1;
	const yFork = ys[forkRow];
	if (yFork != null && parentX !== x && yFork > yOldest) {
		result.fork = { x: parentX, y: yFork, row: forkRow, on: parentName };
	}

	const mergeName = branch.spec.mergesInto;
	if (mergeName != null && branch.mergeRow != null) {
		const mergeX = laneX(layout.branches.get(mergeName)?.lane ?? 0, laneWidth);
		const yMerge = ys[branch.mergeRow];
		const yNewest = ys[branch.first] ?? 0;
		if (yMerge != null && mergeX !== x && yNewest > yMerge) {
			result.merge = { x: mergeX, y: yMerge, row: branch.mergeRow, on: mergeName };
		}
	}
	return result;
}

export function buildPaths(layout: GraphLayout, geometry: GraphGeometry): { branch: BranchLayout; d: string }[] {
	return [...layout.branches.values()].map(branch => ({ branch: branch, d: buildPath(layout, branch, geometry) }));
}
