import { type ReactNode, useId } from 'react';

const base =
    'inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,scale] duration-150 ease-snappy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 motion-safe:active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50';

const variants = {
    primary: 'bg-zinc-900 text-white hover:bg-zinc-700',
    secondary: 'border border-zinc-300 bg-white text-zinc-800 shadow-xs hover:bg-zinc-50',
    danger: 'border border-red-200 bg-white text-red-700 shadow-xs hover:bg-red-50',
};

export function button(variant: keyof typeof variants = 'primary'): string {
    return `${base} ${variants[variant]}`;
}

export const input =
    'block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 shadow-xs transition-[border-color,box-shadow] duration-150 placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-3 focus:ring-zinc-900/10 focus:outline-none aria-invalid:border-red-400 aria-invalid:focus:ring-red-500/15 sm:text-sm';

export const textLink =
    'rounded-sm font-medium text-zinc-900 underline decoration-zinc-300 underline-offset-4 transition-colors hover:decoration-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900';

interface FieldControl {
    id: string;
    className: string;
    'aria-invalid'?: true;
    'aria-describedby'?: string;
}

export function Field({
    label,
    hint,
    error,
    children,
}: {
    label: string;
    hint?: string;
    error?: string;
    children: (control: FieldControl) => ReactNode;
}) {
    const id = useId();
    const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className="text-sm font-medium text-zinc-800">
                {label}
            </label>
            {children({
                id,
                className: input,
                'aria-invalid': error ? true : undefined,
                'aria-describedby': describedBy || undefined,
            })}
            {hint && (
                <p id={`${id}-hint`} className="text-xs text-zinc-500">
                    {hint}
                </p>
            )}
            {error && (
                <p id={`${id}-error`} className="text-xs font-medium text-red-600">
                    {error}
                </p>
            )}
        </div>
    );
}

export function Notice({ children }: { children: ReactNode }) {
    return (
        <p
            role="status"
            className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 transition-[opacity,translate] duration-200 ease-snappy starting:opacity-0 motion-safe:starting:-translate-y-1"
        >
            {children}
        </p>
    );
}

/** Moves focus to the first field the server rejected, so keyboard and screen reader users land on the problem. */
export function focusFirstError(errors: Record<string, string>) {
    const [name] = Object.keys(errors);
    if (name) document.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
}
