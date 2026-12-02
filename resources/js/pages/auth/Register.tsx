import { Form, Link } from '@inertiajs/react';

import { button, Field, input } from '@/components/MonitorForm';
import AppLayout from '@/layouts/AppLayout';

export default function Register() {
    return (
        <AppLayout title="Register">
            <Form
                action="/register"
                method="post"
                resetOnError={['password', 'password_confirmation']}
                className="flex max-w-sm flex-col gap-4"
            >
                {({ errors, processing }) => (
                    <>
                        <Field label="Name" error={errors.name}>
                            <input name="name" autoComplete="name" className={input} />
                        </Field>
                        <Field label="Email" error={errors.email}>
                            <input name="email" type="email" autoComplete="email" className={input} />
                        </Field>
                        <Field label="Password" error={errors.password}>
                            <input name="password" type="password" autoComplete="new-password" className={input} />
                        </Field>
                        <Field label="Confirm password" error={errors.password_confirmation}>
                            <input
                                name="password_confirmation"
                                type="password"
                                autoComplete="new-password"
                                className={input}
                            />
                        </Field>
                        <button type="submit" disabled={processing} className={button}>
                            Register
                        </button>
                        <Link href="/login" className="text-sm text-zinc-600 underline">
                            Already registered? Log in
                        </Link>
                    </>
                )}
            </Form>
        </AppLayout>
    );
}
