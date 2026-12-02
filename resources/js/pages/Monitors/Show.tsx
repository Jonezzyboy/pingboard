import { Link, router, usePoll } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import HistoryChart from '@/components/HistoryChart';
import StatusBadge from '@/components/StatusBadge';
import { button } from '@/components/ui';
import AppLayout from '@/layouts/AppLayout';
import { dateTime, duration, percent, timeAgo } from '@/lib/format';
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
    { value: '24h', label: '24 hours' },
    { value: '7d', label: '7 days' },
    { value: '30d', label: '30 days' },
];

export default function Show({ monitor, history, incidents, filters }: Props) {
    usePoll(10_000);
    const loading = useLoading();
    const formatBucket = (at: number) => formatAt(at, filters.range);
    const href = `/monitors/${monitor.id}`;

    return (
        <AppLayout
            title={monitor.name}
            back={{ href: '/monitors', label: 'Monitors' }}
            actions={
                <>
                    <Link
                        href={`${href}/pause`}
                        method={monitor.paused ? 'delete' : 'post'}
                        as="button"
                        className={button('secondary')}
                    >
                        {monitor.paused ? 'Resume' : 'Pause'}
                    </Link>
                    <Link href={`${href}/edit`} className={button('secondary')}>
                        Edit
                    </Link>
                    <Link
                        href={href}
                        method="delete"
                        as="button"
                        onBefore={() => confirm(`Delete ${monitor.name} and all of its history?`)}
                        className={button('danger')}
                    >
                        Delete
                    </Link>
                </>
            }
            meta={
                <>
                    <StatusBadge isUp={monitor.is_up} paused={monitor.paused} />
                    <a
                        href={monitor.url}
                        target="_blank"
                        rel="noreferrer"
                        className="max-w-full truncate rounded-sm text-zinc-700 dark:text-zinc-300 underline decoration-zinc-300 dark:decoration-zinc-600 underline-offset-4 transition-colors hover:decoration-zinc-700 dark:hover:decoration-zinc-300 focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100"
                    >
                        {monitor.url}
                    </a>
                    <span>Expects {monitor.expected_status}</span>
                    <span>
                        {monitor.paused
                            ? 'Checks and alerts are off'
                            : monitor.last_checked_at
                              ? `Checked ${timeAgo(monitor.last_checked_at)}`
                              : 'Not checked yet'}
                    </span>
                </>
            }
        >
            <section aria-labelledby="history" className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 id="history" className="font-medium">
                        History
                    </h2>
                    <nav
                        aria-label="Time range"
                        className="flex gap-1 rounded-lg bg-zinc-200/60 dark:bg-zinc-800 p-1 text-sm"
                    >
                        {ranges.map((range) => (
                            <Link
                                key={range.value}
                                href={href}
                                data={{ range: range.value }}
                                only={['history', 'incidents', 'filters']}
                                preserveScroll
                                preserveState
                                aria-current={filters.range === range.value ? 'true' : undefined}
                                className="rounded-md px-3 py-1 text-zinc-600 dark:text-zinc-400 transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 aria-[current=true]:bg-white dark:aria-[current=true]:bg-zinc-900 aria-[current=true]:font-medium aria-[current=true]:text-zinc-900 dark:aria-[current=true]:text-zinc-100 aria-[current=true]:shadow-xs"
                            >
                                {range.label}
                            </Link>
                        ))}
                    </nav>
                </div>

                <div
                    aria-busy={loading}
                    className={`grid gap-4 transition-opacity duration-200 md:grid-cols-2 ${loading ? 'opacity-50' : ''}`}
                >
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
                        formatValue={percent}
                        formatTime={formatBucket}
                    />
                </div>

                <details className="group text-sm">
                    <summary className="cursor-pointer self-start rounded-sm text-zinc-600 dark:text-zinc-400 transition-colors select-none hover:text-zinc-900 dark:hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100">
                        Show as table
                    </summary>
                    <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                        <table className="w-full tabular-nums">
                            <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-left text-xs text-zinc-500 dark:text-zinc-400">
                                <tr>
                                    <th className="px-4 py-2 font-medium">From</th>
                                    <th className="px-4 py-2 text-right font-medium">Average response time</th>
                                    <th className="px-4 py-2 text-right font-medium">Uptime</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                {history.map((point) => (
                                    <tr key={point.at}>
                                        <td className="px-4 py-1.5 whitespace-nowrap">{formatBucket(point.at)}</td>
                                        <td className="px-4 py-1.5 text-right">
                                            {point.avg_latency_ms === null
                                                ? '—'
                                                : `${Math.round(point.avg_latency_ms).toLocaleString()} ms`}
                                        </td>
                                        <td className="px-4 py-1.5 text-right">
                                            {point.uptime === null ? '—' : percent(point.uptime)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </details>
            </section>

            <section aria-labelledby="incidents" className="flex flex-col gap-3">
                <h2 id="incidents" className="font-medium">
                    Incidents
                </h2>
                {incidents.length === 0 ? (
                    <p className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
                        No incidents in the last {ranges.find((range) => range.value === filters.range)?.label}.
                    </p>
                ) : (
                    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm shadow-xs">
                        {incidents.map((incident) => (
                            <IncidentRow key={incident.id} incident={incident} />
                        ))}
                    </ul>
                )}
            </section>
        </AppLayout>
    );
}

function IncidentRow({ incident }: { incident: Incident }) {
    const ongoing = incident.resolved_at === null;

    return (
        <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-start gap-2.5">
                <span
                    aria-hidden
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${ongoing ? 'bg-red-500' : 'bg-zinc-300 dark:bg-zinc-600'}`}
                />
                <div className="flex min-w-0 flex-col gap-0.5">
                    <span
                        className={
                            ongoing ? 'font-medium text-red-700 dark:text-red-400' : 'text-zinc-800 dark:text-zinc-200'
                        }
                    >
                        {`${ongoing ? 'Down' : 'Was down'} for ${duration(incident.started_at, incident.resolved_at)}`}
                    </span>
                    {incident.cause && <span className="text-zinc-500 dark:text-zinc-400">{incident.cause}</span>}
                </div>
            </div>
            <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
                {dateTime(incident.started_at)}
                {incident.resolved_at && ` – ${dateTime(incident.resolved_at)}`}
            </span>
        </li>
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
