import { summarizeEntries } from '../utils/calculations';
import { generateUid } from '../utils/formatters';

export function getSubmissionForFeDate(submissions = [], feId, date) {
  return submissions.find((s) => s.feId === feId && s.date === date) || null;
}

export function getDraftForFeDate(drafts = [], feId, date) {
  return drafts.find((d) => d.feId === feId && d.date === date) || null;
}

export function isFeDateLocked(submissions = [], feId, date) {
  const sub = getSubmissionForFeDate(submissions, feId, date);
  return Boolean(sub && sub.locked);
}

/**
 * Returns status label for a (FE, Date) pair: 'Submitted' | 'Resubmitted' | 'Unlocked' | 'Draft' | 'Not Started'
 */
export function getFeDateStatus(submissions = [], drafts = [], feId, date) {
  const sub = getSubmissionForFeDate(submissions, feId, date);
  if (sub) return sub.status;
  const draft = getDraftForFeDate(drafts, feId, date);
  if (draft && (draft.entries?.length || 0) > 0) return 'Draft';
  return 'Not Started';
}

export function buildFinalSubmission({
  existingSubmission,
  fe,
  date,
  entries,
  notes = '',
  actorName,
}) {
  const now = new Date().toISOString();
  const cleanEntries = entries.map((e) => {
    const copy = { ...e };
    delete copy._openingMeta;
    return copy;
  });
  const summary = summarizeEntries(cleanEntries);

  if (existingSubmission) {
    if (existingSubmission.locked) {
      throw new Error('This daily report is already submitted and locked.');
    }
    const nextVersion = (existingSubmission.version || 1) + 1;
    const originalSnapshot =
      existingSubmission.originalSnapshot || {
        version: existingSubmission.version || 1,
        submittedAt: existingSubmission.submittedAt,
        submittedBy: existingSubmission.submittedBy,
        entries: existingSubmission.entries,
        summary: existingSubmission.summary,
      };
    const priorHistory = Array.isArray(existingSubmission.history)
      ? existingSubmission.history
      : [];

    // Ensure v1 snapshot appears in history if seeded without one
    const seededHistory =
      priorHistory.length === 0
        ? [
            {
              version: existingSubmission.version || 1,
              action: 'Submitted',
              timestamp: existingSubmission.submittedAt,
              actor: existingSubmission.submittedBy,
              reason: 'Original submission',
              entries: existingSubmission.entries,
              summary: existingSubmission.summary,
            },
          ]
        : priorHistory;

    return {
      ...existingSubmission,
      status: 'Resubmitted',
      locked: true,
      version: nextVersion,
      submittedAt: now,
      submittedBy: actorName || fe?.name || existingSubmission.feName,
      notes: notes || existingSubmission.notes || '',
      entries: cleanEntries,
      summary,
      originalSnapshot,
      history: [
        ...seededHistory,
        {
          version: nextVersion,
          action: 'Resubmitted',
          timestamp: now,
          actor: actorName || fe?.name || existingSubmission.feName,
          reason: existingSubmission.unlockReason || 'Corrected after Admin unlock',
          entries: cleanEntries,
          summary,
        },
      ],
    };
  }

  const snapshot = {
    version: 1,
    action: 'Submitted',
    timestamp: now,
    actor: actorName || fe?.name || 'FE',
    reason: 'Initial final daily submission',
    entries: cleanEntries,
    summary,
  };

  return {
    id: generateUid('SUB'),
    feId: fe.id,
    feName: fe.name,
    date,
    status: 'Submitted',
    locked: true,
    version: 1,
    submittedAt: now,
    submittedBy: actorName || fe.name,
    unlockedAt: null,
    unlockedBy: null,
    unlockReason: null,
    notes,
    isSeededHistorical: false,
    entries: cleanEntries,
    summary,
    originalSnapshot: {
      version: 1,
      submittedAt: now,
      submittedBy: actorName || fe.name,
      entries: cleanEntries,
      summary,
    },
    history: [snapshot],
  };
}

export function buildUnlockedSubmission(submission, adminUser, reason) {
  const now = new Date().toISOString();
  const originalSnapshot = submission.originalSnapshot || {
    version: submission.version || 1,
    submittedAt: submission.submittedAt,
    submittedBy: submission.submittedBy,
    entries: submission.entries,
    summary: submission.summary,
  };
  const priorHistory =
    Array.isArray(submission.history) && submission.history.length > 0
      ? submission.history
      : [
          {
            version: submission.version || 1,
            action: 'Submitted',
            timestamp: submission.submittedAt,
            actor: submission.submittedBy,
            reason: 'Original submission',
            entries: submission.entries,
            summary: submission.summary,
          },
        ];

  return {
    ...submission,
    status: 'Unlocked',
    locked: false,
    unlockedAt: now,
    unlockedBy: adminUser?.fullName || adminUser?.username || 'Admin',
    unlockReason: reason.trim(),
    originalSnapshot,
    history: [
      ...priorHistory,
      {
        version: submission.version || 1,
        action: 'Unlocked by Admin',
        timestamp: now,
        actor: adminUser?.fullName || adminUser?.username || 'Admin',
        reason: reason.trim(),
        entries: submission.entries,
        summary: submission.summary,
      },
    ],
  };
}
