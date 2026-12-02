import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import Logo from '@/components/Logo';
import { Notice } from '@/components/ui';
import type { User } from '@/types';

interface Props {
    title: string;
    back?: { href: string; label: string };
    meta?: ReactNode;
    actions?: ReactNode;
    children: ReactNode;
}

export default function AppLayout({ title, back, meta, actions, children }: Props) {
    const { props, flash, url } = usePage<{ user: User | null }>();

    return (
        <div className="min-h-screen bg-zinc-50 text-zinc-900">
            <Head title={title} />
            <header className="border-b border-zinc-200 bg-white">
                <nav className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
                    <div className="flex items-center gap-6">
                        <Link
                            href="/monitors"
                            className="flex rounded-md focus-visible:outline-2 focus-visible:outline-zinc-900"
                        >
                            <Logo />
                        </Link>
                        <Link
                            href="/monitors"
                            aria-current={url.startsWith('/monitors') ? 'page' : undefined}
                            className="rounded-sm text-sm text-zinc-600 transition-colors hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-zinc-900 aria-[current=page]:font-medium aria-[current=page]:text-zinc-900"
                        >
                            Monitors
                        </Link>
                    </div>
                    {props.user && (
                        <div className="flex items-center gap-4 text-sm">
                            <span className="hidden text-zinc-500 sm:inline">{props.user.email}</span>
                            <Link
                                href="/logout"
                                method="delete"
                                as="button"
                                className="rounded-sm text-zinc-600 transition-colors hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-zinc-900"
                            >
                                Log out
                            </Link>
                        </div>
                    )}
                </nav>
            </header>

            <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
                {typeof flash.toast === 'string' && <Notice>{flash.toast}</Notice>}

                <div className="flex flex-col gap-2">
                    {back && (
                        <Link
                            href={back.href}
                            className="self-start rounded-sm text-sm text-zinc-500 transition-colors hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-zinc-900"
                        >
                            <span aria-hidden>←</span> {back.label}
                        </Link>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                        <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">{title}</h1>
                        {actions && <div className="flex items-center gap-2">{actions}</div>}
                    </div>
                    {meta && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-zinc-500">
                            {meta}
                        </div>
                    )}
                </div>

                {children}
            </main>
        </div>
    );
}
