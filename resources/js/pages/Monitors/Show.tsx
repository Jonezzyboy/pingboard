import { Link, usePoll } from '@inertiajs/react';

import StatusBadge from '@/components/StatusBadge';
import AppLayout from '@/layouts/AppLayout';
import type { Check, Incident, Monitor } from '@/types';

interface Props {
    monitor: Monitor;
    checks: Check[];
    incidents: Incident[];
}

export default function Show({ monitor, checks, incidents }: Props) {
    usePoll(10_000);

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

            <section className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-4">
                <h2 className="text-sm font-medium text-zinc-600">Latency, last {checks.length} checks</h2>
                <LatencyChart checks={[...checks].reverse()} />
            </section>

            <section className="flex flex-col gap-2">
                <h2 className="font-medium">Incidents</h2>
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

function LatencyChart({ checks }: { checks: Check[] }) {
    if (checks.length === 0) {
        return <p className="text-sm text-zinc-600">Waiting for the first check…</p>;
    }

    const max = Math.max(...checks.map((check) => check.latency_ms), 1);
    const width = 600;
    const height = 80;
    const step = width / Math.max(checks.length - 1, 1);
    const points = checks
        .map((check, index) => `${index * step},${height - (check.latency_ms / max) * height}`)
        .join(' ');

    return (
        <div className="flex flex-col gap-1">
            <svg viewBox={`0 0 ${width} ${height}`} className="h-20 w-full" preserveAspectRatio="none">
                <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" className="text-zinc-800" />
                {checks.map(
                    (check, index) =>
                        !check.ok && <circle key={check.id} cx={index * step} cy={height - 3} r="3" fill="#dc2626" />,
                )}
            </svg>
            <p className="text-xs text-zinc-500">
                Latest {checks.at(-1)!.latency_ms} ms, peak {max} ms. Red dots mark failed checks.
            </p>
        </div>
    );
}

function formatTime(timestamp: string): string {
    return new Date(timestamp).toLocaleString();
}
