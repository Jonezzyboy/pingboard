import { Head, Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';

interface Props {
    title: string;
    description?: ReactNode;
    footer?: ReactNode;
    children: ReactNode;
}

export default function AuthLayout({ title, description, footer, children }: Props) {
    return (
        <div className="relative flex min-h-screen flex-col items-center bg-zinc-50 dark:bg-zinc-950 px-4 py-12 text-zinc-900 dark:text-zinc-100 sm:justify-center">
            <Head title={title} />
            <div className="absolute top-4 right-4">
                <ThemeToggle />
            </div>
            <Link
                href="/"
                className="mb-8 rounded-md focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100"
            >
                <Logo />
            </Link>
            <main className="w-full max-w-sm rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xs sm:p-8">
                <div className="mb-6 flex flex-col gap-1.5">
                    <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
                    {description && <p className="text-sm text-zinc-600 dark:text-zinc-400">{description}</p>}
                </div>
                {children}
            </main>
            {footer && <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">{footer}</p>}
        </div>
    );
}
