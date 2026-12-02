export default function Logo() {
    return (
        <span className="inline-flex items-center gap-2 font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            <svg viewBox="0 0 24 24" aria-hidden className="size-6">
                <rect width="24" height="24" rx="6" className="fill-zinc-900 dark:fill-zinc-800" />
                <path
                    d="M4.5 12.5h3.5l2-4.5 4 8 2-3.5h3.5"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
            Pingboard
        </span>
    );
}
