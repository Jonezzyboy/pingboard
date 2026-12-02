import { type ReactNode, useEffect, useState } from 'react';

type Theme = 'system' | 'light' | 'dark';

const icon = (path: ReactNode) => (
    <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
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
    freeze.textContent = '*,*::before,*::after{transition:none!important}';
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

    return (
        <div className="flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-label={option.label}
                    aria-pressed={theme === option.value}
                    title={option.label}
                    onClick={() => choose(option.value)}
                    className="grid size-7 place-items-center rounded-md text-zinc-500 transition-colors hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-zinc-900 aria-pressed:bg-white aria-pressed:text-zinc-900 aria-pressed:shadow-xs dark:text-zinc-400 dark:hover:text-zinc-100 dark:focus-visible:outline-zinc-100 dark:aria-pressed:bg-zinc-600 dark:aria-pressed:text-zinc-50"
                >
                    {option.icon}
                </button>
            ))}
        </div>
    );
}
