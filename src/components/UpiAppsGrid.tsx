import { Smartphone } from 'lucide-react';

export const UPI_APP_OPTIONS = [
  { id: 'phonepe', name: 'PhonePe' },
  { id: 'gpay', name: 'Google Pay' },
  { id: 'paytm', name: 'Paytm' },
  { id: 'bhim', name: 'BHIM' },
  { id: 'cred', name: 'CRED' },
  { id: 'other_upi', name: 'All other UPI-compatible apps' },
] as const;

function UpiAppLogo({ id }: { id: string }) {
  switch (id) {
    case 'phonepe':
      return (
        <span
          className="w-4 h-4 rounded-[4px] bg-[#5F259F] text-white inline-flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="w-2.5 h-2.5 fill-current">
            <path d="M16.5 6.5h-2.1c-.4 0-.8.2-1 .5l-1.3 2.1V6.5h-2v2.4H8.6v1.8h1.5v4.1c0 1.4.8 2.2 2.2 2.2.6 0 1.2-.2 1.6-.5v-1.7c-.3.2-.7.4-1.1.4-.5 0-.7-.3-.7-.8v-3.7h1.4l1.9-3.1h1.1V6.5z" />
          </svg>
        </span>
      );
    case 'gpay':
      return (
        <span
          className="w-4 h-4 rounded-[4px] bg-white border border-stone-200 inline-flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="w-2.5 h-2.5">
            <path
              fill="#4285F4"
              d="M20.64 12.2c0-.64-.06-1.25-.16-1.84H12v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
            />
            <path
              fill="#34A853"
              d="M12 21c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.83.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H3.96v2.33A9 9 0 0 0 12 21z"
            />
            <path
              fill="#FBBC05"
              d="M6.97 13.72a5.4 5.4 0 0 1 0-3.44V7.95H3.96a9 9 0 0 0 0 8.1l3.01-2.33z"
            />
            <path
              fill="#EA4335"
              d="M12 6.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C16.46 3.89 14.43 3 12 3a9 9 0 0 0-8.04 4.95l3.01 2.33C7.68 8.16 9.66 6.58 12 6.58z"
            />
          </svg>
        </span>
      );
    case 'paytm':
      return (
        <span
          className="w-4 h-4 rounded-[4px] bg-[#002970] inline-flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="w-3 h-3">
            <path d="M5.5 8.5h3.2c1.3 0 2.1.8 2.1 2s-.8 2-2.1 2H7.4v2.2H5.5V8.5zm1.9 2.5h1.1c.4 0 .7-.2.7-.6s-.3-.6-.7-.6H7.4v1.2z" fill="#FFFFFF" />
            <path d="M12 8.5h6.5v1.6h-2.3v4.6h-1.9v-4.6H12V8.5z" fill="#00BAF2" />
          </svg>
        </span>
      );
    case 'bhim':
      return (
        <span
          className="w-4 h-4 rounded-[4px] bg-orange-50 border border-orange-200 inline-flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="w-2.5 h-2.5">
            <path d="M6 5l8 7-8 7V5z" fill="#F37021" />
            <path d="M11 5l8 7-8 7V5z" fill="#008B45" />
          </svg>
        </span>
      );
    case 'cred':
      return (
        <span
          className="w-4 h-4 rounded-[4px] bg-zinc-900 text-white inline-flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="w-2.5 h-2.5 fill-none stroke-current" strokeWidth="2.1">
            <path d="M12 3.5L5.5 6.4v5.3c0 4.3 2.8 7.5 6.5 8.8 3.7-1.3 6.5-4.5 6.5-8.8V6.4L12 3.5z" />
            <path d="M14.2 9.7a2.8 2.8 0 1 0 0 4.6" strokeLinecap="round" />
          </svg>
        </span>
      );
    default:
      return (
        <span
          className="w-4 h-4 rounded-[4px] bg-teal-900/10 text-teal-900 inline-flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <Smartphone className="w-2.5 h-2.5" />
        </span>
      );
  }
}

export function UpiAppsGrid() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-1.5">
      {UPI_APP_OPTIONS.map((app) => (
        <span
          key={app.id}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-700 leading-tight"
        >
          <UpiAppLogo id={app.id} />
          <span>{app.name}</span>
        </span>
      ))}
    </div>
  );
}
