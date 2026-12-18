import { expect, test } from '@playwright/test';
import { logRows } from '../src/data/log.ts';

for (const colorScheme of ['dark', 'light'] as const) {
	for (const width of [320, 390, 768, 1024, 1440]) {
		test(`${colorScheme} layout at ${width}px has navigation and fits the viewport`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await page.emulateMedia({ colorScheme });
			const errors: string[] = [];
			page.on('pageerror', error => errors.push(error.message));
			await page.goto('/');
			await expect(page.locator('h1')).toHaveAccessibleName('Eric Amodio');
			await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
			await expect(
				width < 768
					? page.getByRole('button', { name: 'Menu', exact: true })
					: page.getByRole('navigation', { name: 'Main navigation', exact: true }),
			).toBeVisible();
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
			await page.getByRole('button', { name: 'Customize appearance' }).click();
			const settings = page.getByRole('region', { name: 'Appearance', exact: true });
			await expect(settings).toBeVisible();
			const bounds = await settings.boundingBox();
			expect(bounds!.x).toBeGreaterThanOrEqual(0);
			expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
			await page.keyboard.press('Escape');
			await expect(settings).toBeHidden();
			expect(errors).toEqual([]);
		});
	}
}

test('mobile dialog traps focus, restores it, and navigates to actual sections', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	const menu = page.getByRole('button', { name: 'Menu', exact: true });
	await menu.click();
	const dialog = page.getByRole('dialog', { name: 'Site navigation' });
	await expect(dialog).toBeVisible();
	for (let i = 0; i < 12; i++) {
		await page.keyboard.press('Tab');
		expect(
			await page
				.locator('ea-site-menu')
				.evaluate(host => host.shadowRoot?.querySelector('dialog')?.contains(host.shadowRoot.activeElement)),
		).toBe(true);
	}
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(menu).toBeFocused();
	await menu.click();
	await dialog.getByRole('link', { name: 'About', exact: true }).click();
	await expect(page).toHaveURL(/#about$/);
	await expect(dialog).toBeHidden();
	await expect(page.locator('#about')).toBeFocused();
});

test('appearance follows the system until a choice is saved, then persists and resets', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto('/');
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	expect(await page.evaluate(() => localStorage.getItem('themeConfig'))).toBeNull();
	await page.emulateMedia({ colorScheme: 'light' });
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	await page.getByRole('button', { name: 'Customize appearance' }).click();
	await page.getByRole('button', { name: 'Ocean', exact: true }).click();
	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-palette', 'ocean');
	await page.emulateMedia({ colorScheme: 'dark' });
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	await page.getByRole('button', { name: 'Customize appearance' }).click();
	await page.getByRole('button', { name: 'Reset to system preference' }).click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await expect(page.locator('html')).toHaveAttribute('data-palette', 'purple');
	expect(await page.evaluate(() => localStorage.getItem('themeConfig'))).toBeNull();
	await page.evaluate(() =>
		window.scrollTo({ top: Math.round(document.body.scrollHeight / 2), behavior: 'instant' }),
	);
	const scrollBefore = await page.evaluate(() => window.scrollY);
	expect(scrollBefore).toBeGreaterThan(200);
	await page.getByRole('button', { name: 'Close appearance settings' }).click();
	const scrollAfter = await page.evaluate(() => window.scrollY);
	expect(Math.abs(scrollAfter - scrollBefore)).toBeLessThan(50);
});

test('portrait and project previews are keyboard operable with reduced motion', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 900 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	const card = page.locator('ea-dev-card');
	const flip = card.getByRole('button');
	await flip.focus();
	await page.keyboard.press('Enter');
	await expect(flip).toHaveAttribute('aria-expanded', 'true');
	await expect(card.getByText('On my bike, as often as I can.')).toBeVisible();
	expect(await card.locator('.back').evaluate(element => element.scrollHeight <= element.clientHeight)).toBe(true);
	expect(await card.locator('.card').evaluate(element => getComputedStyle(element).transitionDuration)).toBe('0s');
	expect(await card.locator('.card').evaluate(element => getComputedStyle(element).opacity)).toBe('1');
	const themePreview = page.locator('ea-project-preview[kind="amethyst"]');
	await themePreview.getByRole('button', { name: 'Light', exact: true }).focus();
	await page.keyboard.press('Space');
	await expect(themePreview.getByRole('img')).toHaveAttribute('src', '/assets/amethyst-light.webp');
	const watch = page.locator('ea-project-preview[kind="pure"]');
	await watch.getByRole('button', { name: 'Activity', exact: true }).click();
	await expect(watch.getByRole('img')).toHaveAttribute('src', '/assets/pure-activity.webp');
});

test('essential content and mobile navigation work without JavaScript', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
	const page = await context.newPage();
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Amodio');
	await expect(page.locator('#vscode')).toContainText('The Timeline view');
	await expect(page.locator('#talks')).toContainText('Talks, podcasts & interviews');
	await expect(page.locator('#talks')).toContainText('It Shipped That Way');
	await expect(page.locator('.log-row')).toHaveCount(logRows.length);
	await expect(page.locator('#log-now')).toContainText(logRows[0]!.title);
	await expect(page.locator('#log-gitkraken')).toContainText('Our job is not to write code.');
	await expect(page.locator('#agentic-story')).toContainText('The holiday break that changed how I build');
	await page.locator('.mobile-menu-fallback summary').click();
	await page
		.getByRole('navigation', { name: 'Mobile navigation' })
		.getByRole('link', { name: 'Talks & Writing' })
		.click();
	await expect(page.getByRole('heading', { name: "It's not (just) about the blame" })).toBeVisible();
	await page.goto('/blog/its-not-about-the-blame');
	await expect(page.locator('.article-content')).toContainText('GitLens');
	await page.goto('/projects');
	await expect(page.locator('#products a.archive-feature[href="/projects/ion"]')).toBeVisible();
	await expect(page.locator('#open-source a[href="https://github.com/eamodio"]')).toBeVisible();
	const toolNames = await page.locator('#open-source .archive-rows h3').allTextContents();
	expect(toolNames.findIndex(text => text.includes('Amethyst'))).toBeLessThan(
		toolNames.findIndex(text => text.includes('TortoiseGitCommands')),
	);
	await expect(page.locator('#bettasoft')).toContainText('Mail Alert');
	await expect(page.locator('#traythis')).toBeVisible();
	const earlyNames = await page.locator('#bettasoft .early-products h3').allTextContents();
	expect(earlyNames.findIndex(text => text.includes('Mail Alert'))).toBeLessThan(
		earlyNames.findIndex(text => text.includes('TrayIt! 98')),
	);
	await page.goto('/projects/ion');
	await expect(page.locator('#creative-studio')).toContainText('reusable building blocks');
	await expect(page.locator('#quivio')).toContainText('Led product, engineering, and UX');
	await expect(page.locator('.case-architecture')).toBeVisible();
	await expect(page.locator('.case-architecture')).toContainText('authoring application');
	await page.goto('/projects/kepler');
	await expect(page.locator('#why-kepler')).toContainText('Why build a new surface');
	await expect(page.locator('#shared-foundation')).toContainText('Shared foundation, new pace');
	await expect(page.locator('#architecture')).toBeVisible();
	await expect(page.locator('#architecture')).toContainText('Shared GitLens Core');
	await page.goto('/projects/gitlens');
	await expect(page.locator('#solo-to-scale')).toContainText('Solo to scale');
	await expect(page.locator('#graph-and-scale')).toContainText('CTO & the rebuilt graph');
	await expect(page.locator('#architecture')).toBeVisible();
	await expect(page.locator('#architecture')).toContainText('VS Code Extension API');
	await context.close();
});

test('published article fits mobile, preserves its date, and drafts are absent', async ({ page, request }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/blog/its-not-about-the-blame');
	await expect(page.locator('time')).toHaveText('January 15, 2019');
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
	for (const image of await page.locator('.article-content img').all()) {
		const bounds = await image.boundingBox();
		expect(bounds!.width).toBeLessThanOrEqual(350);
	}
	for (const draft of ['building-gitlens', 'developer-tools-evolution']) {
		expect((await request.get(`/blog/${draft}`)).status()).toBe(404);
	}
	expect((await request.get('/assets/social-image.jpg')).status()).toBe(200);
});

test('local links resolve and all local visual assets load, including shadow previews', async ({ page, request }) => {
	await page.goto('/');
	await page.evaluate(async () => {
		for (let y = 0; y < document.body.scrollHeight; y += 800) {
			scrollTo(0, y);
			await new Promise(resolve => setTimeout(resolve, 30));
		}
	});
	const images = page.locator('img');
	for (const image of await images.all()) {
		if (!(await image.isVisible())) continue;
		await image.scrollIntoViewIfNeeded();
		await expect(image).toHaveJSProperty('complete', true);
		expect(
			await image.evaluate(element => (element instanceof HTMLImageElement ? element.naturalWidth : 0)),
		).toBeGreaterThan(0);
	}
	for (const href of await page
		.locator('a[href^="#"]')
		.evaluateAll(links => [...new Set(links.map(link => link.getAttribute('href')!))])) {
		await expect(page.locator(href)).toHaveCount(1);
	}
	for (const url of [
		'/blog',
		'/blog/its-not-about-the-blame',
		'/blog/the-holiday-break-that-changed-how-i-build',
		'/assets/gitlens-graph.webp',
	]) {
		expect((await request.get(url)).ok()).toBe(true);
	}
});

test('builder thoughts rotate automatically, can pause, and stay still with reduced motion', async ({ page }) => {
	await page.clock.install();
	await page.goto('/');
	const line = page.locator('ea-builder-line');
	await expect(line).toHaveAttribute('motion-active');
	await expect(line.locator('.thought')).toHaveText('I build things.');
	const before = await page.locator('.hero-intro').first().boundingBox();
	await page.clock.runFor(4700);
	await expect(line.locator('.thought')).toHaveText('I build tools for developers.');
	const after = await page.locator('.hero-intro').first().boundingBox();
	expect(after!.y).toBeCloseTo(before!.y, 0);
	await line.getByRole('button', { name: 'Pause hero animations' }).focus();
	await page.keyboard.press('Space');
	await expect(line).not.toHaveAttribute('motion-active');
	await page.clock.fastForward(4700);
	await expect(line.locator('.thought')).toHaveText('I build tools for developers.');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(line.getByRole('button')).toHaveCount(0);
	await expect(line).not.toHaveAttribute('motion-active');
	await expect(page.locator('h1')).toHaveAccessibleName('Eric Amodio');
});

test('the card surface flips directly and both faces remain legible', async ({ page }) => {
	for (const width of [320, 768, 1440]) {
		await page.setViewportSize({ width, height: 1000 });
		await page.goto('/');
		const card = page.locator('ea-dev-card');
		const button = card.getByRole('button');
		await button.click({ position: { x: 100, y: 100 } });
		await expect(button).toHaveAttribute('aria-expanded', 'true');
		await expect(card.locator('.back')).toHaveAttribute('aria-hidden', 'false');
		expect(await card.locator('.back').evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
		await page.keyboard.press('Space');
		await expect(button).toHaveAttribute('aria-expanded', 'false');
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
	}
});

test('portrait tilt follows the pointer and resets for reduced motion', async ({ page }) => {
	await page.goto('/');
	const card = page.locator('ea-dev-card');
	await card.getByRole('button').hover({ position: { x: 25, y: 25 } });
	await expect.poll(() => card.evaluate(element => element.style.getPropertyValue('--tilt-x'))).not.toBe('');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect.poll(() => card.evaluate(element => element.style.getPropertyValue('--tilt-x'))).toBe('');
	await card.getByRole('button').hover({ position: { x: 50, y: 50 } });
	expect(await card.evaluate(element => element.style.getPropertyValue('--tilt-x'))).toBe('');
});

test('section navigation follows scrolling and preserves reduced-motion preferences', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	const nav = page.getByRole('navigation', { name: 'Main navigation', exact: true });
	for (const section of ['work', 'about', 'projects', 'talks']) {
		await page.locator(`#${section}`).evaluate(element => element.scrollIntoView());
		await expect(nav.locator(`[data-section="${section === 'talks' ? 'writing' : section}"]`)).toHaveAttribute(
			'aria-current',
			'location',
		);
		await expect(nav.locator('[aria-current]')).toHaveCount(1);
	}
	expect(
		await page
			.locator('.hero-stage')
			.evaluate(element =>
				element instanceof HTMLElement ? element.style.getPropertyValue('--mountain-fade') : '',
			),
	).toBe('0');
	for (const route of ['/projects', '/projects/kepler', '/projects/gitlens', '/projects/ion']) {
		await page.goto(route);
		await expect(nav.getByRole('link', { name: 'Projects', exact: true })).toHaveAttribute('aria-current', 'page');
		await expect(nav.locator('[aria-current]')).toHaveCount(1);
	}
});

test('conversation archive and Marvin work from the keyboard', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	const archive = page.locator('.conversation-archive');
	const firstTalk = archive.getByRole('link', { name: /Bringing Git Intelligence/ });
	await expect(firstTalk).toBeVisible();
	await firstTalk.focus();
	await expect(firstTalk).toBeFocused();
	await expect(archive.locator('li')).toHaveCount(7);
	const marvin = page.getByRole('button', { name: 'Say hello to Marvin the Martian' });
	await marvin.focus();
	await page.keyboard.press('Enter');
	await expect(marvin).toHaveAttribute('aria-expanded', 'true');
	await expect(page.locator('ea-marvin').getByRole('status')).toContainText('Marvin the Martian');
	await page.keyboard.press('Escape');
	await expect(marvin).toHaveAttribute('aria-expanded', 'false');
	await expect(marvin).toBeFocused();
});

for (const colorScheme of ['dark', 'light'] as const) {
	test(`projects page and case studies fit mobile and desktop in ${colorScheme}`, async ({ page, request }) => {
		await page.emulateMedia({ colorScheme });
		const errors: string[] = [];
		page.on('pageerror', error => errors.push(error.message));
		page.on('console', msg => {
			if (msg.type() === 'error') errors.push(msg.text());
		});
		for (const width of [320, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			for (const route of ['/projects', '/projects/kepler', '/projects/gitlens', '/projects/ion']) {
				const response = await page.goto(route);
				expect(response?.status()).toBe(200);
				expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
				const headingLevels = await page
					.locator('main h1, main h2, main h3, main h4, main h5, main h6')
					.evaluateAll(headings => headings.map(heading => Number(heading.tagName.slice(1))));
				expect(headingLevels.filter(level => level === 1)).toHaveLength(1);
				expect(headingLevels[0]).toBe(1);
				for (let index = 1; index < headingLevels.length; index++) {
					expect(headingLevels[index]).toBeLessThanOrEqual(headingLevels[index - 1]! + 1);
				}
				for (const href of await page
					.locator('main a[href^="#"]')
					.evaluateAll(links => links.map(link => link.getAttribute('href')!))) {
					await expect(page.locator(href)).toHaveCount(1);
				}
			}
		}
		expect(errors).toEqual([]);
		const video = page.locator('video');
		await expect(video).toHaveAttribute('preload', 'none');
		expect(await video.evaluate((element: HTMLVideoElement) => element.paused)).toBe(true);
		await video.focus();
		await page.keyboard.press('Space');
		await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0);
		await video.evaluate((element: HTMLVideoElement) => element.pause());
		for (const asset of ['/assets/creative-studio.webp', '/assets/quivio-editor.webp', '/assets/quivio-demo.mp4']) {
			expect((await request.get(asset)).ok()).toBe(true);
		}
	});
}

test('all original social destinations are available in desktop and mobile headers', async ({ page }) => {
	for (const width of [390, 768, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/');
		if (width < 768) await page.getByRole('button', { name: 'Menu', exact: true }).click();
		const socials = width < 768 ? page.locator('ea-site-menu .social') : page.locator('.header-social');
		const contactHref = width < 768 ? 'mailto:eric@amod.io' : '#contact';
		for (const href of [
			'https://github.com/eamodio',
			'https://bsky.app/profile/eric.amod.io',
			'https://www.linkedin.com/in/eamodio/',
			contactHref,
		]) {
			await expect(socials.locator(`a[href="${href}"]`)).toBeVisible();
		}
	}
});

test('hero effects remain active beside the mobile card and stop beyond the hero', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 700 });
	await page.goto('/');
	const line = page.locator('ea-builder-line');
	await page.locator('ea-dev-card').scrollIntoViewIfNeeded();
	await expect(line).toHaveAttribute('motion-active');
	await page.locator('#work').evaluate(element => element.scrollIntoView({ behavior: 'instant' }));
	await expect(line).not.toHaveAttribute('motion-active');
});

test('image inspection and project artwork respond to the pointer without moving controls', async ({ page }) => {
	await page.goto('/');
	const lens = page.locator('ea-image-lens');
	await lens.hover({ position: { x: 60, y: 80 } });
	await expect(lens).toHaveAttribute('active');
	await expect(lens.locator('.lens')).toBeVisible();
	expect(await lens.locator('.lens').evaluate(el => getComputedStyle(el).backgroundImage)).toContain(
		'gitlens-graph.webp',
	);
	const preview = page.locator('ea-project-preview[kind="pure"]');
	await preview.locator('.preview').hover({ position: { x: 35, y: 40 } });
	await expect.poll(() => preview.evaluate(el => el.style.getPropertyValue('--art-x'))).not.toBe('');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(lens).not.toHaveAttribute('active');
	await expect.poll(() => preview.evaluate(el => el.style.getPropertyValue('--art-x'))).toBe('');
});

test('image lens lightbox opens on click and Enter, locks scroll, and restores focus on Escape', async ({ page }) => {
	await page.goto('/');
	const lens = page.locator('ea-image-lens[lightbox]').first();
	const trigger = lens.locator('a');
	const dialog = lens.locator('dialog.lightbox');

	await trigger.scrollIntoViewIfNeeded();
	await trigger.click();
	await expect(dialog).toHaveAttribute('open', '');
	await expect(dialog).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden');

	await page.keyboard.press('Escape');
	await expect(dialog).not.toHaveAttribute('open');
	await expect(dialog).toBeHidden();
	await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe('');
	await expect(trigger).toBeFocused();

	await page.keyboard.press('Enter');
	await expect(dialog).toHaveAttribute('open', '');
	expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden');

	await page.keyboard.press('Escape');
	await expect(dialog).not.toHaveAttribute('open');
	await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe('');
	await expect(trigger).toBeFocused();
});

test('theme icon reports the active mode and palette, and header reacts on every page', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await page.goto('/blog');
	const theme = page.locator('ea-theme-toggle');
	await expect(theme.locator('.theme-icon')).toHaveAttribute('data-mode', 'dark');
	expect(
		await theme
			.locator('.theme-icon path')
			.first()
			.evaluate(el => el instanceof SVGPathElement),
	).toBe(true);
	await theme.getByRole('button', { name: 'Customize appearance' }).click();
	await theme.getByRole('button', { name: 'Light', exact: false }).click();
	await theme.getByRole('button', { name: 'Ocean', exact: true }).click();
	await expect(theme.locator('.theme-icon')).toHaveAttribute('data-mode', 'light');
	await expect(theme.getByRole('button', { name: 'Customize appearance' })).toHaveAttribute(
		'aria-description',
		'light mode, ocean palette',
	);
	await page.keyboard.press('Escape');
	await page.goto('/blog/its-not-about-the-blame');
	await page.evaluate(() => scrollTo(0, 200));
	await expect(page.locator('.site-header')).toHaveClass(/is-scrolled/);
	await page.getByRole('link', { name: 'Eric Amodio, home', exact: true }).first().click();
	await expect(page).toHaveURL(/\/$/);
	await expect(page.locator('h1')).toHaveAccessibleName('Eric Amodio');
	await page.goBack();
	await expect(page).toHaveURL(/its-not-about-the-blame/);
});

test('card traces the mountain range once per flip and respects reduced motion', async ({ page }) => {
	await page.goto('/');
	const card = page.locator('ea-dev-card');
	await card.getByRole('button').click();
	const mountain = card.locator('.landscape .trail-ridge');
	await expect(mountain).toHaveCSS('animation-name', 'trace-mountains');
	await expect(mountain).toHaveCSS('stroke-dashoffset', '0px');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(mountain).toHaveCSS('animation-name', 'none');
});

for (const { sectionId, sectionName } of [
	{ sectionId: 'log-gitkraken', sectionName: 'the GitKraken feature' },
	{ sectionId: 'log-gitlens-10-years', sectionName: 'the GitLens feature' },
]) {
	test(`the blame line in ${sectionName} opens its hover card on focus and closes on Escape`, async ({ page }) => {
		await page.goto('/');

		const trigger = page.locator(`#${sectionId} ea-blame .blame__trigger`).first();
		const card = page.locator(`#${sectionId} ea-blame .blame__card`).first();

		await expect(card).toBeHidden();
		await trigger.focus();
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await expect(card).toBeVisible();

		await page.keyboard.press('Escape');
		await expect(card).toBeHidden();
	});
}

test('tapping a closed blame trigger opens its card and tapping again closes it', async ({ browser }) => {
	const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 } });
	const page = await context.newPage();
	await page.goto('/');

	const trigger = page.locator('#log-gitkraken ea-blame .blame__trigger').first();
	const card = page.locator('#log-gitkraken ea-blame .blame__card').first();

	await trigger.scrollIntoViewIfNeeded();
	await expect(card).toBeHidden();
	await trigger.tap();
	await expect(trigger).toHaveAttribute('aria-expanded', 'true');
	await expect(card).toBeVisible();

	await trigger.tap();
	await expect(trigger).toHaveAttribute('aria-expanded', 'false');
	await expect(card).toBeHidden();
	await context.close();
});

test('legacy work routes redirect to projects and preserve fragments', async ({ page }) => {
	await page.goto('/work#bettasoft');
	await expect(page).toHaveURL(/\/projects#bettasoft$/);
	await expect(page.locator('#bettasoft')).toBeVisible();
	await page.goto('/work/ion#quivio');
	await expect(page).toHaveURL(/\/projects\/ion#quivio$/);
	await expect(page.locator('#quivio')).toBeVisible();
});

test('404 page renders navigation links and fits mobile and desktop', async ({ page }) => {
	for (const width of [320, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/404');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Commit not found.');
		await expect(page.locator('main a[href="/"]')).toBeVisible();
		await expect(page.locator('main a[href="/projects"]')).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
	}
});

test('blog index lists published posts, omits drafts, navigates cleanly, and fits mobile', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/blog');
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Mostly building.');
	const rows = page.locator('.post-row');
	await expect(rows).toHaveCount(2);
	await expect(rows.nth(0)).toContainText('The holiday break that changed how I build');
	await expect(rows.nth(1)).toContainText("It's not (just) about the blame");
	for (const draft of ['building-gitlens', 'developer-tools-evolution']) {
		await expect(page.locator(`a[href*="${draft}"]`)).toHaveCount(0);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
	await rows.nth(0).getByRole('link', { name: 'The holiday break that changed how I build', exact: true }).click();
	await expect(page).toHaveURL(/\/blog\/the-holiday-break-that-changed-how-i-build$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('The holiday break that changed how I build');
});

test('subpages render breadcrumbs with aria-current and working parent links', async ({ page }) => {
	const cases = [
		{ route: '/projects', current: 'Projects', parentLabel: 'Home', parentUrl: /\/#projects$/ },
		{ route: '/projects/kepler', current: 'Kepler', parentLabel: 'Projects', parentUrl: /\/projects$/ },
		{ route: '/projects/gitlens', current: 'GitLens', parentLabel: 'Projects', parentUrl: /\/projects$/ },
		{ route: '/projects/ion', current: 'ion interactive', parentLabel: 'Projects', parentUrl: /\/projects$/ },
		{ route: '/blog', current: 'Writing', parentLabel: 'Home', parentUrl: /\/#writing$/ },
		{
			route: '/blog/its-not-about-the-blame',
			current: 'Article',
			parentLabel: 'Writing',
			parentUrl: /\/blog$/,
		},
	];

	for (const { route, current, parentLabel, parentUrl } of cases) {
		await page.goto(route);
		const breadcrumb = page.locator('nav.page-breadcrumb');
		await expect(breadcrumb).toBeVisible();
		await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(current);
		const parentLink = breadcrumb.locator('a.back-link');
		await expect(parentLink).toHaveText(parentLabel);
		await parentLink.click();
		await expect(page).toHaveURL(parentUrl);
	}
});

test('cross-page hash navigation lands on the target section and enables smooth-scroll after load', async ({
	page,
}) => {
	await page.goto('/projects');
	await expect(page.locator('html')).toHaveClass(/\bsmooth-scroll\b/);

	await page.locator('nav.page-breadcrumb a.back-link').click();
	await expect(page).toHaveURL(/\/#projects$/);
	await expect(page.locator('html')).toHaveClass(/\bsmooth-scroll\b/);

	const metrics = await page.locator('#projects').evaluate(element => ({
		top: element.getBoundingClientRect().top,
		scrollY: window.scrollY,
		viewportHeight: window.innerHeight,
	}));
	expect(metrics.scrollY).toBeGreaterThan(0);
	expect(metrics.top).toBeGreaterThanOrEqual(-50);
	expect(metrics.top).toBeLessThan(metrics.viewportHeight);
});

test('CodeStream and ion feature chapters and homepage projects spotlight render expected cards and links', async ({
	page,
}) => {
	await page.goto('/');
	await page.locator('[data-log-expand]').click();

	const codestreamCards = page.locator('#codestream .contribution-list li');
	await expect(codestreamCards).toHaveCount(3);
	for (const heading of ['Cross-IDE LSP architecture', 'Slack-in-VS-Code to Codemarks', 'Upstream VS Code APIs']) {
		await expect(page.locator('#codestream')).toContainText(heading);
	}

	const ionCards = page.locator('#ion .contribution-list li');
	await expect(ionCards).toHaveCount(4);
	for (const heading of [
		'Creative Studio',
		'Extensibility & QuickStart Cloud',
		'Cloud scale & modernization',
		'Quivio',
	]) {
		await expect(page.locator('#ion')).toContainText(heading);
	}
	await expect(page.locator('#ion .ion-visual a')).toHaveAttribute('href', '/projects/ion');

	const spotlight = page.locator('section#projects');
	await expect(spotlight.locator('.project-card[href="/projects/kepler"]')).toBeVisible();
	await expect(spotlight.locator('.project-card[href="/projects/gitlens"]')).toBeVisible();
	await expect(spotlight.locator('.project-card[href="/projects/ion"]')).toBeVisible();
	await expect(spotlight.locator('.project-card[href="/projects#open-source"]')).toBeVisible();
	const allProjectsLink = spotlight.locator('.projects-head a[href="/projects"]');
	await expect(allProjectsLink).toBeVisible();
	await allProjectsLink.click();
	await expect(page).toHaveURL(/\/projects$/);
	await expect(page.locator('#kepler')).toBeVisible();
	await expect(page.locator('#gitlens')).toBeVisible();
});
