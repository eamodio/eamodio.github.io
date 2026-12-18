import { gitlens } from './site.js';

export interface FlagshipLink {
	label: string;
	url: string;
}

export interface FlagshipImage {
	src: string;
	width: number;
	height: number;
	alt: string;
}

export interface FlagshipWorkItem {
	name: string;
	kind: string;
	description: string;
	image?: FlagshipImage;
	links: FlagshipLink[];
}

export interface ShippedProduct {
	name: string;
	url: string;
	description: string;
}

export interface EarlySoftwareItem {
	id: string;
	kind: string;
	name: string;
	description: string;
	note: string;
}

const keplerUrl = 'https://www.gitkraken.com/kepler';
const agentToolsUrl = 'https://gitkraken.com/features/agent-management';
const mcpUrl = 'https://gitkraken.com/mcp';

export const shippedProducts: ShippedProduct[] = [
	{
		name: 'Kepler',
		url: keplerUrl,
		description:
			'Agent-agnostic environment for running parallel coding agents across repos and worktrees, with unified diff review and PRs.',
	},
	{
		name: 'GitLens',
		url: gitlens.url,
		description:
			'Connects live agent sessions, worktrees, and Git history in the rebuilt Commit Graph right inside VS Code.',
	},
	{
		name: 'Agent Tools',
		url: agentToolsUrl,
		description:
			'Commit Composer, worktree isolation, conflict resolution, and code review that turn sprawling agent diffs into clean, reviewable commits.',
	},
	{
		name: 'MCP & MCP Apps',
		url: mcpUrl,
		description:
			'Connects AI assistants to Git, issues, and PRs across hosts, with MCP Apps that render interactive graphs and status right inside the conversation.',
	},
];

export const flagshipWork: FlagshipWorkItem[] = [
	{
		name: 'Kepler',
		kind: 'Dec 2025–present · GitKraken',
		description:
			'An agent-agnostic development environment for orchestrating parallel coding agents across repositories and isolated worktrees. Built from scratch to keep long-running agent sessions, sprawling diffs, code reviews, and pull requests in one surface so you can steer multiple threads of work at once without losing context or fighting your Git history.',
		image: {
			src: '/assets/kepler.webp',
			width: 1024,
			height: 607,
			alt: 'Kepler multi-agent development environment showing parallel tasks, diffs, and code review',
		},
		links: [
			{ label: 'Read the case study', url: '/projects/kepler' },
			{ label: 'Explore Kepler', url: keplerUrl },
		],
	},
	{
		name: 'GitLens',
		kind: `2016–present · GitKraken · ${gitlens.installs} Installs`,
		description:
			'Started in 2016 as a solo side project to answer why code changed, and grew into one of the most installed extensions in VS Code. Ten years in, rebuilt around a fast Commit Graph connecting worktrees, live agent sessions, Git health, and AI-enhanced commit, rebase, conflict, and review workflows directly inside the editor.',
		image: {
			src: '/assets/gitlens-graph.webp',
			width: 1193,
			height: 744,
			alt: 'GitLens Commit Graph in VS Code, showing connected branches, commits, and their authors',
		},
		links: [
			{ label: 'Read the case study', url: '/projects/gitlens' },
			{ label: 'Explore GitLens', url: gitlens.url },
			{ label: 'Source on GitHub', url: gitlens.source },
		],
	},
	{
		name: 'Agent Tools & MCP',
		kind: '2025–present · GitKraken',
		description:
			'Designed and shipped Agent Tools across the suite (Commit Composer, worktree isolation, conflict resolution, code review) and prototyped MCP and MCP Apps.',
		links: [
			{ label: 'Explore Agent Tools', url: agentToolsUrl },
			{ label: 'Explore MCP', url: mcpUrl },
		],
	},
	{
		name: 'Merge Mate & Sync',
		kind: '2026 · GitKraken',
		description:
			'Automated branch-sync and conflict tooling built at GitKraken, later packaged into the GitKraken CLI and living on today as Kepler’s Sync feature.',
		links: [
			{ label: 'Explore Merge Mate', url: 'https://www.gitkraken.com/merge-mate' },
			{ label: 'Source on GitHub', url: 'https://github.com/gitkraken/merge-mate-action' },
		],
	},
	{
		name: 'VS Code',
		kind: '2019–2021 · Microsoft',
		description:
			'Took over ownership of the built-in Git extension, designed the extensible Timeline view API, turned RemoteHub into Remote Repositories for github.dev and vscode.dev, and prototyped early GitHub Copilot inline ghost text.',
		links: [
			{ label: 'Read more', url: '/#log-microsoft-vscode' },
			{
				label: 'Read the Remote Repositories post',
				url: 'https://code.visualstudio.com/blogs/2021/06/10/remote-repositories',
			},
		],
	},
	{
		name: 'CodeStream',
		kind: '2018–2019 · Acquired by New Relic',
		description:
			'Built a ground-up VS Code product for Microsoft Build, rebuilt it on a shared LSP/JSON-RPC agent and webview architecture across VS Code, Atom, JetBrains, and Visual Studio, and helped pivot to Codemarks. Acquired by New Relic in 2021.',
		links: [{ label: 'Read more', url: '/#log-codestream' }],
	},
];

export const toolsArchive = [
	{
		name: 'Amethyst',
		kind: 'VS Code Theme',
		description:
			'My very purple VS Code theme in dark, light, and high-contrast variants, and the palette behind this site.',
		url: 'https://marketplace.visualstudio.com/items?itemName=amodio.amethyst-theme',
	},
	{
		name: 'Restore Editors',
		kind: 'VS Code Extension',
		description: 'Save and restore editor layouts to return to the files you were working with.',
		url: 'https://github.com/eamodio/vscode-restore-editors',
	},
	{
		name: 'Toggle Excluded Files',
		kind: 'VS Code Extension',
		description: 'Bring excluded files back into view when you need them, then hide them again.',
		url: 'https://github.com/eamodio/vscode-toggle-excluded-files',
	},
	{
		name: 'TypeScript + Webpack Problem Matchers',
		kind: 'VS Code Extension',
		description: 'Connect build output from TypeScript and webpack to the editor’s problem reporting.',
		url: 'https://github.com/eamodio/vscode-tsl-problem-matcher',
	},
	{
		name: 'Find Related',
		kind: 'VS Code Extension',
		description: 'Move between related files with configurable matching rules.',
		url: 'https://github.com/eamodio/vscode-find-related',
	},
	{
		name: 'Pure',
		kind: 'Smartwatch Clock Face',
		description:
			'A clean, customizable clock face built for my first Fitbit and later rebuilt for the Pixel Watch.',
		url: 'https://github.com/eamodio/fitbit-pure',
	},
	{
		name: 'Save All The Tabs',
		kind: 'Visual Studio Extension',
		description:
			'Save, stash, and restore sets of Visual Studio tabs for a branch, feature, or bug. Pick up the context you left behind.',
		url: 'https://github.com/eamodio/SaveAllTheTabs',
	},
	{
		name: 'RemoteHub',
		kind: 'VS Code Proof of Concept',
		description:
			'Prototype for browsing GitHub repos without cloning them, built on private internal VS Code APIs before joining the VS Code team to make it real.',
		url: 'https://github.com/eamodio/vscode-remotehub',
	},
	{
		name: 'TortoiseGitCommands',
		kind: 'Visual Studio Extension',
		description:
			'A shortcut from the editor to TortoiseGit: repository status and commits, plus history, blame, and diffs for the file at hand.',
		url: 'https://github.com/eamodio/TortoiseGitCommands',
	},
];

export const conversations = [
	{
		year: '2025',
		type: 'Talk',
		title: 'Bringing Git Intelligence to AI Agents & IDEs',
		event: 'GitKon · GitKraken MCP',
		action: 'Session details',
		url: 'https://gitkraken.com/blog/everything-you-need-to-know-for-gitkon-2025',
	},
	{
		year: '2024',
		type: 'Talk',
		title: 'AI-Driven Developer Productivity: The Future of DevEx',
		event: 'GitKon',
		action: 'Session details',
		url: 'https://www.gitkraken.com/blog/meet-the-speakers-gitkon-2024',
	},
	{
		year: '2024',
		type: 'Podcast',
		title: 'The Frontier of Developer Tooling',
		event: 'It Shipped That Way · Episode 24',
		action: 'Listen',
		url: 'https://www.itshipped.fm/episodes/24',
	},
	{
		year: '2024',
		type: 'Podcast',
		title: 'GitKraken and GitLens, with Justin Roberts',
		event: 'Unhandled Exception · Episode 64',
		action: 'Listen',
		url: 'https://unhandledexceptionpodcast.com/posts/0064-gitkraken/',
	},
	{
		year: '2022',
		type: 'Livestream',
		title: 'Ask Me Anything with GitLens Creator Eric Amodio',
		event: 'VS Code Live',
		action: 'Watch',
		url: 'https://learn.microsoft.com/en-us/shows/vs-code-livestreams/ask-me-anything-ama-with-gitlens-creator-eric-amodio',
	},
	{
		year: '2022',
		type: 'Interview',
		title: 'From Developer to Tech Exec',
		event: 'GitKon · with Kerry O’Shea Gorgone',
		action: 'Watch',
		url: 'https://www.gitkraken.com/gitkon/eric-amodio-interview-kerry-oshea-gorgone',
	},
	{
		year: '2021',
		type: 'Talk',
		title: 'Building GitLens for VS Code',
		event: 'GitKon',
		action: 'Watch',
		url: 'https://www.gitkraken.com/gitkon/building-gitlens-vs-code',
	},
];

export const earlySoftware: EarlySoftwareItem[] = [
	{
		id: 'mailalert',
		kind: '2004–2017 · Outlook Add-In',
		name: 'Mail Alert',
		description:
			'Read an incoming alert, then reply, forward, flag, or delete without switching back to Outlook. Customizable alerts and a one-click mute kept interruptions manageable, shipping in 11 languages with single-user and multi-seat volume licensing.',
		note: 'A small utility that became the focus of my software business.',
	},
	{
		id: 'traythis',
		kind: '2004–2006 · Windows Taskbar Utility',
		name: 'TrayThis',
		description:
			'Rules for how application windows and tray icons should behave. Create a rule with a wizard or drag a window into the Rules pane, then automate the repetitive desktop housekeeping.',
		note: 'I kept iterating on it through 2006. It’s funny looking back at how far a tiny tray utility grew.',
	},
	{
		id: 'powertools',
		kind: '2004 · Visual Basic 6 Add-In',
		name: 'PowerTools',
		description:
			'A Solution Explorer, enhanced find and replace, and code metrics inside the VB6 editor. Small tools to make navigating and working on code easier.',
		note: 'The developer-tool thread was already there, years before GitLens.',
	},
	{
		id: 'trayit',
		kind: '1998 · GPL Windows Utility',
		name: 'TrayIt! 98',
		description:
			'Keep a program running without keeping it on the taskbar. TrayIt! could tuck windows into the system tray or hide them, with a click to bring them back.',
		note: 'An early experiment in making the desktop feel less cluttered.',
	},
];
