import React, { useState } from 'react';
import { Package } from 'lucide-react';
import type { ClaimStatus, ItemStatus, ReportStatus } from '../models/ReTraceModels';

interface ItemVisualProps {
  src?: string;
  alt: string;
  category: string;
  className?: string;
}

export const ItemVisual: React.FC<ItemVisualProps> = ({
  src,
  alt,
  category,
  className = 'w-full h-48',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center bg-gradient-to-br from-[#231F20]/5 via-[#B91C23]/10 to-[#FF7028]/15 dark:from-neutral-800 dark:via-[#69191C]/35 dark:to-[#FF7028]/20 text-[#69191C] dark:text-[#FCA5A5] p-4 text-center`}
      >
        <Package className="w-8 h-8 mb-2 opacity-75" />
        <span className="text-xs font-medium text-[#231F20]/70 dark:text-neutral-300 truncate max-w-full">
          {category}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover`}
    />
  );
};

function getStatusSurfaceClass(status: ItemStatus | ReportStatus | ClaimStatus): string {
  switch (status) {
    case 'Published':
    case 'Approved':
      return 'bg-[#EDF7F0] dark:bg-emerald-950/55 border-[#D3EAD9] dark:border-emerald-900/60 text-[#1D5B34] dark:text-emerald-300';
    case 'Recovered':
      return 'bg-[#E6F4EA] dark:bg-emerald-950/65 border-[#BFE3C9] dark:border-emerald-800/70 text-[#14532D] dark:text-emerald-200';
    case 'Ready for Pickup':
      return 'bg-[#FDECEC] dark:bg-red-950/55 border-[#F5C2C4] dark:border-red-900/70 text-[#991B1B] dark:text-[#FCA5A5]';
    case 'Matched':
      return 'bg-[#FEF7E6] dark:bg-amber-950/50 border-[#F5E0AC] dark:border-amber-900/60 text-[#8A5200] dark:text-amber-300';
    case 'Under Claim':
    case 'Under Verification':
    case 'Pending':
    case 'Pending Review':
      return 'bg-[#FFF2E8] dark:bg-orange-950/50 border-[#F9D5BA] dark:border-orange-900/60 text-[#9A3412] dark:text-orange-300';
    case 'Rejected':
    case 'Cancelled':
      return 'bg-[#FEF2F2] dark:bg-red-950/45 border-[#FECACA] dark:border-red-900/60 text-[#991B1B] dark:text-red-300';
    case 'Archived':
    default:
      return 'bg-neutral-100 dark:bg-neutral-800/80 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300';
  }
}

export const StatusBanner: React.FC<{
  status: ItemStatus | ReportStatus | ClaimStatus;
  rightLabel?: string;
  className?: string;
}> = ({ status, rightLabel, className = 'px-5 py-2' }) => {
  return (
    <div
      className={`${className} border-b text-xs font-semibold flex items-center justify-between gap-2 ${getStatusSurfaceClass(status)}`}
    >
      <span className="whitespace-nowrap">{status}</span>
      {rightLabel && <span className="font-medium opacity-80 truncate">{rightLabel}</span>}
    </div>
  );
};

function getStatusTextClass(status: ItemStatus | ReportStatus | ClaimStatus): string {
  switch (status) {
    case 'Published':
    case 'Approved':
      return 'font-semibold text-[#1D5B34] dark:text-emerald-400';
    case 'Recovered':
      return 'font-semibold text-[#14532D] dark:text-emerald-300';
    case 'Ready for Pickup':
      return 'font-semibold text-[#B91C23] dark:text-[#FCA5A5]';
    case 'Matched':
      return 'font-semibold text-[#92400E] dark:text-amber-300';
    case 'Under Claim':
    case 'Under Verification':
    case 'Pending':
    case 'Pending Review':
      return 'font-semibold text-[#B45309] dark:text-orange-300';
    case 'Rejected':
    case 'Cancelled':
      return 'font-semibold text-[#991B1B] dark:text-red-400';
    case 'Archived':
    default:
      return 'font-medium text-neutral-500 dark:text-neutral-400';
  }
}

export const StatusLabel: React.FC<{
  status: ItemStatus | ReportStatus | ClaimStatus;
}> = ({ status }) => {
  return (
    <span className={`text-xs whitespace-nowrap shrink-0 ${getStatusTextClass(status)}`}>
      {status}
    </span>
  );
};

export function formatDisplayDate(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDisplayDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      reject(new Error('Please select a PNG, JPG, or WebP image file.'));
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      reject(new Error('Image size must be under 3 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}
