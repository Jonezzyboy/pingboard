import MonitorForm from '@/components/MonitorForm';
import AppLayout from '@/layouts/AppLayout';

export default function Create() {
    return (
        <AppLayout title="Add monitor" back={{ href: '/monitors', label: 'Monitors' }}>
            <MonitorForm action="/monitors" method="post" cancelHref="/monitors" submitLabel="Add monitor" />
        </AppLayout>
    );
}
