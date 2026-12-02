export default function StatusBadge({ isUp }: { isUp: boolean | null }) {
    const [label, colour] =
        isUp === null
            ? ['Pending', 'bg-zinc-100 text-zinc-600']
            : isUp
              ? ['Up', 'bg-emerald-100 text-emerald-700']
              : ['Down', 'bg-red-100 text-red-700'];

    return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${colour}`}>{label}</span>;
}
