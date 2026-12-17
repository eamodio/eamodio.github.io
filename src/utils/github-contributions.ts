export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
	date: string;
	level: ContributionLevel;
}

export interface ContributionMonth {
	label: string;
	weekIndex: number;
}

export type ContributionWeek = (ContributionDay | null)[];

export interface GitHubContributions {
	totalLabel: string;
	weeks: ContributionWeek[];
	months: ContributionMonth[];
}

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function toLevel(value: string): ContributionLevel | null {
	switch (value) {
		case '0':
			return 0;
		case '1':
			return 1;
		case '2':
			return 2;
		case '3':
			return 3;
		case '4':
			return 4;
		default:
			return null;
	}
}

export async function fetchGitHubContributions(username: string): Promise<GitHubContributions | null> {
	let html: string;
	try {
		const response = await fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
			signal: AbortSignal.timeout(4000),
			headers: { 'User-Agent': 'amod.io-build' },
		});
		if (!response.ok) return null;
		html = await response.text();
	} catch {
		return null;
	}

	const totalMatch = /([\d,]+\s+contributions?\s+in\s+the\s+last\s+year)/i.exec(html);
	const totalText = totalMatch?.[1];
	const totalLabel = totalText ? totalText.replace(/\s+/g, ' ').trim() : 'Contributions in the last year';

	const dayMap = new Map<string, ContributionLevel>();
	for (const match of html.matchAll(/<td\b[^>]*>/gi)) {
		const tag = match[0];
		const date = /\bdata-date=["'](\d{4}-\d{2}-\d{2})["']/i.exec(tag)?.[1];
		const rawLevel = /\bdata-level=["']([0-4])["']/i.exec(tag)?.[1];
		if (!date || !rawLevel) continue;
		const level = toLevel(rawLevel);
		if (level === null) continue;
		dayMap.set(date, level);
	}

	if (dayMap.size < 28) return null;

	const days: ContributionDay[] = Array.from(dayMap, ([date, level]) => ({ date, level })).sort((a, b) =>
		a.date.localeCompare(b.date),
	);

	const weeks: ContributionWeek[] = [];
	let currentWeek: ContributionWeek = [null, null, null, null, null, null, null];
	let hasEntries = false;

	for (const day of days) {
		const dayOfWeek = new Date(`${day.date}T00:00:00Z`).getUTCDay();
		if (dayOfWeek === 0 && hasEntries) {
			weeks.push(currentWeek);
			currentWeek = [null, null, null, null, null, null, null];
			hasEntries = false;
		}
		currentWeek[dayOfWeek] = day;
		hasEntries = true;
	}

	if (hasEntries) {
		weeks.push(currentWeek);
	}

	const months: ContributionMonth[] = [];
	let lastMonth = -1;
	let lastLabelWeek = -3;
	const maxLabelWeek = weeks.length - 3;

	const firstMonthOfWeek = (week: ContributionWeek | undefined): number | null => {
		const firstDay = week?.find((cell): cell is ContributionDay => cell !== null);
		return firstDay ? Number(firstDay.date.slice(5, 7)) - 1 : null;
	};

	for (let weekIndex = 0; weekIndex < weeks.length; weekIndex++) {
		const monthIndex = firstMonthOfWeek(weeks[weekIndex]);
		if (monthIndex === null) continue;
		const label = monthNames[monthIndex];
		if (!label) continue;
		if (monthIndex !== lastMonth) {
			lastMonth = monthIndex;
			if (weekIndex === 0) {
				const nextMonth = firstMonthOfWeek(weeks[1]);
				if (nextMonth !== null && nextMonth !== monthIndex) continue;
			}
			if (weekIndex <= maxLabelWeek && weekIndex - lastLabelWeek >= 3) {
				months.push({ label, weekIndex });
				lastLabelWeek = weekIndex;
			}
		}
	}

	return { totalLabel, weeks, months };
}
