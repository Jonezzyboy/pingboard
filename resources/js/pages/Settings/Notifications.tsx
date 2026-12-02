import { Form, Link } from '@inertiajs/react';

import { button, Field, focusFirstError } from '@/components/ui';
import AppLayout from '@/layouts/AppLayout';

interface Props {
    webhookUrl: string | null;
    webhookSecret: string;
    isSlack: boolean;
    lastSentAt: string | null;
    lastError: string | null;
}

export default function Notifications({ webhookUrl }: Props) {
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
        </AppLayout>
    );
}
