const states = {
    pending: { label: 'Pending', badge: 'bg-zinc-100 text-zinc-600 ring-zinc-500/20', dot: 'bg-zinc-400' },
    up: { label: 'Up', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: 'bg-emerald-500' },
    down: { label: 'Down', badge: 'bg-red-50 text-red-700 ring-red-600/20', dot: 'bg-red-500' },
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
