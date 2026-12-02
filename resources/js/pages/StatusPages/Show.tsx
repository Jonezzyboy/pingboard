import { Head, usePoll } from '@inertiajs/react';

import Logo from '@/components/Logo';
import StatusBadge from '@/components/StatusBadge';
import { uptime } from '@/lib/format';

interface PublicMonitor {
    name: string;
    is_up: boolean | null;
    checks_count: number;
    ok_checks_count: number;
}

export default function Show({ owner, monitors }: { owner: string; monitors: PublicMonitor[] }) {
    usePoll(30_000);

    const down = monitors.filter((monitor) => monitor.is_up === false).length;
    const summary =
        monitors.length === 0
            ? {
                  text: 'No services are being monitored yet',
                  tone: 'border-zinc-200 bg-white text-zinc-700',
                  dot: 'bg-zinc-400',
              }
            : down === 0
              ? {
                    text: 'All systems operational',
                    tone: 'border-emerald-200 bg-emerald-50 text-emerald-800',
                    dot: 'bg-emerald-500',
                }
              : {
                    text:
                        down === monitors.length
                            ? 'All systems are down'
                            : `${down} of ${monitors.length} systems are down`,
                    tone: 'border-red-200 bg-red-50 text-red-800',
                    dot: 'bg-red-500',
                };

    return (
        <div className="min-h-screen bg-zinc-50 text-zinc-900">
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
                    <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
                        {monitors.map((monitor, index) => (
                            <li key={index} className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
                                <span className="min-w-0 truncate font-medium">{monitor.name}</span>
                                <div className="flex shrink-0 items-center gap-4 text-sm">
                                    <span className="text-zinc-500 tabular-nums">
                                        {uptime(monitor.checks_count, monitor.ok_checks_count)} uptime
                                    </span>
                                    <StatusBadge isUp={monitor.is_up} />
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <footer className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Updates automatically</span>
                    <a href="/" className="opacity-70 transition-opacity hover:opacity-100">
                        <span className="sr-only">Powered by </span>
                        <Logo />
                    </a>
                </footer>
            </main>
        </div>
    );
}
