import MonitorForm from '@/components/MonitorForm';
import AppLayout from '@/layouts/AppLayout';

export default function Create() {
    return (
        <AppLayout title="Add monitor">
            <MonitorForm action="/monitors" method="post" submitLabel="Create monitor" />
        </AppLayout>
    );
}
