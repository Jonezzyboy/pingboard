import { Link, router, usePoll } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import HistoryChart from '@/components/HistoryChart';
import StatusBadge from '@/components/StatusBadge';
import AppLayout from '@/layouts/AppLayout';
import type { Incident, Monitor } from '@/types';

type Range = '24h' | '7d' | '30d';

interface HistoryPoint {
    at: number;
    avg_latency_ms: number | null;
    uptime: number | null;
}

interface Props {
    monitor: Monitor;
    history: HistoryPoint[];
    incidents: Incident[];
    filters: { range: Range };
}

const ranges: { value: Range; label: string }[] = [
    { value: '24h', label: 'Last 24 hours' },
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
];

export default function Show({ monitor, history, incidents, filters }: Props) {
    usePoll(10_000);
    const loading = useLoading();
    const formatBucket = (at: number) => formatAt(at, filters.range);

    return (
        <AppLayout title={monitor.name}>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-sm text-zinc-600">
                    <StatusBadge isUp={monitor.is_up} />
                    <span>{monitor.url}</span>
                    <span>expects {monitor.expected_status}</span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                    <Link href={`/monitors/${monitor.id}/edit`} className="underline">
                        Edit
                    </Link>
                    <Link
                        href={`/monitors/${monitor.id}`}
                        method="delete"
                        as="button"
                        onBefore={() => confirm(`Delete ${monitor.name}?`)}
                        className="text-red-600 underline"
                    >
                        Delete
                    </Link>
                </div>
            </div>

            <nav aria-label="Time range" className="flex gap-1 self-start rounded-md bg-zinc-100 p-1 text-sm">
                {ranges.map((range) => (
                    <Link
                        key={range.value}
                        href={`/monitors/${monitor.id}`}
                        data={{ range: range.value }}
                        only={['history', 'incidents', 'filters']}
                        preserveScroll
                        preserveState
                        aria-current={filters.range === range.value ? 'true' : undefined}
                        className={`rounded px-3 py-1 ${filters.range === range.value ? 'bg-white font-medium text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'}`}
                    >
                        {range.label}
                    </Link>
                ))}
            </nav>

            <div className={`grid gap-4 transition-opacity md:grid-cols-2 ${loading ? 'opacity-50' : ''}`}>
                <HistoryChart
                    title="Average response time"
                    kind="line"
                    points={history.map((point) => ({ at: point.at, value: point.avg_latency_ms }))}
                    formatValue={(value) => `${Math.round(value).toLocaleString()} ms`}
                    formatTime={formatBucket}
                />
                <HistoryChart
                    title="Uptime"
                    kind="columns"
                    max={100}
                    points={history.map((point) => ({ at: point.at, value: point.uptime }))}
                    formatValue={formatPercent}
                    formatTime={formatBucket}
                />
            </div>

            <details className="text-sm">
                <summary className="cursor-pointer text-zinc-600">Show as table</summary>
                <table className="mt-2 w-full rounded-lg border border-zinc-200 bg-white tabular-nums">
                    <thead className="text-left text-zinc-500">
                        <tr>
                            <th className="px-4 py-2 font-medium">From</th>
                            <th className="px-4 py-2 text-right font-medium">Average response time</th>
                            <th className="px-4 py-2 text-right font-medium">Uptime</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                        {history.map((point) => (
                            <tr key={point.at}>
                                <td className="px-4 py-1.5">{formatBucket(point.at)}</td>
                                <td className="px-4 py-1.5 text-right">
                                    {point.avg_latency_ms === null
                                        ? '—'
                                        : `${Math.round(point.avg_latency_ms).toLocaleString()} ms`}
                                </td>
                                <td className="px-4 py-1.5 text-right">
                                    {point.uptime === null ? '—' : formatPercent(point.uptime)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </details>

            <section className="flex flex-col gap-2">
                <h2 className="font-medium">Incidents in this range</h2>
                {incidents.length === 0 ? (
                    <p className="text-sm text-zinc-600">No incidents.</p>
                ) : (
                    <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white text-sm">
                        {incidents.map((incident) => (
                            <li key={incident.id} className="flex justify-between px-4 py-2">
                                <span>Down from {formatTime(incident.started_at)}</span>
                                <span className={incident.resolved_at ? 'text-zinc-600' : 'font-medium text-red-600'}>
                                    {incident.resolved_at ? `resolved ${formatTime(incident.resolved_at)}` : 'ongoing'}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </AppLayout>
    );
}

function useLoading(): boolean {
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const stopStart = router.on('start', (event) => {
            if (!event.detail.visit.prefetch && event.detail.visit.only.includes('history')) setLoading(true);
        });
        const stopFinish = router.on('finish', () => setLoading(false));
        return () => {
            stopStart();
            stopFinish();
        };
    }, []);

    return loading;
}

function formatAt(at: number, range: Range): string {
    const date = new Date(at * 1000);
    return range === '24h'
        ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleString([], {
              month: 'short',
              day: 'numeric',
              ...(range === '7d' && { hour: '2-digit', minute: '2-digit' }),
          });
}

function formatPercent(value: number): string {
    return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}

function formatTime(timestamp: string): string {
    return new Date(timestamp).toLocaleString();
}
