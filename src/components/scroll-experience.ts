const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const body = document.body;

const revealTargets = [
	'.career-heading',
	'#about .about-narrative',
	'.personal-trail',
	'.projects-head',
	'.projects-grid .project-card',
	'.field-note figcaption',
	'.writing-section > div',
	'.writing-list article',
	'.contact-section > *',
].join(',');

const drawTargets = '.personal-trail';
const DRAW_THRESHOLD = 0.5;

let reducedMotion = reduceMotionQuery.matches;
let frame = 0;
let currentSection = '';
const activeSurfaces = new Set<Element>();

let heroStage: HTMLElement | null = null;
let heroPortrait: HTMLElement | null = null;
let fieldNote: HTMLElement | null = null;
let fieldImage: HTMLElement | null = null;
let desktopNavLinks: HTMLAnchorElement[] = [];
let sectionTargets: HTMLElement[] = [];

function setVisible(element: Element): void {
	element.classList.add('is-scroll-visible');
}

function visibleFraction(bounds: DOMRect): number {
	if (bounds.height <= 0) return 0;
	return Math.max(0, Math.min(bounds.bottom, window.innerHeight) - Math.max(bounds.top, 0)) / bounds.height;
}

function updateScrollEffects(): void {
	frame = 0;

	if (sectionTargets.length > 0) {
		let active = '';
		for (const target of sectionTargets) {
			if (target.getBoundingClientRect().top <= 180) active = target.id;
		}
		if (active !== currentSection) {
			currentSection = active;
			for (const link of desktopNavLinks) {
				if (link.dataset.section === active) link.setAttribute('aria-current', 'location');
				else link.removeAttribute('aria-current');
			}
		}
	}

	if (heroStage) {
		const fade = reducedMotion
			? 0
			: Math.min(1, Math.max(0, -heroStage.getBoundingClientRect().top / heroStage.offsetHeight)) * 0.85;
		heroStage.style.setProperty('--mountain-fade', String(fade));
	}

	if (reducedMotion) return;

	const viewportHeight = window.innerHeight;
	if (heroStage && heroPortrait && activeSurfaces.has(heroStage)) {
		const drift = Math.max(-12, Math.min(12, (window.scrollY / Math.max(1, viewportHeight)) * 18));
		heroPortrait.style.setProperty('--portrait-drift', `${drift.toFixed(2)}px`);
	}

	if (fieldNote && fieldImage && activeSurfaces.has(fieldNote)) {
		const bounds = fieldNote.getBoundingClientRect();
		const progress = (viewportHeight - bounds.top) / (viewportHeight + bounds.height);
		fieldImage.style.setProperty('--field-drift', `${((0.5 - progress) * 70).toFixed(2)}px`);
	}
}

function scheduleScrollEffects(): void {
	if (frame) return;
	frame = window.requestAnimationFrame(updateScrollEffects);
}

function setMotionState(): void {
	reducedMotion = reduceMotionQuery.matches;
	if (reducedMotion) {
		heroPortrait?.style.removeProperty('--portrait-drift');
		fieldImage?.style.removeProperty('--field-drift');
	}
	scheduleScrollEffects();
}

function setup(): void {
	body.classList.add('scroll-choreography-ready');

	heroStage = document.querySelector<HTMLElement>('.hero-stage');
	heroPortrait = document.querySelector<HTMLElement>('.hero-portrait');
	fieldNote = document.querySelector<HTMLElement>('.field-note');
	fieldImage = fieldNote?.querySelector<HTMLElement>(':scope > img') ?? null;
	desktopNavLinks = [...document.querySelectorAll<HTMLAnchorElement>('.desktop-nav a[data-section]')];
	sectionTargets = [...document.querySelectorAll<HTMLElement>('#about, #work, #projects, #writing, #contact')];

	const targets = [...document.querySelectorAll(revealTargets)];
	for (const [index, target] of targets.entries()) {
		target.classList.add('scroll-reveal');
		if (target.matches('.writing-list article')) {
			if (target instanceof HTMLElement) target.style.setProperty('--reveal-order', String(index % 3));
		}
		const bounds = target.getBoundingClientRect();
		const inView = target.matches(drawTargets)
			? visibleFraction(bounds) >= DRAW_THRESHOLD
			: bounds.top < window.innerHeight * 0.94 && bounds.bottom > 0;
		if (inView) setVisible(target);
	}

	let hashTarget: HTMLElement | null = null;
	if (window.location.hash) {
		try {
			hashTarget = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
		} catch {
			hashTarget = null;
		}
	}
	if (hashTarget) {
		let current: Element | null = hashTarget;
		while (current) {
			if (current.classList.contains('scroll-reveal')) setVisible(current);
			current = current.parentElement;
		}
	}

	const reveal: IntersectionObserverCallback = (entries, observer) => {
		for (const entry of entries) {
			if (entry.isIntersecting) {
				setVisible(entry.target);
				observer.unobserve(entry.target);
			}
		}
	};
	const revealObserver = new IntersectionObserver(reveal, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
	const drawObserver = new IntersectionObserver(reveal, { threshold: DRAW_THRESHOLD });
	for (const target of targets) {
		if (target.classList.contains('is-scroll-visible')) continue;
		(target.matches(drawTargets) ? drawObserver : revealObserver).observe(target);
	}

	const visualSurfaces = [heroStage, fieldNote].filter((element): element is HTMLElement => element !== null);
	const surfaceObserver = new IntersectionObserver(
		entries => {
			for (const entry of entries) {
				if (entry.isIntersecting) activeSurfaces.add(entry.target);
				else activeSurfaces.delete(entry.target);
			}
			scheduleScrollEffects();
		},
		{ rootMargin: '18% 0px 18% 0px' },
	);
	for (const surface of visualSurfaces) surfaceObserver.observe(surface);

	document.addEventListener('focusin', event => {
		let target = event.target instanceof Element ? event.target : null;
		while (target) {
			if (target.classList.contains('scroll-reveal')) setVisible(target);
			target = target.parentElement;
		}
	});

	window.addEventListener('scroll', scheduleScrollEffects, { passive: true });
	window.addEventListener('resize', scheduleScrollEffects, { passive: true });
	window.addEventListener('pageshow', scheduleScrollEffects);
	reduceMotionQuery.addEventListener('change', setMotionState);
	setMotionState();
	updateScrollEffects();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
else setup();
