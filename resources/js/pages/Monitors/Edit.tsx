import MonitorForm from '@/components/MonitorForm';
import AppLayout from '@/layouts/AppLayout';
import type { Monitor } from '@/types';

export default function Edit({ monitor }: { monitor: Monitor }) {
    return (
        <AppLayout title={`Edit ${monitor.name}`}>
            <MonitorForm action={`/monitors/${monitor.id}`} method="put" monitor={monitor} submitLabel="Save" />
        </AppLayout>
    );
}
