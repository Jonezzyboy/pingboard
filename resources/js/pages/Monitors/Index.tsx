import { Link, usePoll } from '@inertiajs/react';

import StatusBadge from '@/components/StatusBadge';
import AppLayout from '@/layouts/AppLayout';
import { type Monitor, uptime } from '@/types';

interface Props {
    monitors: Monitor[];
    statusPageUrl: string;
}

export default function Index({ monitors, statusPageUrl }: Props) {
    usePoll(10_000);

    return (
        <AppLayout title="Monitors">
            <div className="flex items-center justify-between">
                <a href={statusPageUrl} className="text-sm text-zinc-600 underline">
                    Public status page
                </a>
                <Link
                    href="/monitors/create"
                    className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
                >
                    Add monitor
                </Link>
            </div>

            {monitors.length === 0 ? (
                <p className="text-zinc-600">No monitors yet. Add one to start checking.</p>
            ) : (
                <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
                    {monitors.map((monitor) => (
                        <li key={monitor.id}>
                            <Link
                                href={`/monitors/${monitor.id}`}
                                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-zinc-50"
                            >
                                <div className="flex min-w-0 flex-col">
                                    <span className="font-medium">{monitor.name}</span>
                                    <span className="truncate text-sm text-zinc-500">{monitor.url}</span>
                                </div>
                                <div className="flex shrink-0 items-center gap-4 text-sm text-zinc-600">
                                    <span>{uptime(monitor.checks_count ?? 0, monitor.ok_checks_count ?? 0)}</span>
                                    <StatusBadge isUp={monitor.is_up} />
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </AppLayout>
    );
}
