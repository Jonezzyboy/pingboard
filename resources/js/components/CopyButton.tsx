import { useEffect, useState } from 'react';

import { button } from '@/components/ui';

export default function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 2000);
        return () => clearTimeout(timer);
    }, [copied]);

    async function copy() {
        await navigator.clipboard.writeText(text);
        setCopied(true);
    }

    return (
        <button type="button" onClick={copy} className={`${button('secondary')} min-w-24`}>
            <span aria-live="polite">{copied ? 'Copied' : label}</span>
        </button>
    );
}
