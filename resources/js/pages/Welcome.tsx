import { Link } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import ThemeToggle from '@/components/ThemeToggle';
import { button } from '@/components/ui';
import laravel from '@images/laravel.svg';
import sky from '@images/sky.webp';

interface Props {
    laravelVersion: string;
}

const docs = 'https://laravel.com/rust/docs';

export default function Welcome({ laravelVersion }: Props) {
    return (
        <>
            <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-white text-[#706f6c] dark:bg-zinc-950">
                <Terrain />
                <div className="absolute top-4 right-4">
                    <ThemeToggle />
                </div>

                <main className="relative isolate flex flex-col items-center gap-6 px-6 text-center">
                    <div
                        aria-hidden
                        className="absolute -inset-x-10 -inset-y-12 -z-10 rounded-full bg-white/80 blur-2xl dark:bg-zinc-950/80"
                    />
                    <div className="flex flex-col items-center gap-3">
                        <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-100">
                            Pingboard
                        </h1>
                        <p className="max-w-md text-base text-zinc-600 dark:text-zinc-400">
                            Uptime monitoring with response-time history, incident alerts and a public status page.
                        </p>
                    </div>
                    <Link href="/monitors" className={button()}>
                        Open Pingboard
                    </Link>
                </main>

                <footer className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-4">
                    <img
                        src={laravel}
                        alt="Laravel"
                        title={`Laravel for Rust v${laravelVersion}`}
                        className="h-6 w-auto opacity-65 dark:invert"
                    />
                    <a
                        href={docs}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-xs text-zinc-500 underline decoration-zinc-500/30 underline-offset-4 transition-colors hover:decoration-zinc-500"
                    >
                        Documentation
                    </a>
                </footer>
            </div>
        </>
    );
}

/** Draws the WebGPU terrain, keeping the sky image for browsers without WebGPU. */
function Terrain() {
    const canvas = useRef<HTMLCanvasElement>(null);
    const [rendering, setRendering] = useState(false);

    useEffect(() => {
        let stop: (() => void) | undefined;
        let cancelled = false;

        import('@/welcome/terrain')
            .then(({ renderTerrain }) => renderTerrain(canvas.current!))
            .then((dispose) => {
                if (cancelled) return dispose();
                stop = dispose;
                setRendering(true);
            })
            .catch(() => undefined);

        return () => {
            cancelled = true;
            stop?.();
        };
    }, []);

    return (
        <>
            {!rendering && (
                <div
                    className="absolute inset-0 bg-cover bg-top bg-no-repeat opacity-20"
                    style={{ backgroundImage: `url(${sky})` }}
                />
            )}
            <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
        </>
    );
}
