import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';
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
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
            <Head title={title} />
            <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                <nav className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
                    <div className="flex items-center gap-4 sm:gap-6">
                        <Link
                            href="/monitors"
                            className="flex rounded-md focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100"
                        >
                            <Logo />
                        </Link>
                        <Link
                            href="/monitors"
                            aria-current={url.startsWith('/monitors') ? 'page' : undefined}
                            className="hidden rounded-sm text-sm text-zinc-600 sm:inline dark:text-zinc-400 transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 aria-[current=page]:font-medium aria-[current=page]:text-zinc-900 dark:aria-[current=page]:text-zinc-100"
                        >
                            Monitors
                        </Link>
                        {props.user && (
                            <Link
                                href="/settings/notifications"
                                aria-current={url.startsWith('/settings') ? 'page' : undefined}
                                className="flex items-center gap-1.5 rounded-sm text-sm text-zinc-600 transition-colors hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-zinc-900 aria-[current=page]:font-medium aria-[current=page]:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 dark:focus-visible:outline-zinc-100 dark:aria-[current=page]:text-zinc-100"
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    aria-hidden
                                    className="size-4 sm:hidden"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.75"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M10.3 4.3a1.7 1.7 0 0 1 3.4 0 1.7 1.7 0 0 0 2.6 1.1 1.7 1.7 0 0 1 2.3 2.3 1.7 1.7 0 0 0 1.1 2.6 1.7 1.7 0 0 1 0 3.4 1.7 1.7 0 0 0-1.1 2.6 1.7 1.7 0 0 1-2.3 2.3 1.7 1.7 0 0 0-2.6 1.1 1.7 1.7 0 0 1-3.4 0 1.7 1.7 0 0 0-2.6-1.1 1.7 1.7 0 0 1-2.3-2.3 1.7 1.7 0 0 0-1.1-2.6 1.7 1.7 0 0 1 0-3.4 1.7 1.7 0 0 0 1.1-2.6 1.7 1.7 0 0 1 2.3-2.3 1.7 1.7 0 0 0 2.6-1.1Z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                                <span className="sr-only sm:not-sr-only">Settings</span>
                            </Link>
                        )}
                    </div>
                    <div className="flex items-center gap-3 text-sm sm:gap-4">
                        <ThemeToggle />
                        {props.user && (
                            <>
                                <span className="hidden text-zinc-500 dark:text-zinc-400 sm:inline">
                                    {props.user.email}
                                </span>
                                <Link
                                    href="/logout"
                                    method="delete"
                                    as="button"
                                    className="rounded-sm whitespace-nowrap text-zinc-600 dark:text-zinc-400 transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100"
                                >
                                    Log out
                                </Link>
                            </>
                        )}
                    </div>
                </nav>
            </header>

            <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
                {typeof flash.toast === 'string' && <Notice>{flash.toast}</Notice>}

                <div className="flex flex-col gap-2">
                    {back && (
                        <Link
                            href={back.href}
                            className="self-start rounded-sm text-sm text-zinc-500 dark:text-zinc-400 transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100"
                        >
                            <span aria-hidden>←</span> {back.label}
                        </Link>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                        <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">{title}</h1>
                        {actions && <div className="flex items-center gap-2">{actions}</div>}
                    </div>
                    {meta && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                            {meta}
                        </div>
                    )}
                </div>

                {children}
            </main>
        </div>
    );
}
