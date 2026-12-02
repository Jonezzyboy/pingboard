import { Form, Link } from '@inertiajs/react';

import { button, Field, focusFirstError, textLink } from '@/components/ui';
import AuthLayout from '@/layouts/AuthLayout';

export default function Login() {
    return (
        <AuthLayout
            title="Log in to Pingboard"
            description="Check on your monitors and incidents."
            footer={
                <>
                    New to Pingboard?{' '}
                    <Link href="/register" className={textLink}>
                        Create an account
                    </Link>
                </>
            }
        >
            <Form
                action="/login"
                method="post"
                resetOnError={['password']}
                onError={focusFirstError}
                className="flex flex-col gap-4"
            >
                {({ errors, processing }) => (
                    <>
                        <Field label="Email" error={errors.email}>
                            {(control) => (
                                <input {...control} name="email" type="email" autoComplete="email" autoFocus required />
                            )}
                        </Field>
                        <Field label="Password" error={errors.password}>
                            {(control) => (
                                <input
                                    {...control}
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                />
                            )}
                        </Field>
                        <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                            <input name="remember" type="checkbox" value="true" className="size-4 accent-zinc-900" />
                            Remember me
                        </label>
                        <button
                            type="submit"
                            disabled={processing}
                            aria-busy={processing}
                            className={`${button()} mt-2 w-full`}
                        >
                            Log in
                        </button>
                    </>
                )}
            </Form>
        </AuthLayout>
    );
}
