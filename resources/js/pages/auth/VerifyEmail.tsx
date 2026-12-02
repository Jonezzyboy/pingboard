import { Form, usePage } from '@inertiajs/react';

import { button } from '@/components/MonitorForm';
import AppLayout from '@/layouts/AppLayout';

export default function VerifyEmail({ email }: { email: string }) {
    const { status } = usePage<{ status: string | null }>().props;

    return (
        <AppLayout title="Verify your email">
            <p className="max-w-prose text-zinc-700">
                We've sent a verification link to <strong>{email}</strong>. Open it to start adding monitors; alerts are
                only sent to verified addresses.
            </p>
            {status && <p className="rounded-md bg-emerald-50 px-4 py-2 text-sm text-emerald-800">{status}</p>}
            <Form action="/verify-email" method="post">
                {({ processing }) => (
                    <button type="submit" disabled={processing} className={button}>
                        Resend verification email
                    </button>
                )}
            </Form>
        </AppLayout>
    );
}
