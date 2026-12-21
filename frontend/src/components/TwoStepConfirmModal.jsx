import { useState } from 'react';
import { CheckCircle2, AlertTriangle, ExternalLink, ArrowLeft } from 'lucide-react';
import { Modal, ErrorBanner } from './UI.jsx';
import { isValidSafeUrl } from '../utils/formatters.js';

/**
 * Exact two-step submission confirmation flow required by the Joineazy PDF:
 * Step 1: Student clicks "Yes, I have submitted"
 * Step 2: Explicit confirmation dialog verifying the group uploaded to OneDrive
 */
export default function TwoStepConfirmModal({
  open,
  onClose,
  assignment,
  group,
  onConfirm,
}) {
  const [step, setStep] = useState(1);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const resetAndClose = () => {
    setStep(1);
    setNotes('');
    setError('');
    setSubmitting(false);
    onClose();
  };

  const handleFinalConfirm = async () => {
    setError('');
    setSubmitting(true);
    try {
      await onConfirm({
        assignmentId: assignment.id,
        groupId: group.groupId,
        stepOneConfirmed: true,
        stepTwoConfirmed: true,
        notes: notes.trim() || undefined,
      });
      resetAndClose();
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  };

  if (!assignment || !group) return null;

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={step === 1 ? 'Step 1 of 2 — Confirm Submission' : 'Step 2 of 2 — Final Verification'}
      subtitle={`${assignment.title} • ${group.groupName}`}
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 rounded-full bg-brand-600" />
          <div
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              step === 2 ? 'bg-brand-600' : 'bg-slate-200'
            }`}
          />
        </div>

        <ErrorBanner message={error} />

        {step === 1 ? (
          <>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <div className="flex gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">Upload to OneDrive first</p>
                  <p className="mt-1 text-amber-800">
                    Joineazy records your group&apos;s self-reported confirmation only — it does{' '}
                    <strong>not</strong> automatically verify files inside Microsoft OneDrive.
                  </p>
                </div>
              </div>
            </div>

            {isValidSafeUrl(assignment.onedriveLink) && (
              <a
                href={assignment.onedriveLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-brand-700 hover:bg-indigo-50"
              >
                <ExternalLink className="h-4 w-4" />
                Open OneDrive Submission Folder
              </a>
            )}

            <div>
              <label htmlFor="sub-notes" className="mb-1.5 block text-sm font-medium text-slate-700">
                Optional note (e.g., file name uploaded)
              </label>
              <textarea
                id="sub-notes"
                rows={2}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Uploaded TeamAlpha_Report_v2.pdf"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Yes, I have submitted
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-950">
              <p className="font-semibold">
                Has your group ({group.groupName}) uploaded its assignment to OneDrive?
              </p>
              <p className="mt-1.5 text-indigo-900">
                By confirming, this assignment will be marked as <strong>Confirmed</strong> for all
                members of <strong>{group.groupName}</strong>, with your name and timestamp logged
                for the professor.
              </p>
              {notes.trim() && (
                <p className="mt-2 rounded-lg bg-white/80 px-3 py-1.5 text-xs text-slate-700">
                  Note: {notes.trim()}
                </p>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={handleFinalConfirm}
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? 'Confirming...' : 'Confirm Submission'}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
