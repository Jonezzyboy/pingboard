import { Form, Link } from '@inertiajs/react';

import CopyButton from '@/components/CopyButton';
import { button, Field, focusFirstError } from '@/components/ui';
import AppLayout from '@/layouts/AppLayout';

interface Props {
    webhookUrl: string | null;
    webhookSecret: string;
    isSlack: boolean;
    lastSentAt: string | null;
    lastError: string | null;
}

export default function Notifications({ webhookUrl, webhookSecret, isSlack }: Props) {
    return (
        <AppLayout title="Notifications">
            <section className="flex max-w-xl flex-col gap-5 rounded-xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex flex-col gap-1">
                    <h2 className="font-medium">Webhook</h2>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Post an alert to Slack or your own endpoint whenever a monitor goes down or recovers. Email
                        alerts stay on.
                    </p>
                </div>

                <Form
                    action="/settings/notifications"
                    method="put"
                    onError={focusFirstError}
                    className="flex flex-col gap-4"
                >
                    {({ errors, processing }) => (
                        <>
                            <Field
                                label="Webhook URL"
                                hint="A Slack incoming webhook, or any HTTPS endpoint."
                                error={errors.webhook_url}
                            >
                                {(control) => (
                                    <input
                                        {...control}
                                        name="webhook_url"
                                        type="url"
                                        inputMode="url"
                                        placeholder="https://hooks.slack.com/services/…"
                                        defaultValue={webhookUrl ?? ''}
                                        maxLength={2048}
                                        required
                                    />
                                )}
                            </Field>
                            <div className="flex flex-wrap items-center gap-2">
                                <button type="submit" disabled={processing} aria-busy={processing} className={button()}>
                                    {webhookUrl ? 'Save changes' : 'Save webhook'}
                                </button>
                                {webhookUrl && (
                                    <Link
                                        href="/settings/notifications"
                                        method="delete"
                                        as="button"
                                        onBefore={() => confirm('Remove this webhook? Alerts will only be emailed.')}
                                        className={`${button('danger')} ml-auto`}
                                    >
                                        Remove
                                    </Link>
                                )}
                            </div>
                        </>
                    )}
                </Form>
            </section>

            {webhookUrl && !isSlack && (
                <section className="flex max-w-xl flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="flex flex-col gap-1">
                        <h2 className="font-medium">Signing secret</h2>
                        <p className="text-sm text-zinc-600 dark:text-zinc-400">
                            Every request carries an{' '}
                            <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs dark:bg-zinc-800">
                                X-Pingboard-Signature
                            </code>{' '}
                            header: <code className="text-xs">sha256=</code> followed by the HMAC-SHA256 of the raw
                            body, keyed with this secret. Check it matches before trusting a request.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <code className="min-w-0 flex-1 truncate rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-sm text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                            {webhookSecret}
                        </code>
                        <CopyButton text={webhookSecret} />
                    </div>
                </section>
            )}
        </AppLayout>
    );
}
