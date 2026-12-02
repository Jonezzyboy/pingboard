import { Form, Link } from '@inertiajs/react';

import { button, Field, focusFirstError, textLink } from '@/components/ui';
import AuthLayout from '@/layouts/AuthLayout';

export default function Register() {
    return (
        <AuthLayout
            title="Create your account"
            description="Monitor up to 20 sites and get an email the moment one goes down."
            footer={
                <>
                    Already have an account?{' '}
                    <Link href="/login" className={textLink}>
                        Log in
                    </Link>
                </>
            }
        >
            <Form
                action="/register"
                method="post"
                resetOnError={['password', 'password_confirmation']}
                onError={focusFirstError}
                className="flex flex-col gap-4"
            >
                {({ errors, processing }) => (
                    <>
                        <Field label="Name" error={errors.name}>
                            {(control) => <input {...control} name="name" autoComplete="name" autoFocus required />}
                        </Field>
                        <Field label="Email" hint="Alerts are sent here once you verify it." error={errors.email}>
                            {(control) => (
                                <input {...control} name="email" type="email" autoComplete="email" required />
                            )}
                        </Field>
                        <Field label="Password" hint="At least 8 characters." error={errors.password}>
                            {(control) => (
                                <input
                                    {...control}
                                    name="password"
                                    type="password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                />
                            )}
                        </Field>
                        <Field label="Confirm password" error={errors.password_confirmation}>
                            {(control) => (
                                <input
                                    {...control}
                                    name="password_confirmation"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                />
                            )}
                        </Field>
                        <button
                            type="submit"
                            disabled={processing}
                            aria-busy={processing}
                            className={`${button()} mt-2 w-full`}
                        >
                            Create account
                        </button>
                    </>
                )}
            </Form>
        </AuthLayout>
    );
}
