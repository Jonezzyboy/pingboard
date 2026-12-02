const states = {
    pending: {
        label: 'Pending',
        badge: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 ring-zinc-500/20 dark:ring-zinc-400/25',
        dot: 'bg-zinc-400 dark:bg-zinc-500',
    },
    up: {
        label: 'Up',
        badge: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 ring-emerald-600/20 dark:ring-emerald-400/25',
        dot: 'bg-emerald-500',
    },
    down: {
        label: 'Down',
        badge: 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 ring-red-600/20 dark:ring-red-400/25',
        dot: 'bg-red-500',
    },
};

export default function StatusBadge({ isUp }: { isUp: boolean | null }) {
    const state = states[isUp === null ? 'pending' : isUp ? 'up' : 'down'];

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${state.badge}`}
        >
            <span aria-hidden className={`size-1.5 rounded-full ${state.dot}`} />
            {state.label}
        </span>
    );
}
