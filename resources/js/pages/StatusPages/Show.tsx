import StatusBadge from '@/components/StatusBadge';
import { uptime } from '@/types';

interface PublicMonitor {
    name: string;
    is_up: boolean | null;
    checks_count: number;
    ok_checks_count: number;
}

export default function Show({ owner, monitors }: { owner: string; monitors: PublicMonitor[] }) {
    const allUp = monitors.every((monitor) => monitor.is_up !== false);

    return (
        <div className="min-h-screen bg-zinc-50 text-zinc-900">
            <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12">
                <h1 className="text-2xl font-semibold">{owner} status</h1>
                <p
                    className={`rounded-lg px-4 py-3 font-medium ${allUp ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}
                >
                    {allUp ? 'All systems operational' : 'Some systems are down'}
                </p>
                <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
                    {monitors.map((monitor) => (
                        <li key={monitor.name} className="flex items-center justify-between px-4 py-3">
                            <span>{monitor.name}</span>
                            <div className="flex items-center gap-4 text-sm text-zinc-600">
                                <span>{uptime(monitor.checks_count, monitor.ok_checks_count)} uptime</span>
                                <StatusBadge isUp={monitor.is_up} />
                            </div>
                        </li>
                    ))}
                </ul>
            </main>
        </div>
    );
}
