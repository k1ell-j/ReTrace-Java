import React from 'react';
import { X, MapPin, Calendar, UserCheck, FileCheck2 } from 'lucide-react';
import type { SerializedRecoveryRecord } from '../models/ReTraceModels';
import { FlamingHorseLogo } from './FlamingHorseLogo';
import { ItemVisual, formatDisplayDateTime } from './ItemVisual';

interface RecoveryReceiptModalProps {
  record: SerializedRecoveryRecord | null;
  imageUrl?: string;
  onClose: () => void;
}

export const RecoveryReceiptModal: React.FC<RecoveryReceiptModalProps> = ({
  record,
  imageUrl,
  onClose,
}) => {
  if (!record) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recovery-receipt-title"
    >
      <div className="bg-white dark:bg-[#171516] rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-2xl max-w-lg w-full overflow-hidden my-8">
        {/* Header Banner */}
        <div className="retrace-gradient px-6 py-5 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FlamingHorseLogo size="sm" showText={false} variant="light" />
            <div>
              <p className="text-[11px] text-white/85 font-medium">
                CICS Department · BSU JPLPC-Malvar
              </p>
              <h2 id="recovery-receipt-title" className="font-display text-lg font-bold">
                Item Recovery Receipt
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="no-print p-1.5 rounded-lg text-white/80 hover:bg-white/15"
            aria-label="Close receipt"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Confirmation Strip */}
        <div className="px-6 py-3.5 bg-[#EDF7F0] dark:bg-emerald-950/55 border-b border-[#D3EAD9] dark:border-emerald-900/60">
          <p className="text-xs font-semibold text-[#1D5B34] dark:text-emerald-300">
            Item Successfully Returned to Owner
          </p>
          <p className="text-xs text-[#2E6F40] dark:text-emerald-300/85 mt-0.5">
            Handover verified and recorded in the ReTrace recovery log.
          </p>
        </div>

        <div className="p-6 space-y-5">

          {/* Item Summary */}
          <div className="flex items-center gap-4 rounded-xl bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 p-3.5">
            {imageUrl && (
              <div className="w-16 h-14 rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 shrink-0">
                <ItemVisual
                  src={imageUrl}
                  alt={record.itemName}
                  category={record.category}
                  className="w-full h-full"
                />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-mono-code text-xs font-semibold text-[#69191C] dark:text-[#FCA5A5]">
                {record.itemReferenceNumber}
              </p>
              <p className="font-display text-sm font-bold text-[#231F20] dark:text-neutral-100 truncate">
                {record.itemName}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">{record.category}</p>
            </div>
          </div>

          {/* Handover Details */}
          <div className="space-y-3 text-xs border-t border-neutral-100 dark:border-neutral-800 pt-4">
            <div className="flex items-start gap-3">
              <UserCheck className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] shrink-0 mt-0.5" />
              <div>
                <p className="text-neutral-500 dark:text-neutral-400">Received By (Owner)</p>
                <p className="font-semibold text-[#231F20] dark:text-neutral-100">
                  {record.recoveredByName}{' '}
                  <span className="font-mono-code text-neutral-600 dark:text-neutral-300">
                    ({record.recoveredBySrCode})
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FileCheck2 className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] shrink-0 mt-0.5" />
              <div>
                <p className="text-neutral-500 dark:text-neutral-400">Verified &amp; Released By</p>
                <p className="font-semibold text-[#231F20] dark:text-neutral-100">
                  {record.releasedByAdminName}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] shrink-0 mt-0.5" />
              <div>
                <p className="text-neutral-500 dark:text-neutral-400">Pickup Location</p>
                <p className="font-semibold text-[#231F20] dark:text-neutral-100">
                  {record.pickupLocation}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] shrink-0 mt-0.5" />
              <div>
                <p className="text-neutral-500 dark:text-neutral-400">Date &amp; Time Recovered</p>
                <p className="font-semibold text-[#231F20] dark:text-neutral-100 tabular-nums">
                  {formatDisplayDateTime(record.recoveredAt)}
                </p>
              </div>
            </div>

            {record.handoverNotes && (
              <div className="rounded-lg bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 p-3 text-neutral-700 dark:text-neutral-200">
                <strong>Handover Notes:</strong> {record.handoverNotes}
              </div>
            )}
          </div>

          <div className="no-print flex items-center justify-end gap-2.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg retrace-gradient text-white text-xs font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
