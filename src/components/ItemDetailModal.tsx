import React, { useState } from 'react';
import {
  X,
  MapPin,
  Calendar,
  Clock,
  ShieldCheck,
  Upload,
  CheckCircle2,
  AlertCircle,
  Tag,
  HelpCircle,
  KeyRound,
  Camera,
  FileText,
  Sparkles,
} from 'lucide-react';
import {
  ModelFactory,
  type SerializedItem,
  type SerializedUser,
} from '../models/ReTraceModels';
import { api } from '../services/api';
import { ItemVisual, StatusBanner, formatDisplayDate, readFileAsDataUrl } from './ItemVisual';

interface ProofOption {
  id: string;
  label: string;
  shortDesc: string;
  placeholder: string;
  icon: React.ReactNode;
}

const PROOF_OPTIONS: ProofOption[] = [
  {
    id: 'Unique Detail / Contents Inside',
    label: 'Secret Detail or Contents',
    shortDesc: 'Stickers, scratches, initials, or items inside',
    placeholder:
      'Describe something hidden or unique (e.g., sticker inside cover, initials written on tag, items inside pocket)...',
    icon: <Sparkles className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'Serial Number / ID Match',
    label: 'Serial No. or Name/SR Code',
    shortDesc: 'Device serial, ID number, or engraved name',
    placeholder:
      'Enter the last few digits of the serial number, engraved name, or SR code printed on the item...',
    icon: <KeyRound className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'Photo / Purchase Receipt',
    label: 'Photo or Receipt',
    shortDesc: 'Old photo with item, order screenshot, or receipt',
    placeholder:
      'Mention what your photo/receipt shows (and attach the image below so staff can match it)...',
    icon: <Camera className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'In-Person Unlock / Student ID Check',
    label: 'Unlock or Show BSU ID',
    shortDesc: 'Unlock device at desk or match Student ID',
    placeholder:
      'Describe your lock-screen wallpaper, Bluetooth device name, or confirm you will unlock/show BSU ID at pickup...',
    icon: <FileText className="w-4 h-4 shrink-0" />,
  },
];

interface ItemDetailModalProps {
  item: SerializedItem | null;
  currentUser: SerializedUser | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onClaimSubmitted?: () => void;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  item,
  currentUser,
  onClose,
  onRequireAuth,
  onClaimSubmitted,
}) => {
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [proofOfOwnership, setProofOfOwnership] = useState(PROOF_OPTIONS[0].id);
  const [identifyingDetails, setIdentifyingDetails] = useState('');
  const [explanation, setExplanation] = useState('');
  const [supportingDocUrl, setSupportingDocUrl] = useState('');
  const [supportingFileName, setSupportingFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (!item) return null;

  const hydrated = ModelFactory.hydrateItem(item);
  const canClaim = hydrated.isEligibleForClaim();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setSupportingDocUrl(dataUrl);
      setSupportingFileName(file.name);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleStartClaim = () => {
    if (!currentUser) {
      onClose();
      onRequireAuth();
      return;
    }
    if (currentUser.role !== 'normal_user') {
      setError('Students use Normal User accounts to claim items. Admins verify claims in the Admin Portal.');
      return;
    }
    setShowClaimForm(true);
  };

  const selectedProof = PROOF_OPTIONS.find((p) => p.id === proofOfOwnership) || PROOF_OPTIONS[0];

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (identifyingDetails.trim().length < 5) {
      setError('Please enter a specific detail (at least 5 characters) that proves this item belongs to you.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitClaim({
        itemId: item.id,
        proofOfOwnership,
        identifyingDetails: identifyingDetails.trim(),
        supportingDocUrl: supportingDocUrl || undefined,
        explanation: explanation.trim() || undefined,
      });
      setSuccessMessage(res.message);
      setShowClaimForm(false);
      onClaimSubmitted?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-detail-title"
    >
      <div className="bg-white dark:bg-[#171516] rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-2xl max-w-2xl w-full overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#1E1B1D]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono-code text-xs font-semibold text-[#69191C] dark:text-[#FCA5A5] shrink-0">
              {item.referenceNumber}
            </span>
            <span className="text-neutral-300 dark:text-neutral-600" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300 capitalize whitespace-nowrap">
              {item.itemType} Item
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-500 dark:text-neutral-400 hover:text-[#231F20] dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Close item details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <StatusBanner
          status={item.status}
          rightLabel={item.category}
          className="px-6 py-2.5"
        />

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-6">
            <div className="sm:col-span-2 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-800">
              <ItemVisual
                src={item.imageUrl}
                alt={item.title}
                category={item.category}
                className="w-full h-48 sm:h-full min-h-44"
              />
            </div>

            <div className="sm:col-span-3 flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  <Tag className="w-3.5 h-3.5" />
                  {item.category}
                </div>

                <h2
                  id="item-detail-title"
                  className="font-display text-xl font-bold text-[#231F20] dark:text-neutral-100 leading-snug"
                >
                  {item.title}
                </h2>

                <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2 text-xs text-neutral-600 dark:text-neutral-300">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] shrink-0" />
                  <span>
                    <strong className="font-medium text-[#231F20] dark:text-neutral-100">
                      {item.itemType === 'lost' ? 'Last Seen:' : 'Found At:'}
                    </strong>{' '}
                    {item.location}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] shrink-0" />
                  <span className="tabular-nums">
                    <strong className="font-medium text-[#231F20] dark:text-neutral-100">
                      Date:
                    </strong>{' '}
                    {formatDisplayDate(item.dateOccurred)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <Clock className="w-3.5 h-3.5 text-[#B91C23] dark:text-[#F87171] shrink-0" />
                  <span className="tabular-nums">{item.timeOccurred}</span>
                </div>
                {item.itemType === 'found' && item.turnoverLocation && (
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] shrink-0" />
                    <span>
                      <strong className="font-medium text-[#231F20] dark:text-neutral-100">
                        Turned In At:
                      </strong>{' '}
                      {item.turnoverLocation}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 px-4 py-3 text-xs text-neutral-600 dark:text-neutral-300">
            <HelpCircle className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] shrink-0 mt-0.5" />
            <span>
              {item.status === 'Recovered'
                ? 'Good news! This item has been verified and safely returned to its rightful owner.'
                : canClaim
                  ? 'Think this belongs to you? Click "Is This Yours? Claim It" below and share one quick proof detail only the real owner knows.'
                  : item.itemType === 'lost'
                    ? 'This is a Lost Item report posted by its owner (lost posts cannot be claimed). If you are looking for your own item, check Found Items; if you found this one, submit a Found Item report.'
                    : 'Private ownership verification notes are kept hidden to protect the true owner.'}
            </span>
          </div>

          {item.status === 'Recovered' && (
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 px-4 py-3 text-xs text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="font-bold">Returned to Owner</p>
                <p className="text-emerald-800 dark:text-emerald-300">
                  Handover completed on {formatDisplayDate(item.updatedAt)} · CICS Resource Recovery
                  Desk
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 px-4 py-3 text-sm text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {!showClaimForm && !successMessage && (
            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
              >
                Close
              </button>
              {canClaim && (
                <button
                  type="button"
                  onClick={handleStartClaim}
                  className="px-5 py-2.5 rounded-lg retrace-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  {currentUser ? 'Is This Yours? Claim It' : 'Sign In to Claim This Item'}
                </button>
              )}
            </div>
          )}

          {showClaimForm && currentUser && (
            <form
              onSubmit={handleSubmitClaim}
              className="border-t border-neutral-200 dark:border-neutral-800 pt-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-[#231F20] dark:text-neutral-100">
                  Quick Ownership Claim
                </h3>
                <span className="font-mono-code text-xs text-neutral-500 dark:text-neutral-400">
                  Ref: {item.referenceNumber}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#FAFAFA] dark:bg-[#1E1B1D] border border-neutral-200 dark:border-neutral-800 p-3.5 text-xs">
                <div>
                  <span className="text-neutral-500 dark:text-neutral-400 block">Your Name</span>
                  <span className="font-semibold text-[#231F20] dark:text-neutral-100">
                    {currentUser.fullName}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-500 dark:text-neutral-400 block">
                    Your SR Code &amp; Email
                  </span>
                  <span className="font-semibold text-[#231F20] dark:text-neutral-100 font-mono-code">
                    {currentUser.srCode || 'N/A'}
                  </span>{' '}
                  <span className="text-neutral-600 dark:text-neutral-300">
                    · {currentUser.email}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-[#231F20] dark:text-neutral-100">
                  1. How would you like to prove it&apos;s yours?{' '}
                  <span className="text-[#ED1C24]">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PROOF_OPTIONS.map((opt) => {
                    const selected = proofOfOwnership === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setProofOfOwnership(opt.id)}
                        className={`text-left rounded-xl border p-3 transition-all flex items-start gap-2.5 ${
                          selected
                            ? 'border-[#B91C23] dark:border-[#F87171] bg-[#B91C23]/5 dark:bg-[#B91C23]/15 ring-1 ring-[#B91C23] dark:ring-[#F87171]'
                            : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] hover:border-neutral-300 dark:hover:border-neutral-600'
                        }`}
                      >
                        <span
                          className={`mt-0.5 ${
                            selected
                              ? 'text-[#B91C23] dark:text-[#F87171]'
                              : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {opt.icon}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-[#231F20] dark:text-neutral-100">
                            {opt.label}
                          </span>
                          <span className="block text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug mt-0.5">
                            {opt.shortDesc}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#231F20] dark:text-neutral-100 mb-1">
                  2. Share the specific detail that proves you own it{' '}
                  <span className="text-[#ED1C24]">*</span>
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={identifyingDetails}
                  onChange={(e) => setIdentifyingDetails(e.target.value)}
                  placeholder={selectedProof.placeholder}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/30 focus:border-[#B91C23]"
                />
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                  No receipt needed if you don&apos;t have one—any hidden detail, name inside, or
                  device unlock helps CICS staff verify the legitimate owner.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#231F20] dark:text-neutral-100 mb-1">
                  3. Photo, Screenshot, or Receipt{' '}
                  <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
                    ({proofOfOwnership === 'Photo / Purchase Receipt' ? 'Recommended' : 'Optional'})
                  </span>
                </label>
                <label className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 px-4 py-3 text-sm text-neutral-600 dark:text-neutral-300 hover:border-[#B91C23] dark:hover:border-[#F87171] cursor-pointer transition-colors">
                  <span className="flex items-center gap-2 truncate">
                    <Upload className="w-4 h-4 text-[#B91C23] dark:text-[#F87171] shrink-0" />
                    <span className="truncate">
                      {supportingFileName || 'Attach a photo or screenshot (PNG/JPG, max 3 MB)'}
                    </span>
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                {supportingDocUrl && (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={supportingDocUrl}
                      alt="Uploaded proof preview"
                      className="h-14 w-14 rounded-lg object-cover border border-neutral-200 dark:border-neutral-700"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSupportingDocUrl('');
                        setSupportingFileName('');
                      }}
                      className="text-xs font-medium text-red-700 dark:text-red-400 hover:underline"
                    >
                      Remove image
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#231F20] dark:text-neutral-100 mb-1">
                  When &amp; where did you last have it?{' '}
                  <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
                    (Optional)
                  </span>
                </label>
                <input
                  type="text"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="e.g., Left at Lab 1 after our 1:00 PM class"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1E1B1D] text-[#231F20] dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B91C23]/30 focus:border-[#B91C23]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClaimForm(false)}
                  className="px-4 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg retrace-gradient text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity"
                >
                  {submitting ? 'Sending Claim...' : 'Submit Claim'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
