import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const STATIC_ROUTES = [
	'/',
	'/projects/',
	'/projects/kepler/',
	'/projects/gitlens/',
	'/projects/ion/',
	'/blog/',
] as const;

function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
	const base = site ?? new URL('https://amod.io');
	const posts = (await getCollection('blog', ({ data }) => !data.draft)).sort(
		(a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
	);

	const entries: string[] = [];
	for (const route of STATIC_ROUTES) {
		const loc = escapeXml(new URL(route, base).href);
		entries.push(`\t<url>\n\t\t<loc>${loc}</loc>\n\t</url>`);
	}
	for (const post of posts) {
		const loc = escapeXml(new URL(`/blog/${post.id}/`, base).href);
		const lastmod = post.data.pubDate.toISOString().slice(0, 10);
		entries.push(`\t<url>\n\t\t<loc>${loc}</loc>\n\t\t<lastmod>${lastmod}</lastmod>\n\t</url>`);
	}

	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;

	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
		},
	});
};
