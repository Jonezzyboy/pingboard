import { Form, Link, usePage } from '@inertiajs/react';

import { button, Notice, textLink } from '@/components/ui';
import AuthLayout from '@/layouts/AuthLayout';

export default function VerifyEmail({ email }: { email: string }) {
    const { status } = usePage<{ status: string | null }>().props;

    return (
        <AuthLayout
            title="Check your inbox"
            description={
                <>
                    We sent a verification link to{' '}
                    <strong className="font-medium text-zinc-900 dark:text-zinc-100">{email}</strong>. Open it to start
                    adding monitors.
                </>
            }
            footer={
                <>
                    Wrong address?{' '}
                    <Link href="/logout" method="delete" as="button" className={textLink}>
                        Log out
                    </Link>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                {status && <Notice>{status}</Notice>}
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Alerts only go to verified addresses. Can't find it? Check your spam folder or send a new link.
                </p>
                <Form action="/verify-email" method="post">
                    {({ processing }) => (
                        <button
                            type="submit"
                            disabled={processing}
                            aria-busy={processing}
                            className={`${button('secondary')} w-full`}
                        >
                            Resend verification email
                        </button>
                    )}
                </Form>
            </div>
        </AuthLayout>
    );
}
