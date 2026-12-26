const DAY_MS = 24 * 60 * 60 * 1000

// Days travel as "2026-12-25" text. A Date carries an hour and a time zone, and
// both have already moved a sale to the wrong day here once.
export function dayIn(timeZone: string, at: Date = new Date()): string {
	return new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" }).format(at)
}

export function addDays(day: string, amount: number): string {
	return new Date(Date.parse(`${day}T00:00:00Z`) + amount * DAY_MS)
		.toISOString()
		.slice(0, 10)
}

export function daysBetween(first: string, last: string): string[] {
	const days: string[] = []
	for (let day = first; day <= last; day = addDays(day, 1)) days.push(day)
	return days
}

export function shortDay(day: string): string {
	return `${day.slice(8, 10)}/${day.slice(5, 7)}`
}
