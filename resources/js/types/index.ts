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
    paused: boolean;
    last_checked_at: string | null;
    checks_count?: number;
    ok_checks_count?: number;
}

export interface Incident {
    id: number;
    started_at: string;
    resolved_at: string | null;
    cause: string | null;
}
