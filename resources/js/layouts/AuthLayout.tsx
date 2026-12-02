import { Head, Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

import Logo from '@/components/Logo';

interface Props {
    title: string;
    description?: ReactNode;
    footer?: ReactNode;
    children: ReactNode;
}

export default function AuthLayout({ title, description, footer, children }: Props) {
    return (
        <div className="flex min-h-screen flex-col items-center bg-zinc-50 px-4 py-12 text-zinc-900 sm:justify-center">
            <Head title={title} />
            <Link href="/" className="mb-8 rounded-md focus-visible:outline-2 focus-visible:outline-zinc-900">
                <Logo />
            </Link>
            <main className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8">
                <div className="mb-6 flex flex-col gap-1.5">
                    <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
                    {description && <p className="text-sm text-zinc-600">{description}</p>}
                </div>
                {children}
            </main>
            {footer && <p className="mt-6 text-sm text-zinc-600">{footer}</p>}
        </div>
    );
}
