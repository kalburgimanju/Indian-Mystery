// Security rule assertions spec for Indian Mystery Firestore rules.
// Evaluates the Dirty Dozen payloads against DRAFT_firestore.rules invariants.

export const DIRTY_DOZEN_CASES = [
  { name: 'Unverified Email Spoof', expected: 'PERMISSION_DENIED' },
  { name: 'Self-Assigned Admin Role', expected: 'PERMISSION_DENIED' },
  { name: 'Ghost Field Shadow Write', expected: 'PERMISSION_DENIED' },
  { name: 'Author Impersonation', expected: 'PERMISSION_DENIED' },
  { name: 'Candidate Rank Tampering', expected: 'PERMISSION_DENIED' },
  { name: 'Candidate Admin Note Injection', expected: 'PERMISSION_DENIED' },
  { name: 'PII Blanket Read', expected: 'PERMISSION_DENIED' },
  { name: 'Private Draft Scraping', expected: 'PERMISSION_DENIED' },
  { name: 'ID Poisoning', expected: 'PERMISSION_DENIED' },
  { name: 'Denial of Wallet Giant String', expected: 'PERMISSION_DENIED' },
  { name: 'Client-Forged Timestamp', expected: 'PERMISSION_DENIED' },
  { name: 'Non-Admin Mail Dispatch', expected: 'PERMISSION_DENIED' },
] as const;
