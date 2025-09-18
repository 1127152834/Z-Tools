'use client';

interface PaymentIconProps {
  className?: string;
}

export function AlipayIcon({ className = 'w-6 h-6' }: PaymentIconProps) {
  return (
    <svg viewBox="0 0 1024 1024" className={className} fill="currentColor">
      <circle cx="512" cy="512" r="512" fill="#1677FF" />
      <path
        d="M512 256c141.44 0 256 114.56 256 256s-114.56 256-256 256-256-114.56-256-256 114.56-256 256-256z"
        fill="#FFFFFF"
      />
      <path
        d="M512 384c70.72 0 128 57.28 128 128s-57.28 128-128 128-128-57.28-128-128 57.28-128 128-128z"
        fill="#1677FF"
      />
      <path d="M472 472h80v80h-80z" fill="#FFFFFF" />
    </svg>
  );
}

export function WechatPayIcon({ className = 'w-6 h-6' }: PaymentIconProps) {
  return (
    <svg viewBox="0 0 1024 1024" className={className} fill="currentColor">
      <circle cx="512" cy="512" r="512" fill="#07C160" />
      <path
        d="M693.12 291.84c-30.72-14.08-64-21.76-98.56-21.76-141.44 0-256 101.12-256 225.28 0 124.16 114.56 225.28 256 225.28s256-101.12 256-225.28c0-45.44-15.36-87.04-41.44-120.32z"
        fill="#FFFFFF"
      />
      <path
        d="M330.88 732.16c30.72 14.08 64 21.76 98.56 21.76 141.44 0 256-101.12 256-225.28s-114.56-225.28-256-225.28-256 101.12-256 225.28c0 45.44 15.36 87.04 41.44 120.32z"
        fill="#FFFFFF"
        opacity="0.8"
      />
      <circle cx="420" cy="460" r="24" fill="#07C160" />
      <circle cx="604" cy="460" r="24" fill="#07C160" />
    </svg>
  );
}

export function UnionPayIcon({ className = 'w-6 h-6' }: PaymentIconProps) {
  return (
    <svg viewBox="0 0 1024 1024" className={className} fill="currentColor">
      <rect width="1024" height="1024" rx="64" fill="#E30613" />
      <path d="M200 300h624v424H200z" fill="#FFFFFF" />
      <path d="M250 380h524v264H250z" fill="#E30613" />
      <path
        d="M512 450c-50 0-90 40-90 90s40 90 90 90 90-40 90-90-40-90-90-90z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function BankCardIcon({ className = 'w-6 h-6' }: PaymentIconProps) {
  return (
    <svg viewBox="0 0 1024 1024" className={className} fill="currentColor">
      <rect x="128" y="256" width="768" height="512" rx="64" fill="#6B7280" />
      <rect x="128" y="320" width="768" height="96" fill="#374151" />
      <rect x="192" y="480" width="320" height="32" rx="16" fill="#9CA3AF" />
      <rect x="192" y="560" width="128" height="32" rx="16" fill="#9CA3AF" />
    </svg>
  );
}
