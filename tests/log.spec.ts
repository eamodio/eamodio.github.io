import { type Page, expect, test } from '@playwright/test';
import { logRows } from '../src/data/log.ts';

const cutoffIndex = logRows.findIndex(row => row.slug === 'gitlens-created');
const INITIAL_VISIBLE_ROWS = logRows.slice(0, cutoffIndex + 1).filter(row => row.size !== 'tiny').length;
const EXPANDED_HIGHLIGHT_ROWS = logRows.filter(row => row.size !== 'tiny').length;
const ALL_LOG_ROWS = logRows.length;

test('the homepage renders the full history with branch lanes and pills', async ({ page }) => {
	await page.goto('/');

	await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
	await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Eric Amodio');
	await expect(page.locator('#about')).toHaveCount(1);
	await expect(page.locator('#talks')).toHaveCount(1);

	const visibleRows = page.locator('.log-row:visible');
	await expect(visibleRows).toHaveCount(INITIAL_VISIBLE_ROWS);
	await expect(visibleRows.first().locator('.log-row__date')).toHaveText('Working changes');

	const expandButton = page.locator('[data-log-expand]');
	await expect(expandButton).toBeVisible();
	await expect(expandButton).toContainText('Show earlier history');
	await expandButton.click();

	await expect(visibleRows).toHaveCount(EXPANDED_HIGHLIGHT_ROWS);
	await expect(visibleRows.last().locator('.pill--tag')).toContainText('initial commit');

	await page.locator('#log-gitkraken').evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
	const status = page.locator('ea-log-status');
	await expect(status).toHaveAttribute('visible', '');
	const depthButton = status.locator('button.depth');
	await expect(depthButton).toHaveAttribute('aria-pressed', 'false');
	await expect(depthButton.locator('.depth__opt.is-active')).toHaveText('Highlights');
	await depthButton.click();

	await expect(depthButton).toHaveAttribute('aria-pressed', 'true');
	await expect(depthButton.locator('.depth__opt.is-active')).toHaveText('All');
	await expect(visibleRows).toHaveCount(ALL_LOG_ROWS);

	const branchPaths = page.locator('ea-story-log svg.graph path.branch');
	await expect.poll(() => branchPaths.count()).toBeGreaterThanOrEqual(9);

	const branchNames = await page.locator('.pill--branch').allTextContents();
	for (const name of [
		'main',
		'vertical',
		'bettasoft',
		'211me',
		'ion',
		'codestream',
		'vscode',
		'gitlens',
		'gitkraken',
	]) {
		expect(branchNames.some(text => text.includes(name))).toBe(true);
	}
});

test('scrolling to a mid-page row commits it and checks it out as HEAD', async ({ page }) => {
	await page.goto('/');

	await page.locator('.log-jumps a[href="#log-ion"]').click();
	const ionRow = page.locator('#log-ion');
	await expect(ionRow).toBeVisible();
	await ionRow.evaluate(element => element.scrollIntoView({ block: 'start' }));

	await expect.poll(() => ionRow.evaluate(element => element.classList.contains('is-committed'))).toBe(true);
	await expect.poll(() => ionRow.evaluate(element => element.classList.contains('is-current'))).toBe(true);
	await expect.poll(() => page.locator('ea-story-log').getAttribute('data-current-branch')).toBe('ion');
	await expect(page.locator('ea-log-status')).toContainText('ion interactive');
});

test('reduced motion keeps scroll-driven branch drawing with no running animation', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');

	const paths = page.locator('ea-story-log svg.graph path.branch');
	await expect.poll(() => paths.count()).toBeGreaterThan(0);

	await expect
		.poll(() =>
			paths.evaluateAll(elements =>
				elements.some(element => Number.parseFloat(getComputedStyle(element).strokeDashoffset) < 0),
			),
		)
		.toBe(true);

	const count = await paths.count();
	for (let i = 0; i < count; i++) {
		const path = paths.nth(i);
		await expect.poll(() => path.evaluate(element => getComputedStyle(element).animationName)).toBe('none');
	}

	await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));

	for (let i = 0; i < count; i++) {
		const path = paths.nth(i);
		await expect(path).toHaveCSS('stroke-dashoffset', '0px');
		await expect.poll(() => path.evaluate(element => getComputedStyle(element).animationName)).toBe('none');
	}
});

test('the floating log status bar fits mobile and desktop with no horizontal overflow', async ({ page }) => {
	for (const width of [320, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/');
		await page
			.locator('#log-gitkraken')
			.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
		await expect(page.locator('ea-log-status')).toHaveAttribute('visible', '');
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
	}
});

test('hovering a graph node highlights its row and branch and shows a tooltip', async ({ page }) => {
	await page.goto('/');
	await page.locator('[data-log-expand]').click();
	const host = page.locator('ea-story-log');
	const row = page.locator('#log-ion');
	await row.scrollIntoViewIfNeeded();
	await expect.poll(() => row.evaluate(el => el.classList.contains('is-committed'))).toBe(true);
	const index = await row.evaluate(el =>
		Array.from(el.parentElement?.children ?? [])
			.filter(child => getComputedStyle(child).display !== 'none')
			.indexOf(el),
	);
	const node = host.locator(`svg.graph .node:not(.node--junction)[data-row="${index}"]`);
	await node.hover();
	await expect.poll(() => row.evaluate(el => el.classList.contains('is-hovered'))).toBe(true);
	await expect.poll(() => host.getAttribute('data-hover-branch')).toBe('ion');
	await expect(row.locator('ea-blame .blame__card')).toBeVisible();
	await page.mouse.move(5, 5);
	await expect.poll(() => row.evaluate(el => el.classList.contains('is-hovered'))).toBe(false);
	await expect(row.locator('ea-blame .blame__card')).toBeHidden();

	await row.locator('.log-row__title').hover();
	await expect.poll(() => node.evaluate(el => el.classList.contains('is-hover'))).toBe(true);
	await expect.poll(() => host.getAttribute('data-hover-branch')).toBeNull();
	await expect.poll(() => row.evaluate(el => el.classList.contains('is-hovered'))).toBe(false);
	await expect(host.locator('.tip')).toHaveCount(0);
	await page.mouse.move(5, 5);
	await expect.poll(() => node.evaluate(el => el.classList.contains('is-hover'))).toBe(false);
});

test('forks and merges land on junction dots', async ({ page }) => {
	await page.goto('/');
	await page.locator('[data-log-expand]').click();
	const junctions = page.locator('ea-story-log svg.graph .node--junction');
	await expect.poll(() => junctions.count()).toBeGreaterThanOrEqual(8);
});

test('the agentic story is an accessible collapsed disclosure with the full essay inside', async ({ page }) => {
	await page.goto('/');

	const story = page.locator('#agentic-story');
	const summary = story.locator('summary');
	await expect(summary).toContainText('The holiday break that changed how I build');
	await expect(story).toHaveCount(1);
	await expect(story).not.toHaveAttribute('open', '');

	await summary.focus();
	await summary.press('Enter');
	await expect(story).toHaveAttribute('open', '');
	await expect(page.locator('#log-gitkraken .current-work-lede')).toContainText('They don’t solve the problem.');
	await expect(story).toContainText('The scarce things turned out to be');
	await expect(story).toContainText('the taste to iterate until they feel right');
});

test('the legacy log route redirects to the homepage and preserves chapter fragments', async ({ page }) => {
	await page.goto('/log#log-ion');
	await expect(page).toHaveURL(/\/#log-ion$/);
	await expect(page.locator('#log-ion')).toBeVisible();
});

test('personal introduction precedes the graph and offline closes before contact', async ({ page }) => {
	await page.goto('/');
	expect(
		await page
			.locator('#about')
			.evaluate(el =>
				Boolean(
					el.compareDocumentPosition(document.querySelector('#work')!) & Node.DOCUMENT_POSITION_FOLLOWING,
				),
			),
	).toBe(true);
	expect(await page.locator('.field-note').evaluate(el => el.nextElementSibling?.id)).toBe('contact');
	await page.locator('#about').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
	await expect(page.locator('.desktop-nav a[data-section="about"]')).toHaveAttribute('aria-current', 'location');
	await page.locator('#work').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
	await expect(page.locator('.desktop-nav a[data-section="work"]')).toHaveAttribute('aria-current', 'location');
});

test('reduced motion keeps the portrait in layout and content readable', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await expect(page.locator('.hero-portrait')).toHaveCSS('position', 'relative');
	await expect(page.locator('.hero-portrait')).toHaveCSS('translate', 'none');
	await expect(page.locator('.personal-trail-path')).toHaveCSS('stroke-dashoffset', '0px');
	await expect(page.locator('.contact-section h2')).toHaveCSS('opacity', '1');
});

test('project spotlight sits after the timeline while previews and featured talks live in the timeline', async ({
	page,
}) => {
	await page.goto('/');
	await expect(page.locator('section#projects')).toHaveCount(1);
	await expect(page.locator('section#projects .project-card')).toHaveCount(4);
	await expect(page.locator('ea-project-preview')).toHaveCount(2);
	await expect(page.locator('#log-amethyst ea-project-preview')).toHaveCount(1);
	await expect(page.locator('#log-pure ea-project-preview')).toHaveCount(1);
	for (const slug of ['dockercon', 'story-of-vscode']) {
		await expect(page.locator(`#log-${slug} a:has(img)`)).toHaveCount(1);
	}
	await expect(page.locator('.conversation-archive')).toHaveCount(1);
});

test('the hero keeps its rotating introduction and types the Git command the timeline answers', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('.hero ea-builder-line')).toHaveCount(1);
	await expect(page.locator('.hero .hero-prompt')).toContainText('$ git log');
	await expect(page.locator('#work ea-story-log')).toHaveCount(1);
});

async function waitForAnimationFrames(page: Page, count = 2) {
	await page.evaluate(
		frames =>
			new Promise<void>(resolve => {
				let remaining = frames;
				const step = () => {
					if (--remaining <= 0) resolve();
					else requestAnimationFrame(step);
				};
				requestAnimationFrame(step);
			}),
		count,
	);
}

async function approachCommit(page: Page, slug: string) {
	await page.goto('/');
	await page.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto'));
	await page.locator('ea-story-log svg.graph .branch').first().waitFor({ state: 'attached' });
	await page.locator(`#log-${slug}`).evaluate(el =>
		window.scrollTo({
			top: window.scrollY + el.getBoundingClientRect().top - innerHeight * 0.7 - 100,
			behavior: 'instant',
		}),
	);
	await waitForAnimationFrames(page);
	await page.evaluate(() => scrollBy({ top: 140, behavior: 'instant' }));
}

test('a merge reveals once with lane highlights and keeps its title anchored', async ({ page }) => {
	await approachCommit(page, 'gitkraken-cto');
	const row = page.locator('#log-gitkraken-cto');
	await expect(row).toHaveClass(/is-revealing/);
	await expect.poll(() => page.locator('ea-story-log .commit-effect').count()).toBeGreaterThan(1);
	const top = await row.locator('.log-row__title').evaluate(el => el.getBoundingClientRect().top);
	const minimumOpacity = await row.evaluate(async el => {
		let minimum = 1;
		while (el.classList.contains('is-revealing')) {
			for (const target of el.querySelectorAll('.log-row__title, .log-row__description')) {
				let opacity = 1;
				for (let node: Element | null = target; node && node !== el.parentElement; node = node.parentElement) {
					opacity *= Number(getComputedStyle(node).opacity);
				}
				minimum = Math.min(minimum, opacity);
			}
			await new Promise(requestAnimationFrame);
		}
		return minimum;
	});
	expect(minimumOpacity).toBeGreaterThanOrEqual(0.71);

	await expect(row).not.toHaveClass(/is-revealing/);
	expect(await row.locator('.log-row__title').evaluate(el => el.getBoundingClientRect().top)).toBeCloseTo(top, 0);
	await page.evaluate(() => scrollBy({ top: -300, behavior: 'instant' }));
	await waitForAnimationFrames(page);
	await page.evaluate(() => scrollBy({ top: 300, behavior: 'instant' }));
	await expect(row).toHaveClass(/is-committed/);
	await expect(row).not.toHaveClass(/is-revealing/);
});

test('fast jumps catch up skipped commits and reduced motion cancels active effects', async ({ page }) => {
	await approachCommit(page, 'gitkraken-cto');
	await expect(page.locator('#log-gitkraken-cto')).toHaveClass(/is-revealing/);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(page.locator('ea-story-log .commit-effect')).toHaveCount(0);
	await expect(page.locator('.log-row.is-committed')).toHaveCount(INITIAL_VISIBLE_ROWS);
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/');
	await page.locator('[data-log-expand]').click();
	await expect(page.locator('#log-wpi')).toBeVisible();
	await page.locator('#log-wpi').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
	await expect(page.locator('.log-row.is-committed')).toHaveCount(EXPANDED_HIGHLIGHT_ROWS);
	await expect(page.locator('ea-story-log .commit-effect')).toHaveCount(0);
});

test('the status bar branch button opens a chapter switcher and jumps across collapsed history', async ({ page }) => {
	await page.goto('/');

	await page.locator('#log-gitkraken').evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
	const status = page.locator('ea-log-status');
	await expect(status).toHaveAttribute('visible', '');

	const branchButton = status.locator('button.branch');
	await branchButton.click();

	const menu = status.getByRole('menu');
	await expect(menu).toBeVisible();
	const ionItem = menu.getByRole('menuitem', { name: /\bion\b/ });
	await expect(ionItem).toBeVisible();

	await ionItem.click();
	await expect(menu).toBeHidden();
	await expect(page.locator('.log-row:visible')).toHaveCount(EXPANDED_HIGHLIGHT_ROWS);

	const ionRow = page.locator('#log-ion');
	await expect(ionRow).toBeVisible();
	await expect.poll(() => ionRow.evaluate(el => el.classList.contains('is-current'))).toBe(true);

	await branchButton.click();
	await expect(menu).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
	await expect(branchButton).toBeFocused();
});

test('keyboard stepping moves through career log rows and ignores keys while Marvin modal is open', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await page.locator('ea-story-log svg.graph .branch').first().waitFor({ state: 'attached' });

	const visibleIds = await page.locator('.log-row:visible').evaluateAll(rows => rows.map(row => row.id));
	const startIndex = visibleIds.indexOf('log-gitkraken');
	expect(startIndex).toBeGreaterThanOrEqual(0);
	expect(startIndex + 2).toBeLessThan(visibleIds.length);

	await page.locator('#log-gitkraken').evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
	await expect(page.locator('#log-gitkraken')).toHaveClass(/\bis-current\b/);

	await page.keyboard.press('j');
	await expect(page.locator(`#${visibleIds[startIndex + 1]}`)).toHaveClass(/\bis-current\b/);

	const statusBranch = page.locator('ea-log-status button.branch');
	await statusBranch.focus();
	await page.keyboard.press('ArrowDown');
	await expect(page.locator(`#${visibleIds[startIndex + 2]}`)).toHaveClass(/\bis-current\b/);

	await page.keyboard.press('k');
	await expect(page.locator(`#${visibleIds[startIndex + 1]}`)).toHaveClass(/\bis-current\b/);

	await statusBranch.focus();
	await page.keyboard.press('ArrowUp');
	await expect(page.locator(`#${visibleIds[startIndex]}`)).toHaveClass(/\bis-current\b/);

	await page.locator('ea-marvin .trigger').dispatchEvent('click');
	const marvinDialog = page.locator('ea-marvin dialog.takeover');
	await expect(marvinDialog).toHaveAttribute('open', '');

	await page.keyboard.press('j');
	await page.keyboard.press('ArrowDown');
	await expect(page.locator(`#${visibleIds[startIndex]}`)).toHaveClass(/\bis-current\b/);

	await page.keyboard.press('Escape');
	await expect(marvinDialog).not.toHaveAttribute('open');
});
