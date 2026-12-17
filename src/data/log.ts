import type { BranchSpec } from '../types.js';
import { gitlens } from './site.js';

export type LogSize = 'feature' | 'minor' | 'tiny';
export type LogKind = 'commit' | 'now' | 'merge' | 'revert' | 'root';

export interface LogLink {
	label: string;
	url: string;
}

export interface LogChapter {
	slug: string;
	label: string;
	branch: string;
	color: string;
	featured?: boolean;
}

export interface LogRowBlame {
	message: string;
	detail: string;
	when?: string;
	date?: string;
	href?: string;
	linkLabel?: string;
}

export interface LogRow {
	slug: string;
	date?: string;
	label: string;
	title: string;
	kicker?: string;
	description?: string;
	size: LogSize;
	kind: LogKind;
	branch: string;
	tag?: string;
	links?: LogLink[];
	media?: 'amethyst' | 'pure' | 'story-of-vscode' | 'dockercon';
	blame?: LogRowBlame;
}

const branchColors = {
	main: 'var(--text-secondary)',
	vertical: 'var(--stat-strength)',
	bettasoft: 'var(--stat-charisma)',
	'211me': 'var(--stat-resistance)',
	ion: 'var(--stat-intelligence)',
	codestream: 'var(--stat-wisdom)',
	vscode: 'var(--stat-dexterity)',
	gitlens: 'var(--accent-primary)',
	gitkraken: 'var(--stat-luck)',
} as const;

export const logBranches: BranchSpec[] = [
	{ name: 'main', label: 'main', color: branchColors.main },
	{ name: 'vertical', label: 'vertical', color: branchColors.vertical, mergesInto: 'main' },
	{ name: 'bettasoft', label: 'bettasoft', color: branchColors.bettasoft, mergesInto: 'main' },
	{ name: '211me', label: '211me', color: branchColors['211me'], mergesInto: 'main' },
	{ name: 'ion', label: 'ion', color: branchColors.ion, mergesInto: 'main' },
	{ name: 'codestream', label: 'codestream', color: branchColors.codestream, mergesInto: 'main' },
	{ name: 'vscode', label: 'vscode', color: branchColors.vscode, mergesInto: 'main' },
	{
		name: 'gitlens',
		label: 'gitlens',
		color: branchColors.gitlens,
		parent: 'ion',
		mergesInto: 'gitkraken',
		mergeAt: 'gitkraken-cto',
	},
	{ name: 'gitkraken', label: 'gitkraken', color: branchColors.gitkraken, mergesInto: 'main' },
];

export const logChapters: readonly LogChapter[] = [
	{ slug: 'now', label: 'What’s next', branch: 'main', color: branchColors.main, featured: true },
	{ slug: 'gitkraken', label: 'GitKraken', branch: 'gitkraken', color: branchColors.gitkraken, featured: true },
	{ slug: 'gitlens-10-years', label: 'GitLens', branch: 'gitlens', color: branchColors.gitlens, featured: true },
	{ slug: 'microsoft-vscode', label: 'VS Code', branch: 'vscode', color: branchColors.vscode, featured: true },
	{ slug: 'codestream', label: 'CodeStream', branch: 'codestream', color: branchColors.codestream, featured: true },
	{ slug: 'ion', label: 'ion', branch: 'ion', color: branchColors.ion, featured: true },
	{ slug: 'vertical', label: 'Vertical', branch: 'vertical', color: branchColors.vertical },
	{ slug: 'bettasoft-founded', label: 'Bettasoft', branch: 'bettasoft', color: branchColors.bettasoft },
	{ slug: 'origin', label: 'Where it started', branch: 'main', color: branchColors.main, featured: true },
];

export const logRows: LogRow[] = [
	{
		slug: 'now',
		label: 'Working changes',
		title: 'Exploring what’s next.',
		description:
			'Just wrapped up five years as a hands-on CTO at GitKraken. Taking some time to figure out the right next chapter, whether that’s joining a sharp team or starting something new.',
		size: 'minor',
		kind: 'now',
		branch: 'main',
		links: [
			{ label: 'Say hello', url: '#contact' },
			{ label: 'Connect on LinkedIn', url: 'https://www.linkedin.com/in/eamodio/' },
		],
		blame: {
			when: 'just now',
			message: 'Uncommitted changes',
			detail: 'Untracked files: next-chapter/\nClean working tree\nReady to `git checkout -b feat/whats-next`',
			href: '#contact',
			linkLabel: 'Open a PR (or just say hello)',
		},
	},
	{
		slug: 'gitkraken',
		date: '2026-12',
		label: 'Oct 2021–Dec 2026',
		title: 'Our job is not to write code.',
		kicker: 'CTO, GitKraken',
		size: 'feature',
		kind: 'commit',
		branch: 'gitkraken',
		blame: {
			when: '2021–2026',
			message: 'Five years as a hands-on CTO at GitKraken',
			detail: 'Joined in Oct 2021 when GitLens became part of GitKraken. Led vision and direction across the suite while staying deeply hands-on: grew GitLens past 50M installs, architected and built Kepler and Agent Tools, and prototyped MCP.',
			href: 'https://www.gitkraken.com/blog/gitlens-gitkraken',
			linkLabel: 'Read why I joined GitKraken',
		},
	},
	{
		slug: 'story-of-vscode',
		media: 'story-of-vscode',
		date: '2026-09',
		label: 'Sep 2026',
		title: 'Featured in The Story of VS Code',
		size: 'minor',
		kind: 'commit',
		branch: 'main',
		tag: 'documentary',
		blame: {
			when: 'Sep 2026',
			message: 'Featured in The Story of VS Code',
			detail: 'Joined the VS Code team on camera to share both chapters of the story: building GitLens in the extension ecosystem and joining Microsoft to work on VS Code itself.',
			href: 'https://www.youtube.com/watch?v=kHL3XzjpT5w',
			linkLabel: 'Watch the documentary',
		},
	},
	{
		slug: 'gitlens-10-years',
		date: '2026-08',
		label: 'Aug 2026',
		title: 'Ten years of GitLens.',
		kicker: 'Creator, GitLens',
		size: 'feature',
		kind: 'commit',
		branch: 'gitkraken',
		tag: '10-years',
		blame: {
			date: '2026-08',
			message: `Ten years of GitLens & ${gitlens.installs} installs`,
			detail: `First commit on Aug 8, 2016: “Initial commit -- very basic blame support.” Ten years later, it’s crossed ${gitlens.installs} installs in VS Code.`,
			href: '#log-gitlens-created',
			linkLabel: 'See the first commit (Aug 2016)',
		},
	},
	{
		slug: 'dockercon',
		media: 'dockercon',
		date: '2023-10',
		label: 'Oct 2023',
		title: 'On stage at DockerCon',
		size: 'minor',
		kind: 'commit',
		branch: 'gitkraken',
		tag: 'dockercon',
		blame: {
			when: 'Oct 2023',
			message: 'DockerCon: “Our job is not to write code.”',
			detail: 'Sat down with Justin Cormack at DockerCon 2023 to talk about AI, developer tools, and keeping focus on the problems worth solving rather than the keystrokes.',
			href: 'https://www.youtube.com/watch?v=FBwD7tOTpgg',
			linkLabel: 'Watch the excerpt',
		},
	},
	{
		slug: 'microsoft-mvp',
		date: '2023-03',
		label: 'Mar 2023–present',
		title: 'Microsoft MVP',
		description:
			'Developer Technologies since March 2023. Recognized for contributions across VS Code, Git tooling, and open-source developer workflows.',
		size: 'minor',
		kind: 'commit',
		branch: 'main',
		tag: 'MVP',
		links: [
			{
				label: 'View MVP profile',
				url: 'https://mvp.microsoft.com/en-US/mvp/profile/7926849d-1cb4-ed11-b596-000d3a1ad36b',
			},
			{
				label: 'Read the announcement',
				url: 'https://www.gitkraken.com/press/gitkraken-cto-and-gitlens-creator-recognized-with-2023-microsoft-mvp-award-for-developer-technologies',
			},
		],
		blame: {
			when: '2023–present',
			message: 'Microsoft MVP (Developer Technologies)',
			detail: 'Recognized by Microsoft for Developer Technologies contributions across VS Code, Git tooling, and open-source developer workflows.',
			href: 'https://mvp.microsoft.com/en-US/mvp/profile/7926849d-1cb4-ed11-b596-000d3a1ad36b',
			linkLabel: 'View MVP profile',
		},
	},
	{
		slug: 'gitkraken-cto',
		date: '2021-10',
		label: 'Oct 2021',
		title: 'GitLens joins GitKraken',
		description:
			'GitKraken acquired GitLens and I joined as CTO. Five years of nights-and-weekends work finally merged into the day job, with a team behind GitLens and a whole suite of developer tools to shape.',
		size: 'minor',
		kind: 'merge',
		branch: 'gitkraken',
		links: [
			{ label: 'Read my post', url: 'https://www.gitkraken.com/blog/gitlens-gitkraken' },
			{
				label: 'Read the press release',
				url: 'https://www.prnewswire.com/news-releases/gitlens-for-visual-studio-code-and-its-creator-eric-amodio-join-gitkraken-301396298.html',
			},
		],
		blame: {
			when: 'Oct 2021',
			message: "Merge branch 'gitlens' into 'gitkraken'",
			detail: 'Brought GitLens into GitKraken full-time and stepped in as CTO.\n\nAuto-merging `side-project` into `day-job`\nClean merge, zero conflicts',
			href: 'https://www.gitkraken.com/blog/gitlens-gitkraken',
			linkLabel: 'Read my post',
		},
	},
	{
		slug: 'github-dev',
		date: '2021-08',
		label: 'Aug 2021',
		title: 'Shipped vscode.dev & github.dev',
		kicker: 'Microsoft, VS Code',
		description:
			'Bringing my RemoteHub prototype to life was one of the reasons I joined the VS Code team. The project got shelved once, came back when demand for instant browser editing became undeniable, and grew well past read-only browsing into full editing and committing. It shipped as Remote Repositories and powered github.dev and vscode.dev.',
		size: 'minor',
		kind: 'commit',
		branch: 'vscode',
		tag: 'github.dev',
		links: [
			{
				label: 'Read the announcement',
				url: 'https://code.visualstudio.com/blogs/2021/06/10/remote-repositories',
			},
			{ label: 'Source on GitHub', url: 'https://github.com/eamodio/vscode-remotehub' },
		],
		blame: {
			when: 'Aug 2021',
			message: 'Ship vscode.dev and github.dev',
			detail: 'Joined Microsoft to turn my RemoteHub prototype into a real VS Code experience. Shipped it as Remote Repositories, powering github.dev and vscode.dev in the browser.',
			href: 'https://code.visualstudio.com/blogs/2021/06/10/remote-repositories',
			linkLabel: 'Read the announcement',
		},
	},
	{
		slug: 'pure',
		media: 'pure',
		date: '2019-12',
		label: 'Dec 2019',
		title: 'Pure, a Fitbit clock face',
		size: 'minor',
		kind: 'commit',
		branch: 'main',
		tag: 'fitbit-pure',
		blame: {
			when: 'Dec 2019',
			message: 'Ship Pure clock face for Fitbit',
			detail: 'When I got my first Fitbit, I had to make it mine. Built a clean, customizable clock face for Fitbit, then later rebuilt it from scratch when I switched to a Pixel Watch.',
			href: 'https://github.com/eamodio/fitbit-pure',
			linkLabel: 'Source on GitHub',
		},
	},
	{
		slug: 'microsoft-vscode',
		date: '2019-10',
		label: 'Oct 2019–Oct 2021',
		title: 'Building VS Code',
		kicker: 'Principal Software Engineer, Microsoft',
		size: 'feature',
		kind: 'commit',
		branch: 'vscode',
		blame: {
			when: '2019–2021',
			message: 'Principal Engineer on VS Code',
			detail: 'Joined Microsoft in Oct 2019 to work directly on VS Code. Built RemoteHub (the foundation for vscode.dev and github.dev) and shipped core workbench and SCM features.',
			href: 'https://code.visualstudio.com',
			linkLabel: 'Explore VS Code',
		},
	},
	{
		slug: 'tsl-problem-matcher',
		date: '2018-08',
		label: 'Aug 2018',
		title: 'TypeScript and webpack problem matchers for VS Code',
		size: 'tiny',
		kind: 'commit',
		branch: 'main',
		tag: 'vscode-tsl-problem-matcher',
		links: [{ label: 'Source on GitHub', url: 'https://github.com/eamodio/vscode-tsl-problem-matcher' }],
	},
	{
		slug: 'remotehub',
		date: '2018-06',
		label: 'Jun 2018',
		title: 'RemoteHub, a proof of concept',
		description:
			'Built a VS Code proof of concept for browsing GitHub repositories without cloning them. Because it relied on private, internal VS Code APIs, I could never publish it to the Marketplace, which became one of the big reasons I joined the VS Code team to build it for real.',
		size: 'minor',
		kind: 'commit',
		branch: 'main',
		tag: 'vscode-remotehub',
		links: [{ label: 'Source on GitHub', url: 'https://github.com/eamodio/vscode-remotehub' }],
		blame: {
			when: 'Jun 2018',
			message: 'Prototype RemoteHub for VS Code',
			detail: 'A proof of concept for opening GitHub repos directly in VS Code without cloning. Relied on private internal VS Code APIs so it could never ship to the Marketplace, until joining the VS Code team made it real.',
			href: 'https://github.com/eamodio/vscode-remotehub',
			linkLabel: 'Source on GitHub',
		},
	},
	{
		slug: 'codestream',
		date: '2018-04',
		label: 'Apr 2018–Oct 2019',
		title: 'CodeStream',
		kicker: 'Director → VP of Engineering',
		size: 'feature',
		kind: 'commit',
		branch: 'codestream',
		blame: {
			when: '2018–2019',
			message: 'Bring code discussions into the editor',
			detail: 'Joined around YC Demo Day as Director, then VP of Engineering. Architected the shared LSP/JSON-RPC agent and webview model across VS Code, Atom, JetBrains, and Visual Studio, helped pivot to Codemarks, and contributed upstream to VS Code’s Comments API and webviews.',
			href: 'https://www.gitkraken.com/gitkon/eric-amodio-interview-kerry-oshea-gorgone',
			linkLabel: 'Watch the GitKon interview',
		},
	},
	{
		slug: 'bettasoft-closed',
		date: '2017-10',
		label: 'Oct 2017',
		title: 'Bettasoft, closed',
		description:
			'Fourteen years as a one-person software company, on the side. Mail Alert shipped in 11 languages to businesses and public-sector teams (including police dispatch centers) with single-user and multi-seat volume licensing.',
		size: 'minor',
		kind: 'merge',
		branch: 'bettasoft',
		links: [{ label: 'See the shareware & freeware', url: '/projects#bettasoft' }],
		blame: {
			when: 'Oct 2017',
			message: 'Sunset Bettasoft after fourteen years',
			detail: 'Wound down my solo Windows software company after shipping Mail Alert in 11 languages and learning support, licensing, and sales firsthand.',
			href: '/projects#bettasoft',
			linkLabel: 'See the shareware & freeware',
		},
	},
	{
		slug: 'scribblelive',
		date: '2017-09',
		label: 'Sep 2017',
		title: 'ScribbleLive acquires ion',
		description:
			'Led ion’s platform and engineering team through the acquisition as VP of Engineering at ScribbleLive, closing a nearly eight-year chapter before going all-in on developer tools at CodeStream.',
		size: 'minor',
		kind: 'merge',
		branch: 'ion',
		blame: {
			when: 'Sep 2017',
			message: 'ScribbleLive acquires ion interactive',
			detail: 'Helped transition ion’s interactive content platform and engineering org through the acquisition, serving eight months as VP of Engineering before moving to CodeStream.',
		},
	},
	{
		slug: 'amethyst',
		media: 'amethyst',
		date: '2017-05',
		label: 'May 2017',
		title: 'Amethyst, a very purple theme',
		size: 'minor',
		kind: 'commit',
		branch: 'main',
		tag: 'vscode-amethyst-theme',
		blame: {
			when: 'May 2017',
			message: 'Release Amethyst theme for VS Code',
			detail: 'If I’m going to live in an editor all day, I’m going to make it mine. Built a very purple VS Code theme in dark, light, and high-contrast variants, and the palette behind this site too.',
			href: 'https://github.com/eamodio/vscode-amethyst-theme',
			linkLabel: 'Source on GitHub',
		},
	},
	{
		slug: 'restore-editors',
		date: '2017-02',
		label: 'Feb 2017',
		title: 'Restore Editors for VS Code',
		size: 'tiny',
		kind: 'commit',
		branch: 'main',
		tag: 'vscode-restore-editors',
		links: [{ label: 'Source on GitHub', url: 'https://github.com/eamodio/vscode-restore-editors' }],
	},
	{
		slug: 'find-related',
		date: '2017-02-20',
		label: 'Feb 2017',
		title: 'Find Related for VS Code',
		size: 'tiny',
		kind: 'commit',
		branch: 'main',
		tag: 'vscode-find-related',
		links: [{ label: 'Source on GitHub', url: 'https://github.com/eamodio/vscode-find-related' }],
	},
	{
		slug: 'toggle-excluded',
		date: '2016-12',
		label: 'Dec 2016',
		title: 'Toggle Excluded Files for VS Code',
		size: 'tiny',
		kind: 'commit',
		branch: 'main',
		tag: 'vscode-toggle-excluded-files',
		links: [{ label: 'Source on GitHub', url: 'https://github.com/eamodio/vscode-toggle-excluded-files' }],
	},
	{
		slug: 'gitlens-created',
		date: '2016-08',
		label: 'Aug 2016',
		title: 'Started GitLens as a side project',
		description:
			'I’d already been building Git tooling for years, from a TortoiseGit extension for Visual Studio to contributions to posh-git, and as our team at ion adopted Git I kept getting pulled in as the resident Git “expert.” I constantly dug through history to understand why code was the way it was, and knew there had to be a better way to surface the knowledge buried in a repo. As soon as VS Code added extensibility, I built a quick proof of concept showing Git blame inline with CodeLens, and GitLens was born. From there I poured years of nights and weekends into iterating with users, sweating every detail, and growing it into the most popular Git extension for VS Code.',
		size: 'minor',
		kind: 'commit',
		branch: 'gitlens',
		tag: 'v1.0',
		links: [{ label: 'Source on GitHub', url: gitlens.source }],
		blame: {
			date: '2016-08',
			message: '53bebc8: Initial commit -- very basic blame support',
			detail: 'Sparked by years of building Git tooling, helping the team at ion adopt Git, and wanting a better way to unlock the knowledge buried in repo history once VS Code shipped extension support.',
			href: gitlens.source,
			linkLabel: 'Source on GitHub',
		},
	},
	{
		slug: 'save-all-the-tabs',
		date: '2015-05',
		label: 'May 2015',
		title: 'Save All The Tabs for Visual Studio',
		size: 'tiny',
		kind: 'commit',
		branch: 'main',
		tag: 'SaveAllTheTabs',
		links: [{ label: 'Source on GitHub', url: 'https://github.com/eamodio/SaveAllTheTabs' }],
	},
	{
		slug: 'ion',
		date: '2010-07',
		label: 'Jul 2010–Sep 2017',
		title: 'ion interactive',
		kicker: 'Principal Engineer → VP of Engineering',
		size: 'feature',
		kind: 'commit',
		branch: 'ion',
		tag: 'Quivio',
		blame: {
			when: '2010–2017',
			message: 'Principal Engineer to VP of Engineering',
			detail: 'Nearly eight years building interactive marketing tools and authoring platforms for enterprise teams, including architecting Quivio from the ground up.',
			href: '/projects/ion',
			linkLabel: 'Read the ion case study',
		},
	},
	{
		slug: '211me',
		date: '2009-10',
		label: 'Oct 2009',
		title: '211me',
		description:
			'Director of Engineering at an iPhone startup. Three months later the funding didn’t come. Reverted.',
		size: 'minor',
		kind: 'revert',
		branch: '211me',
		blame: {
			when: 'Oct 2009',
			message: 'Wind down 211me iPhone startup',
			detail: 'Stepped in as Director of Engineering for an early iPhone startup, then reverted the branch three months later when the funding never materialized.',
		},
	},
	{
		slug: 'traythis',
		date: '2004-08',
		label: 'Aug 2004',
		title: 'TrayThis',
		size: 'tiny',
		kind: 'commit',
		branch: 'bettasoft',
		tag: 'traythis',
		links: [{ label: 'See in Projects', url: '/projects#traythis' }],
	},
	{
		slug: 'mailalert',
		date: '2004-04',
		label: 'Apr 2004',
		title: 'Mail Alert',
		size: 'tiny',
		kind: 'commit',
		branch: 'bettasoft',
		tag: 'mailalert',
		links: [{ label: 'See in Projects', url: '/projects#mailalert' }],
	},
	{
		slug: 'powertools',
		date: '2004-01',
		label: 'Jan 2004',
		title: 'PowerTools for Visual Basic 6',
		size: 'tiny',
		kind: 'commit',
		branch: 'bettasoft',
		tag: 'powertools',
		links: [{ label: 'See in Projects', url: '/projects#powertools' }],
	},
	{
		slug: 'bettasoft-founded',
		date: '2003-01',
		label: '2003',
		title: 'Founded Bettasoft',
		description:
			'A one-person software company, founded to make Windows a little less annoying. Mail Alert became its center, backed by a custom ASP.NET MVC storefront, PayPal IPN, and licensing web services I built solo, teaching me early that a product is also a business.',
		size: 'minor',
		kind: 'commit',
		branch: 'bettasoft',
		blame: {
			when: '2003',
			message: 'Found Bettasoft for Windows utilities',
			detail: 'Started a one-person software company on the side to sand down small Windows and Outlook annoyances, with Mail Alert quickly becoming its flagship product.',
		},
	},
	{
		slug: 'trayit',
		date: '1998-10',
		label: '1998',
		title: 'TrayIt! 98',
		size: 'tiny',
		kind: 'commit',
		branch: 'main',
		tag: 'trayit',
		links: [{ label: 'See in Projects', url: '/projects#trayit' }],
	},
	{
		slug: 'vertical',
		date: '1998-05',
		label: 'May 1998–Oct 2009',
		title: 'Outlook for your phone.',
		kicker: 'Artisoft → Vertical Communications · Principal Engineer → Software Architect',
		size: 'feature',
		kind: 'commit',
		branch: 'vertical',
		blame: {
			when: '1998–2009',
			message: 'Eleven years, twelve major releases',
			detail: 'Built ViewPoint for hundreds of thousands of users in six languages, and led a 14-developer distributed team as sole architect of Project Sapphire, its complete rewrite in C# and .NET.',
		},
	},
	{
		slug: 'dac',
		date: '1997-01',
		label: 'Jan 1997',
		title: 'First job: DAC Systems',
		description:
			'A data-driven IVR toolkit for phone systems. Telephony would follow me for the next twelve years.',
		size: 'minor',
		kind: 'commit',
		branch: 'main',
		blame: {
			when: 'Jan 1997',
			message: 'Build data-driven IVR toolkit at DAC',
			detail: 'First full-time engineering role out of college, writing phone-system automation tools and kicking off twelve years in telephony software.',
		},
	},
	{
		slug: 'origin',
		date: '1996-11',
		label: '1996',
		title: 'My first app took down the campus network.',
		size: 'feature',
		kind: 'commit',
		branch: 'main',
		tag: 'Tray E-Mail',
		blame: {
			when: '1996',
			message: 'Initial commit: Tray E-Mail',
			detail: 'A freeware Visual Basic email notifier that caught on fast enough to accidentally take down my college’s network for almost two days.',
			href: '/projects#bettasoft',
			linkLabel: 'See the shareware & freeware',
		},
	},
	{
		slug: 'wpi',
		date: '1993-08',
		label: '1993–1996',
		title: 'Worcester Polytechnic Institute',
		description:
			'B.S., Electrical and Computer Engineering, with a Computer Science specialization. Finished in 3.5 years (would have been 3, except one required class was only offered in the fall, so I packed the extra semester with upper-level CS courses and finally fell in love with software beyond the dry intro classes).',
		size: 'minor',
		kind: 'commit',
		branch: 'main',
		blame: {
			when: '1993–1996',
			message: 'B.S. Electrical & Computer Engineering',
			detail: 'Studied Electrical and Computer Engineering with a Computer Science specialization at Worcester Polytechnic Institute, where Tray E-Mail also happened.',
		},
	},
	{
		slug: 'building-pcs',
		label: 'Growing up',
		title: 'Taking things apart. Making them work.',
		description:
			'I started by taking apart electronics to fix broken things. Around age ten or eleven, I built my own PC with my dad’s help, and I’ve built my own ever since. Later, we started a side business building, upgrading, and repairing PCs. I dabbled in BASIC, QBasic, Pascal, and assembler, but hardware was what hooked me. Visual Basic was what finally made software click.',
		size: 'minor',
		kind: 'root',
		branch: 'main',
		tag: 'initial commit',
		blame: {
			when: 'Growing up',
			message: 'Hardware teardowns and Visual Basic',
			detail: 'Started by fixing broken electronics and building PCs with my dad, ran a small PC repair side business, and finally got hooked on software through Visual Basic.',
		},
	},
];
