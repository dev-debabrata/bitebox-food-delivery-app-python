/** Partner verification (GET /kyc, /admin/kyc/partners/{id}). */
export type DocumentStatus = 'pending' | 'approved' | 'rejected';

export interface KycDocument {
  id: string;
  kind: string;
  label: string;
  numberLast4: string | null;
  contentType: string;
  size: number;
  hasBack?: boolean;
  status: DocumentStatus;
  reviewNote: string | null;
  uploadedAt: string;
  reviewedAt: string | null;
}

export interface PayoutAccount {
  holderName: string;
  accountLast4: string;
  ifsc: string;
  bankName: string | null;
  updatedAt: string;
}

export interface KycSummary {
  documents: KycDocument[];
  allowedKinds: { kind: string; label: string }[];
  checklist: { kind: string; label: string; status: DocumentStatus | null }[];
  payoutAccount: PayoutAccount | null;
  complete: boolean;
}

export interface PayoutAccountInput {
  holderName: string;
  accountNumber: string;
  ifsc: string;
  bankName?: string;
}

export const NUMBER_HINTS: Record<string, string> = {
  fssai_licence: '14-digit FSSAI number',
  gst_certificate: '15-character GSTIN',
  pan_card: 'PAN, e.g. ABCDE1234F',
  driving_licence: 'Licence number',
  vehicle_rc: 'Registration number',
  id_proof: 'ID number',
};

export type ScanShape = 'card' | 'page' | 'cheque';

export interface ScanSpec {
  shape: ScanShape;
  sides: string[];
  hint?: string;
}

export const SCAN: Record<string, ScanSpec> = {
  driving_licence: { shape: 'card', sides: ['Front', 'Back'] },
  vehicle_rc: { shape: 'card', sides: ['Front', 'Back'] },
  id_proof: {
    shape: 'card',
    sides: ['Front', 'Back'],
    hint: 'For Aadhaar, use the masked Aadhaar (only the last 4 digits showing). A voter ID or passport also works.',
  },
  pan_card: { shape: 'card', sides: ['Front'] },
  fssai_licence: { shape: 'page', sides: ['Page'] },
  gst_certificate: { shape: 'page', sides: ['Page'] },
  cancelled_cheque: { shape: 'cheque', sides: ['Front'] },
};

export const DOCUMENT_TONE: Record<DocumentStatus, string> = {
  pending: 'tone-warn',
  approved: 'tone-good',
  rejected: 'tone-bad',
};
export const DOCUMENT_LABEL: Record<DocumentStatus, string> = {
  pending: 'In review',
  approved: 'Approved',
  rejected: 'Needs a new upload',
};

const KIND_LABEL: Record<string, string> = {
  fssai_licence: 'FSSAI licence',
  gst_certificate: 'GST certificate',
  pan_card: 'PAN card',
  cancelled_cheque: 'Cancelled cheque',
};
export const kindLabel = (kind: string): string =>
  KIND_LABEL[kind] ?? kind.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
