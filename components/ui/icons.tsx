// All shared SVG icons in one place.
// Usage: import { PlusIcon, TrashIcon } from '@/components/ui/icons'
// Add new icons here rather than inlining them in pages.

export function PlusIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export function TrashIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 15 15" fill="none">
      <path
        d="M2 4h11M6 4V2.5a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 .5.5V4M5.5 7v4.5M9.5 7v4.5M3 4l.7 8.5a.5.5 0 0 0 .5.5h6.6a.5.5 0 0 0 .5-.5L12 4"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CloseIcon({ size = 11 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 11 11" fill="none">
      <path d="M1 1l9 9M10 1L1 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function CheckIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 10" fill="none">
      <path d="M1 5l3.5 3.5L11 1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function CopyIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function RefreshIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
      <path d="M13 2v4H9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1 12v-4h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.6 5A5 5 0 0 0 2.5 5.5M2.4 9a5 5 0 0 0 9.1-.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

export function CoinIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" fill="#F59E0B" />
      <circle cx="12" cy="12" r="9" stroke="#D97706" strokeWidth="1.5" strokeOpacity="0.4" fill="none" />
      <path
        d="M12 7.5v1M12 15.5v1M9.5 10.5a2 2 0 0 1 2-2h1a1.5 1.5 0 0 1 0 3h-1a1.5 1.5 0 0 0 0 3h1a2 2 0 0 1 2 2"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function GiftIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="2" y="9" width="20" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 9v13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M2 13h20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M12 9C12 9 8 9 8 6a2 2 0 0 1 4-1M12 9c0 0 4 0 4-3a2 2 0 0 0-4-1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function TicketIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M3 8.5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v1.5a2 2 0 0 0 0 4V15.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-1.5a2 2 0 0 0 0-4V8.5Z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M15 8.5v7M9 8.5v7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 2" />
    </svg>
  )
}

export function WhatsAppIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 13 13" fill="currentColor">
      <path d="M6.5 0A6.5 6.5 0 0 0 .91 9.75L0 13l3.36-.88A6.5 6.5 0 1 0 6.5 0Zm0 1.19a5.31 5.31 0 1 1-2.73 9.88l-.2-.11-2 .52.54-1.95-.13-.21A5.31 5.31 0 0 1 6.5 1.19Zm-2.3 2.7c-.13 0-.34.05-.52.25-.17.2-.67.65-.67 1.59s.69 1.85.78 1.97c.1.13 1.33 2.1 3.27 2.86.46.2.82.31 1.1.4.46.14.88.12 1.21.07.37-.05 1.13-.46 1.29-.9.16-.45.16-.83.11-.91-.05-.07-.18-.12-.38-.21-.2-.1-1.13-.56-1.3-.62-.18-.06-.31-.1-.44.1-.13.2-.5.62-.61.75-.11.13-.23.14-.43.05-.2-.1-.84-.31-1.6-.99-.59-.52-.99-1.17-1.1-1.37-.12-.2-.01-.3.09-.4l.3-.35c.1-.12.13-.2.2-.33.06-.13.03-.25-.02-.35-.05-.1-.44-1.06-.6-1.45-.16-.38-.32-.32-.44-.33h-.38Z" />
    </svg>
  )
}

export function Spinner({ size = 14, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <span
      className="rounded-full border border-t-transparent animate-spin flex-shrink-0"
      style={{ width: size, height: size, borderColor: color, borderTopColor: 'transparent' }}
    />
  )
}
