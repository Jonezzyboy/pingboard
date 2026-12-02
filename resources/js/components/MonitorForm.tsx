import { Form, Link } from '@inertiajs/react';

import { button, Field, focusFirstError } from '@/components/ui';
import type { Monitor } from '@/types';

interface Props {
    action: string;
    method: 'post' | 'put';
    cancelHref: string;
    monitor?: Monitor;
    submitLabel: string;
}

export default function MonitorForm({ action, method, cancelHref, monitor, submitLabel }: Props) {
    return (
        <Form
            action={action}
            method={method}
            onError={focusFirstError}
            className="flex max-w-xl flex-col gap-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xs"
        >
            {({ errors, processing }) => (
                <>
                    <Field label="Name" hint="Shown on your dashboard, alerts and status page." error={errors.name}>
                        {(control) => (
                            <input
                                {...control}
                                name="name"
                                maxLength={255}
                                placeholder="Marketing site"
                                defaultValue={monitor?.name}
                                autoFocus={!monitor}
                                required
                            />
                        )}
                    </Field>
                    <Field
                        label="URL"
                        hint="Checked every minute. Must be a public http or https address."
                        error={errors.url}
                    >
                        {(control) => (
                            <input
                                {...control}
                                name="url"
                                maxLength={2048}
                                type="url"
                                inputMode="url"
                                placeholder="https://example.com/health"
                                defaultValue={monitor?.url}
                                required
                            />
                        )}
                    </Field>
                    <Field
                        label="Expected status"
                        hint="Any other status code counts as down."
                        error={errors.expected_status}
                    >
                        {(control) => (
                            <input
                                {...control}
                                className={`${control.className} max-w-32 tabular-nums`}
                                name="expected_status"
                                type="number"
                                min={100}
                                max={599}
                                defaultValue={monitor?.expected_status ?? 200}
                                required
                            />
                        )}
                    </Field>
                    <div className="flex items-center gap-2 border-t border-zinc-100 dark:border-zinc-800 pt-5">
                        <button type="submit" disabled={processing} aria-busy={processing} className={button()}>
                            {submitLabel}
                        </button>
                        <Link href={cancelHref} className={button('secondary')}>
                            Cancel
                        </Link>
                    </div>
                </>
            )}
        </Form>
    );
}
