import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';

export interface Point {
    at: number;
    value: number | null;
}

interface Props {
    title: string;
    kind: 'line' | 'columns';
    points: Point[];
    max?: number;
    formatValue: (value: number) => string;
    formatTime: (at: number) => string;
}

const height = 180;
const margin = { top: 16, right: 56, bottom: 24, left: 64 };
const series = '#257de0';

export default function HistoryChart({ title, kind, points, max, formatValue, formatTime }: Props) {
    const [container, width] = useWidth();
    const [active, setActive] = useState<number | null>(null);

    const values = points.flatMap((point) => (point.value === null ? [] : [point.value]));
    const top = niceCeiling(max ?? Math.max(...values, 1));
    const ticks = [0, top / 2, top];

    const plotWidth = Math.max(width - margin.left - margin.right, 0);
    const plotHeight = height - margin.top - margin.bottom;
    const slot = plotWidth / Math.max(points.length, 1);
    const x = (index: number) => margin.left + slot * index + slot / 2;
    const y = (value: number) => margin.top + plotHeight - (value / top) * plotHeight;

    const last = points.findLastIndex((point) => point.value !== null);
    const activePoint = active === null ? null : points[active];

    function pointerMove(event: PointerEvent<SVGSVGElement>) {
        const left = event.clientX - event.currentTarget.getBoundingClientRect().left - margin.left;
        setActive(Math.min(Math.max(Math.floor(left / slot), 0), points.length - 1));
    }

    function keyDown(event: KeyboardEvent<SVGSVGElement>) {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (step === undefined) return;
        event.preventDefault();
        setActive((index) => Math.min(Math.max((index ?? points.length) + step, 0), points.length - 1));
    }

    return (
        <figure className="flex flex-col gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <figcaption className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{title}</figcaption>
            <div ref={container} className="relative">
                {width > 0 && (
                    <svg
                        width={width}
                        height={height}
                        role="img"
                        aria-label={`${title}. Use the left and right arrow keys to read each value.`}
                        tabIndex={0}
                        onPointerMove={pointerMove}
                        onPointerLeave={() => setActive(null)}
                        onKeyDown={keyDown}
                        onBlur={() => setActive(null)}
                        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
                    >
                        {ticks.map((tick) => (
                            <g key={tick}>
                                <line
                                    x1={margin.left}
                                    x2={width - margin.right}
                                    y1={y(tick)}
                                    y2={y(tick)}
                                    className="stroke-zinc-200 dark:stroke-zinc-800"
                                />
                                <text
                                    x={margin.left - 8}
                                    y={y(tick)}
                                    textAnchor="end"
                                    dominantBaseline="middle"
                                    fontSize={11}
                                    className="fill-zinc-500 tabular-nums dark:fill-zinc-400"
                                >
                                    {formatValue(tick)}
                                </text>
                            </g>
                        ))}

                        {[0, Math.floor((points.length - 1) / 2), points.length - 1].map((index) => (
                            <text
                                key={index}
                                x={x(index)}
                                y={height - 6}
                                textAnchor="middle"
                                fontSize={11}
                                className="fill-zinc-500 dark:fill-zinc-400"
                            >
                                {formatTime(points[index].at)}
                            </text>
                        ))}

                        {activePoint && (
                            <line
                                x1={x(active!)}
                                x2={x(active!)}
                                y1={margin.top}
                                y2={margin.top + plotHeight}
                                className={
                                    kind === 'line' ? 'stroke-zinc-400 dark:stroke-zinc-500' : 'stroke-transparent'
                                }
                                strokeWidth={1}
                            />
                        )}

                        {kind === 'line' ? (
                            <>
                                {segments(points).map((segment) => (
                                    <polyline
                                        key={segment[0]}
                                        points={segment
                                            .map((index) => `${x(index)},${y(points[index].value!)}`)
                                            .join(' ')}
                                        fill="none"
                                        stroke={series}
                                        strokeWidth={2}
                                        strokeLinejoin="round"
                                        strokeLinecap="round"
                                    />
                                ))}
                                {[last, active].map(
                                    (index, key) =>
                                        index !== null &&
                                        index >= 0 &&
                                        points[index].value !== null && (
                                            <circle
                                                key={key}
                                                cx={x(index)}
                                                cy={y(points[index].value!)}
                                                r={4}
                                                fill={series}
                                                className="stroke-white dark:stroke-zinc-900"
                                                strokeWidth={2}
                                            />
                                        ),
                                )}
                            </>
                        ) : (
                            points.map(
                                (point, index) =>
                                    point.value !== null && (
                                        <path
                                            key={point.at}
                                            d={column(x(index), y(point.value), y(0), Math.min(24, slot - 2))}
                                            fill={series}
                                            opacity={active === null || active === index ? 1 : 0.55}
                                        />
                                    ),
                            )
                        )}

                        {last >= 0 && (
                            <text
                                x={kind === 'line' ? x(last) + 8 : width - margin.right + 8}
                                y={y(points[last].value!)}
                                dominantBaseline="middle"
                                fontSize={11}
                                fontWeight={600}
                                className="fill-zinc-800 dark:fill-zinc-200"
                            >
                                {formatValue(points[last].value!)}
                            </text>
                        )}
                    </svg>
                )}

                {activePoint && (
                    <div
                        className="pointer-events-none absolute top-0 flex -translate-x-1/2 flex-col rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs shadow-sm"
                        style={{ left: Math.min(Math.max(x(active!), 60), width - 60) }}
                    >
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {activePoint.value === null ? 'No checks' : formatValue(activePoint.value)}
                        </span>
                        <span className="text-zinc-500 dark:text-zinc-400">{formatTime(activePoint.at)}</span>
                    </div>
                )}
            </div>
        </figure>
    );
}

/** Runs of consecutive non-null points, so an hour with no checks breaks the line. */
function segments(points: Point[]): number[][] {
    const runs: number[][] = [];
    points.forEach((point, index) => {
        if (point.value === null) return;
        const run = runs.at(-1);
        if (run && run.at(-1) === index - 1) run.push(index);
        else runs.push([index]);
    });
    return runs;
}

/** A column with a 4px rounded top and a square base. */
function column(centre: number, top: number, base: number, width: number): string {
    const left = centre - width / 2;
    const radius = Math.min(4, width / 2, base - top);
    return [
        `M${left},${base}`,
        `V${top + radius}`,
        `Q${left},${top} ${left + radius},${top}`,
        `H${left + width - radius}`,
        `Q${left + width},${top} ${left + width},${top + radius}`,
        `V${base}`,
        'Z',
    ].join(' ');
}

function niceCeiling(value: number): number {
    const magnitude = 10 ** Math.floor(Math.log10(value));
    const step = [1, 2, 2.5, 5, 10].find((multiple) => multiple * magnitude >= value)!;
    return step * magnitude;
}

function useWidth() {
    const ref = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);

    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(ref.current!);
        return () => observer.disconnect();
    }, []);

    return [ref, width] as const;
}
