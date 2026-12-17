export const palettes = ['purple', 'ocean', 'forest', 'sunset', 'mono'] as const;
export type Palette = (typeof palettes)[number];

export interface NavLink {
	label: string;
	hash: string;
	section: string;
	page?: string;
	isContact?: boolean;
}

export const navLinks: readonly NavLink[] = [
	{ label: 'About', hash: '#about', section: 'about' },
	{ label: 'Career', hash: '#work', section: 'work' },
	{ label: 'Projects', hash: '#projects', section: 'projects', page: '/projects' },
	{ label: 'Talks & Writing', hash: '#writing', section: 'writing', page: '/blog' },
	{ label: 'Say hello', hash: '#contact', section: 'contact', isContact: true },
];

export type SocialId = 'github' | 'bluesky' | 'twitter' | 'linkedin' | 'email';

export interface SocialLink {
	id: SocialId;
	label: string;
	ariaLabel: string;
	url: string;
	external: boolean;
}

export const socialLinks: readonly SocialLink[] = [
	{
		id: 'github',
		label: 'GitHub',
		ariaLabel: 'Eric on GitHub',
		url: 'https://github.com/eamodio',
		external: true,
	},
	{
		id: 'bluesky',
		label: 'Bluesky',
		ariaLabel: 'Eric on Bluesky',
		url: 'https://bsky.app/profile/eric.amod.io',
		external: true,
	},
	{
		id: 'twitter',
		label: 'Twitter',
		ariaLabel: 'Eric on Twitter',
		url: 'https://twitter.com/eamodio',
		external: true,
	},
	{
		id: 'linkedin',
		label: 'LinkedIn',
		ariaLabel: 'Eric on LinkedIn',
		url: 'https://www.linkedin.com/in/eamodio/',
		external: true,
	},
	{
		id: 'email',
		label: 'Email',
		ariaLabel: 'Email Eric',
		url: 'mailto:eric@amod.io',
		external: false,
	},
];

export const gitlens = {
	installs: '50M+',
	url: 'https://www.gitkraken.com/gitlens',
	source: 'https://github.com/gitkraken/vscode-gitlens',
};

export type TalkSlug = 'story-of-vscode' | 'dockercon';

export interface Talk {
	description: string;
	url: string;
	image: string;
	action: string;
}

export const talks: Record<TalkSlug, Talk> = {
	'story-of-vscode': {
		description:
			'Featured alongside the team behind VS Code, sharing both sides of the story: building GitLens in the extension ecosystem and joining Microsoft to work on VS Code itself.',
		url: 'https://www.youtube.com/watch?v=kHL3XzjpT5w',
		image: '/assets/documentary.webp',
		action: 'Watch the documentary',
	},
	dockercon: {
		description:
			'A conversation with Justin Cormack at DockerCon 2023 about AI, developer tools, and keeping our attention on the problems we’re actually trying to solve.',
		url: 'https://www.youtube.com/watch?v=FBwD7tOTpgg',
		image: '/assets/dockercon.webp',
		action: 'Watch the excerpt',
	},
};
