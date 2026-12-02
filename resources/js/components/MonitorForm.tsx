import { Form } from '@inertiajs/react';

import type { Monitor } from '@/types';

interface Props {
    action: string;
    method: 'post' | 'put';
    monitor?: Monitor;
    submitLabel: string;
}

export default function MonitorForm({ action, method, monitor, submitLabel }: Props) {
    return (
        <Form action={action} method={method} className="flex flex-col gap-4">
            {({ errors, processing }) => (
                <>
                    <Field label="Name" error={errors.name}>
                        <input name="name" defaultValue={monitor?.name} className={input} />
                    </Field>
                    <Field label="URL" error={errors.url}>
                        <input
                            name="url"
                            type="url"
                            placeholder="https://example.com"
                            defaultValue={monitor?.url}
                            className={input}
                        />
                    </Field>
                    <Field label="Expected status" error={errors.expected_status}>
                        <input
                            name="expected_status"
                            type="number"
                            defaultValue={monitor?.expected_status ?? 200}
                            className={input}
                        />
                    </Field>
                    <button type="submit" disabled={processing} className={button}>
                        {submitLabel}
                    </button>
                </>
            )}
        </Form>
    );
}

export function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
    return (
        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
            {label}
            {children}
            {error && <span className="text-xs font-normal text-red-600">{error}</span>}
        </label>
    );
}

export const input =
    'rounded-md border border-zinc-300 px-3 py-2 font-normal text-zinc-900 focus:border-zinc-500 focus:outline-none';
export const button =
    'self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50';
