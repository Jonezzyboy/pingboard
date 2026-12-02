import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import type { User } from '@/types';

export default function AppLayout({ title, children }: { title: string; children: ReactNode }) {
    const { props, flash } = usePage<{ user: User | null }>();
    const toast = flash.toast;

    return (
        <div className="min-h-screen bg-zinc-50 text-zinc-900">
            <header className="border-b border-zinc-200 bg-white">
                <nav className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
                    <Link href="/monitors" className="font-semibold">
                        Pingboard
                    </Link>
                    {props.user && (
                        <div className="flex items-center gap-4 text-sm text-zinc-600">
                            <span>{props.user.name}</span>
                            <Link href="/logout" method="delete" as="button" className="hover:text-zinc-900">
                                Log out
                            </Link>
                        </div>
                    )}
                </nav>
            </header>
            <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
                {typeof toast === 'string' && (
                    <p className="rounded-md bg-emerald-50 px-4 py-2 text-sm text-emerald-800">{toast}</p>
                )}
                <h1 className="text-2xl font-semibold">{title}</h1>
                {children}
            </main>
        </div>
    );
}
