import { Form, Link } from '@inertiajs/react';

import { button, Field, input } from '@/components/MonitorForm';
import AppLayout from '@/layouts/AppLayout';

export default function Login() {
    return (
        <AppLayout title="Log in">
            <Form action="/login" method="post" resetOnError={['password']} className="flex max-w-sm flex-col gap-4">
                {({ errors, processing }) => (
                    <>
                        <Field label="Email" error={errors.email}>
                            <input name="email" type="email" autoComplete="email" className={input} />
                        </Field>
                        <Field label="Password" error={errors.password}>
                            <input name="password" type="password" autoComplete="current-password" className={input} />
                        </Field>
                        <label className="flex items-center gap-2 text-sm text-zinc-700">
                            <input name="remember" type="checkbox" value="true" /> Remember me
                        </label>
                        <button type="submit" disabled={processing} className={button}>
                            Log in
                        </button>
                        <Link href="/register" className="text-sm text-zinc-600 underline">
                            Need an account? Register
                        </Link>
                    </>
                )}
            </Form>
        </AppLayout>
    );
}
