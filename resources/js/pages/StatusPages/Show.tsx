import { Head, usePoll } from '@inertiajs/react';

import Logo from '@/components/Logo';
import StatusBadge from '@/components/StatusBadge';
import ThemeToggle from '@/components/ThemeToggle';
import { uptime } from '@/lib/format';

interface PublicMonitor {
    name: string;
    is_up: boolean | null;
    paused: boolean;
    checks_count: number;
    ok_checks_count: number;
}

export default function Show({ owner, monitors }: { owner: string; monitors: PublicMonitor[] }) {
    usePoll(30_000);

    const active = monitors.filter((monitor) => !monitor.paused);
    const down = active.filter((monitor) => monitor.is_up === false).length;
    const summary =
        monitors.length === 0
            ? {
                  text: 'No services are being monitored yet',
                  tone: 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300',
                  dot: 'bg-zinc-400 dark:bg-zinc-500',
              }
            : down === 0
              ? {
                    text: 'All systems operational',
                    tone: 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300',
                    dot: 'bg-emerald-500',
                }
              : {
                    text:
                        down === active.length
                            ? 'All systems are down'
                            : `${down} of ${active.length} systems are down`,
                    tone: 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-300',
                    dot: 'bg-red-500',
                };

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
            <Head title={`${owner} status`} />
            <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12 sm:py-16">
                <h1 className="text-2xl font-semibold tracking-tight">{owner} status</h1>

                <div
                    role="status"
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 font-medium shadow-xs ${summary.tone}`}
                >
                    <span aria-hidden className={`size-2.5 rounded-full ${summary.dot}`} />
                    {summary.text}
                </div>

                {monitors.length > 0 && (
                    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
                        {monitors.map((monitor, index) => (
                            <li key={index} className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
                                <span className="min-w-0 truncate font-medium">{monitor.name}</span>
                                <div className="flex shrink-0 items-center gap-4 text-sm">
                                    <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
                                        {uptime(monitor.checks_count, monitor.ok_checks_count)} uptime
                                    </span>
                                    <StatusBadge isUp={monitor.is_up} paused={monitor.paused} />
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <footer className="flex items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>Updates automatically</span>
                    <div className="flex items-center gap-4">
                        <ThemeToggle />
                        <a href="/" className="opacity-70 transition-opacity hover:opacity-100">
                            <span className="sr-only">Powered by </span>
                            <Logo />
                        </a>
                    </div>
                </footer>
            </main>
        </div>
    );
}
