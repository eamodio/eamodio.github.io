import { type Disposable, createDisposable } from './disposable.js';

const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'always' });

export function elapsedSince(date: string, now = new Date()): string {
	if (!date) return '';
	const [year, month, day] = date.split('-').map(Number);
	if (year == null || !Number.isFinite(year)) return '';
	if (month != null && !Number.isFinite(month)) return '';
	if (day != null && !Number.isFinite(day)) return '';

	let months = (now.getUTCFullYear() - year) * 12 + (now.getUTCMonth() - ((month ?? 1) - 1));
	if (day != null && now.getUTCDate() < day) months--;
	if (months < 1) return 'just now';
	if (months < 12) return relativeTime.format(-months, 'month');
	return relativeTime.format(-Math.floor(months / 12), 'year');
}

export function onMediaQuery(query: string, callback: (matches: boolean) => void): Disposable {
	const mediaQuery = window.matchMedia(query);
	const handler = (e: MediaQueryListEvent) => callback(e.matches);

	callback(mediaQuery.matches);
	mediaQuery.addEventListener('change', handler);

	return createDisposable(() => mediaQuery.removeEventListener('change', handler));
}

export function onDismiss(
	host: HTMLElement,
	onClose: (reason: 'escape' | 'outside') => void,
	options?: { focusOut?: boolean },
): () => void {
	const onOutside = (event: Event) => {
		if (!event.composedPath().includes(host)) {
			onClose('outside');
		}
	};
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key !== 'Escape') return;
		event.preventDefault();
		onClose('escape');
	};

	document.addEventListener('pointerdown', onOutside);
	document.addEventListener('keydown', onKeyDown);
	if (options?.focusOut) {
		document.addEventListener('focusin', onOutside);
	}

	return () => {
		document.removeEventListener('pointerdown', onOutside);
		document.removeEventListener('keydown', onKeyDown);
		if (options?.focusOut) {
			document.removeEventListener('focusin', onOutside);
		}
	};
}
