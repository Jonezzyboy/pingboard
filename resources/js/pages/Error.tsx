import { Head, Link } from '@inertiajs/react';

import { button } from '@/components/ui';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-6 text-zinc-900 dark:text-zinc-100">
            <Head title={error.message} />
            <main className="flex flex-col items-center gap-6 text-center">
                <div className="flex items-center gap-4">
                    <span className="border-r border-zinc-300 dark:border-zinc-700 pr-4 text-lg font-semibold tabular-nums">
                        {error.status}
                    </span>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">{error.message}</p>
                </div>
                <Link href="/" className={button('secondary')}>
                    Back to Pingboard
                </Link>
            </main>
        </div>
    );
}
