export interface BranchSpec {
	name: string;
	label: string;
	color: string;
	parent?: string;
	mergesInto?: string;
	mergeAt?: string;
}
