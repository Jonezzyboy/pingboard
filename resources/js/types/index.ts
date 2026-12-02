export interface User {
    id: number;
    name: string;
    email: string;
}

export interface Monitor {
    id: number;
    name: string;
    url: string;
    expected_status: number;
    is_up: boolean | null;
    last_checked_at: string | null;
    checks_count?: number;
    ok_checks_count?: number;
}

export interface Check {
    id: number;
    status_code: number | null;
    latency_ms: number;
    ok: boolean;
    checked_at: string;
}

export interface Incident {
    id: number;
    started_at: string;
    resolved_at: string | null;
}

export function uptime(checks: number, ok: number): string {
    return checks === 0 ? '—' : `${((ok / checks) * 100).toFixed(2)}%`;
}
