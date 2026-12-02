import { type ReactNode, useEffect, useState } from 'react';

type Theme = 'system' | 'light' | 'dark';

const icon = (path: ReactNode) => (
    <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="size-[15px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        {path}
    </svg>
);

const options: { value: Theme; label: string; icon: ReactNode }[] = [
    {
        value: 'system',
        label: 'Use system theme',
        icon: icon(
            <>
                <rect x="3" y="4" width="18" height="12" rx="2" />
                <path d="M8 20h8M12 16v4" />
            </>,
        ),
    },
    {
        value: 'light',
        label: 'Use light theme',
        icon: icon(
            <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </>,
        ),
    },
    {
        value: 'dark',
        label: 'Use dark theme',
        icon: icon(<path d="M20.5 14.1A8.5 8.5 0 1 1 9.9 3.5a7 7 0 0 0 10.6 10.6Z" />),
    },
];

const darkQuery = '(prefers-color-scheme: dark)';

function storedTheme(): Theme {
    try {
        const theme = localStorage.getItem('theme');
        return theme === 'light' || theme === 'dark' ? theme : 'system';
    } catch {
        return 'system';
    }
}

/** Switches in one frame: per-element colour transitions would otherwise fade the page in at mismatched speeds. The style read forces the new colours to apply while transitions are still off. */
function applyTheme(theme: Theme) {
    const freeze = document.createElement('style');
    freeze.textContent = ':not([data-theme-indicator]),::before,::after{transition:none!important}';
    document.head.append(freeze);

    const dark = theme === 'dark' || (theme === 'system' && matchMedia(darkQuery).matches);
    document.documentElement.classList.toggle('dark', dark);

    getComputedStyle(document.documentElement).getPropertyValue('color-scheme');
    requestAnimationFrame(() => freeze.remove());
}

export default function ThemeToggle() {
    const [theme, setTheme] = useState<Theme>(() => (typeof window === 'undefined' ? 'system' : storedTheme()));

    useEffect(() => {
        if (theme !== 'system') return;
        const media = matchMedia(darkQuery);
        const follow = () => applyTheme('system');
        media.addEventListener('change', follow);
        return () => media.removeEventListener('change', follow);
    }, [theme]);

    function choose(next: Theme) {
        setTheme(next);
        try {
            if (next === 'system') localStorage.removeItem('theme');
            else localStorage.setItem('theme', next);
        } catch {
            // Private browsing can block storage; the choice still applies to this page.
        }
        applyTheme(next);
    }

    const selected = options.findIndex((option) => option.value === theme);

    return (
        <div className="relative flex rounded-full p-0.5 ring-1 ring-zinc-200 ring-inset dark:ring-zinc-800">
            <span
                aria-hidden
                data-theme-indicator
                style={{ transform: `translateX(${selected * 100}%)` }}
                className="absolute top-0.5 left-0.5 size-7 rounded-full bg-zinc-100 transition-transform duration-200 ease-snappy motion-reduce:transition-none dark:bg-zinc-800"
            />
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-label={option.label}
                    aria-pressed={theme === option.value}
                    title={option.label}
                    onClick={() => choose(option.value)}
                    className="relative grid size-7 place-items-center rounded-full text-zinc-500 transition-colors hover:text-zinc-800 focus-visible:outline-2 focus-visible:outline-zinc-900 aria-pressed:text-zinc-900 dark:text-zinc-500 dark:hover:text-zinc-300 dark:focus-visible:outline-zinc-100 dark:aria-pressed:text-zinc-100"
                >
                    {option.icon}
                </button>
            ))}
        </div>
    );
}
