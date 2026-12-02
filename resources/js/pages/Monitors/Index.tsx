import { Link, usePoll } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import StatusBadge from '@/components/StatusBadge';
import { button } from '@/components/ui';
import AppLayout from '@/layouts/AppLayout';
import { timeAgo, uptime } from '@/lib/format';
import type { Monitor } from '@/types';

interface Props {
    monitors: Monitor[];
    statusPageUrl: string;
}

export default function Index({ monitors, statusPageUrl }: Props) {
    usePoll(10_000);

    const down = monitors.filter((monitor) => !monitor.paused && monitor.is_up === false).length;
    const addMonitor = (
        <Link href="/monitors/create" className={button()}>
            Add monitor
        </Link>
    );

    return (
        <AppLayout
            title="Monitors"
            actions={monitors.length > 0 && addMonitor}
            meta={
                monitors.length > 0 && (
                    <>
                        <span>{`${monitors.length} ${monitors.length === 1 ? 'monitor' : 'monitors'}`}</span>
                        {down > 0 ? (
                            <span className="font-medium text-red-700 dark:text-red-400">{`${down} down`}</span>
                        ) : (
                            <span>All up</span>
                        )}
                    </>
                )
            }
        >
            {monitors.length === 0 ? (
                <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-6 py-16 text-center">
                    <div className="flex flex-col gap-1">
                        <h2 className="font-medium">No monitors yet</h2>
                        <p className="max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
                            Add a URL and Pingboard checks it every minute, then emails you when it goes down and when
                            it recovers.
                        </p>
                    </div>
                    {addMonitor}
                </div>
            ) : (
                <ul className="divide-y divide-zinc-200 dark:divide-zinc-800 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
                    {monitors.map((monitor) => (
                        <li key={monitor.id}>
                            <Link
                                href={`/monitors/${monitor.id}`}
                                className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800 focus-visible:bg-zinc-50 dark:focus-visible:bg-zinc-950 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 sm:px-5"
                            >
                                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <span className="truncate font-medium">{monitor.name}</span>
                                    <span className="truncate text-sm text-zinc-500 dark:text-zinc-400">
                                        {monitor.url}
                                    </span>
                                </div>
                                <div className="hidden shrink-0 flex-col items-end gap-0.5 text-sm sm:flex">
                                    <span className="font-medium text-zinc-800 dark:text-zinc-200 tabular-nums">
                                        {uptime(monitor.checks_count ?? 0, monitor.ok_checks_count ?? 0)}
                                    </span>
                                    <span className="text-xs text-zinc-500 dark:text-zinc-400">uptime</span>
                                </div>
                                <div className="flex w-28 shrink-0 flex-col items-end gap-1">
                                    <StatusBadge isUp={monitor.is_up} paused={monitor.paused} />
                                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                                        {monitor.last_checked_at ? timeAgo(monitor.last_checked_at) : 'Not checked yet'}
                                    </span>
                                </div>
                                <span
                                    aria-hidden
                                    className="text-zinc-300 dark:text-zinc-600 transition-[color,translate] duration-150 ease-snappy group-hover:translate-x-0.5 group-hover:text-zinc-500 dark:group-hover:text-zinc-400"
                                >
                                    →
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            <StatusPageLink url={statusPageUrl} />
        </AppLayout>
    );
}

function StatusPageLink({ url }: { url: string }) {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 2000);
        return () => clearTimeout(timer);
    }, [copied]);

    async function copy() {
        await navigator.clipboard.writeText(url);
        setCopied(true);
    }

    return (
        <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex min-w-0 flex-col gap-0.5">
                <h2 className="text-sm font-medium">Public status page</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Share this link to show visitors whether your sites are up. It never shows URLs.
                </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
                <button type="button" onClick={copy} className={`${button('secondary')} min-w-24`}>
                    <span aria-live="polite">{copied ? 'Copied' : 'Copy link'}</span>
                </button>
                <a href={url} target="_blank" rel="noreferrer" className={button('secondary')}>
                    Open <span aria-hidden>↗</span>
                </a>
            </div>
        </section>
    );
}
