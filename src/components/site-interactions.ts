const header = document.querySelector<HTMLElement>('.site-header');
let scheduled = false;
const updateHeader = () => {
	scheduled = false;
	header?.classList.toggle('is-scrolled', window.scrollY > 24);
};
window.addEventListener(
	'scroll',
	() => {
		if (!scheduled) {
			scheduled = true;
			requestAnimationFrame(updateHeader);
		}
	},
	{ passive: true },
);
window.addEventListener('pageshow', updateHeader);
updateHeader();

requestAnimationFrame(() => {
	requestAnimationFrame(() => {
		document.documentElement.classList.add('smooth-scroll');
	});
});

const openHashDisclosure = () => {
	const id = location.hash.slice(1);
	if (!id) return;
	const target = document.getElementById(id);
	if (target instanceof HTMLDetailsElement && !target.open) {
		target.open = true;
	}
};
window.addEventListener('hashchange', openHashDisclosure);
openHashDisclosure();

for (const link of document.querySelectorAll<HTMLAnchorElement>('.wordmark')) {
	link.addEventListener('click', event => {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		if (location.pathname !== '/') return;
		event.preventDefault();
		const motion = matchMedia('(prefers-reduced-motion: reduce)');
		window.scrollTo({ top: 0, behavior: motion.matches ? 'instant' : 'smooth' });
		if (location.hash) history.replaceState(history.state, '', '/');
		if (!motion.matches) {
			link.querySelector('.brand-mark')?.animate(
				[
					{ transform: 'scale(1)' },
					{ transform: 'scale(0.92)', offset: 0.25 },
					{ transform: 'scale(1.06)', offset: 0.65 },
					{ transform: 'scale(1)' },
				],
				{ duration: 420, easing: 'ease-out' },
			);
		}
	});
}
