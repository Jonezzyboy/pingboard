import MonitorForm from '@/components/MonitorForm';
import AppLayout from '@/layouts/AppLayout';
import type { Monitor } from '@/types';

export default function Edit({ monitor }: { monitor: Monitor }) {
    const href = `/monitors/${monitor.id}`;

    return (
        <AppLayout title={`Edit ${monitor.name}`} back={{ href, label: monitor.name }}>
            <MonitorForm action={href} method="put" cancelHref={href} monitor={monitor} submitLabel="Save changes" />
        </AppLayout>
    );
}
