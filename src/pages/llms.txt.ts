import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { conversations, earlySoftware, flagshipWork, toolsArchive } from '../data/history.js';
import { logRows } from '../data/log.js';
import { gitlens, socialLinks } from '../data/site.js';

function toAbsoluteUrl(url: string, base: URL): string {
	return new URL(url, base).href;
}

function collapseWhitespace(value: string): string {
	return value.replace(/\s*\n+\s*/g, ' ').trim();
}

export const GET: APIRoute = async ({ site }) => {
	const base = site ?? new URL('https://amod.io');
	const posts = (await getCollection('blog', ({ data }) => !data.draft)).sort(
		(a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
	);

	const lines: string[] = [
		'# Eric Amodio',
		'',
		`> Creator of GitLens (${gitlens.installs} installs). CTO at GitKraken. Former Principal Software Engineer on VS Code at Microsoft. Microsoft MVP (Developer Technologies).`,
		'',
		'## Links',
		'',
		`- Website: ${toAbsoluteUrl('/', base)}`,
		`- Projects: ${toAbsoluteUrl('/projects', base)}`,
		`- Kepler case study: ${toAbsoluteUrl('/projects/kepler', base)}`,
		`- GitLens case study: ${toAbsoluteUrl('/projects/gitlens', base)}`,
		`- ion interactive case study: ${toAbsoluteUrl('/projects/ion', base)}`,
		`- Writing: ${toAbsoluteUrl('/blog', base)}`,
		'- Email: mailto:eric@amod.io',
	];

	for (const link of socialLinks) {
		if (!link.external) continue;
		lines.push(`- ${link.label}: ${link.url}`);
	}

	lines.push('', '## Career Timeline', '');
	for (const row of logRows) {
		if (row.size === 'tiny') continue;
		const heading = row.kicker ? `${row.label} · ${row.kicker}` : row.label;
		const title = row.title.endsWith('.') ? row.title : `${row.title}.`;
		const summary = collapseWhitespace(row.description ?? row.blame?.detail ?? '');
		lines.push(summary ? `- **${heading}**: ${title} ${summary}` : `- **${heading}**: ${row.title}`);
	}

	lines.push('', '## Flagship Products & Platforms', '');
	for (const item of flagshipWork) {
		const linkParts: string[] = [];
		for (const link of item.links) {
			linkParts.push(`[${link.label}](${toAbsoluteUrl(link.url, base)})`);
		}
		const suffix = linkParts.length > 0 ? ` (${linkParts.join(', ')})` : '';
		lines.push(`- **${item.name}** (${item.kind}): ${item.description}${suffix}`);
	}
	lines.push(
		`- **Creative Studio & Quivio** (2010–2017 · ion interactive): WYSIWYG drag-and-drop web-authoring environment powered by ~40 composable web-component widgets, plus Quivio for interactive quizzes, assessments, and finders. ([Case study](${toAbsoluteUrl('/projects/ion', base)}))`,
	);

	lines.push('', '## Open Source & Shareware', '');
	for (const tool of toolsArchive) {
		lines.push(`- [${tool.name}](${tool.url}) (${tool.kind}): ${tool.description}`);
	}
	for (const product of earlySoftware) {
		lines.push(
			`- [${product.name}](${toAbsoluteUrl(`/projects#${product.id}`, base)}) (${product.kind}): ${product.description}`,
		);
	}

	lines.push('', '## Talks, Podcasts & Writing', '');
	for (const post of posts) {
		const date = post.data.pubDate.toISOString().slice(0, 10);
		const url = toAbsoluteUrl(`/blog/${post.id}`, base);
		lines.push(`- [${post.data.title}](${url}) (${date} · Article): ${post.data.description}`);
	}
	for (const item of conversations) {
		lines.push(`- [${item.title}](${item.url}) (${item.year} · ${item.type} · ${item.event})`);
	}

	return new Response(`${lines.join('\n')}\n`, {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
		},
	});
};
