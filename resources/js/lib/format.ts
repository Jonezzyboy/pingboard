export function uptime(checks: number, ok: number): string {
    return checks === 0 ? '—' : `${((ok / checks) * 100).toFixed(2)}%`;
}

export function percent(value: number): string {
    return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}

export function dateTime(timestamp: string): string {
    return new Date(timestamp).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

export function timeAgo(timestamp: string): string {
    const seconds = Math.round((Date.parse(timestamp) - Date.now()) / 1000);
    if (Math.abs(seconds) < 10) return 'just now';
    if (Math.abs(seconds) < 60) return relative.format(seconds, 'second');
    if (Math.abs(seconds) < 3600) return relative.format(Math.round(seconds / 60), 'minute');
    if (Math.abs(seconds) < 86_400) return relative.format(Math.round(seconds / 3600), 'hour');
    return relative.format(Math.round(seconds / 86_400), 'day');
}

export function duration(from: string, to: string | null): string {
    const minutes = Math.max(0, Math.round(((to ? Date.parse(to) : Date.now()) - Date.parse(from)) / 60_000));
    if (minutes < 1) return 'under a minute';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} h ${minutes % 60} min`;
    return `${Math.floor(hours / 24)} d ${hours % 24} h`;
}
