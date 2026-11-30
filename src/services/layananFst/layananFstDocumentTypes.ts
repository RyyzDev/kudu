// ============================================================================
// Document Integrity / Pembubuhan Tanda Tangan — Shared Types
// ============================================================================

/** Filter tabs on the index page */
export type DocumentFilter = 'all' | 'need_my_sign' | 'unsigned' | 'complete';

/** Flow type when creating a document */
export type DocumentFlowType = 'direct' | 'request';

/** Stamp type for direct signing */
export type DocumentStampType = 'both' | 'signature' | 'qr';

/** Status of the overall document */
export type DocumentStatus = 'active' | 'rejected' | 'expired';

/** Signer status */
export type SignerStatus = 'pending' | 'signed' | 'rejected';

// --- Index / List ---

export interface DocumentListItem {
  uuid: string;
  title: string;
  uploaderName: string;
  signers: DocumentSignerSummary[];
  statusLabel: string; // e.g. "Belum Lengkap (1/2)", "Lengkap (1/1)"
  statusType: 'complete' | 'unsigned' | 'rejected';
  createdAt: string;
  detailUrl: string;
  /** Client-side filter category matching data-filter values */
  filterCategory: DocumentFilter;
}

export interface DocumentSignerSummary {
  name: string;
  signed: boolean;
}

export interface DocumentListResult {
  documents: DocumentListItem[];
  filterCounts: Record<DocumentFilter, number>;
  csrfToken: string;
}

// --- Create ---

export interface DocumentSignerOption {
  id: number;
  label: string; // "Name (NIM/NIP) - email"
}

export interface DocumentCreateFormData {
  title: string;
  pdfUri: string;
  pdfName: string;
  flowType: DocumentFlowType;
  /** Only when flowType === 'request' */
  targetSignerUserIds?: number[];
  /** Only when flowType === 'direct' */
  stampType?: DocumentStampType;
  /** Only when flowType === 'direct' and stampType !== 'qr' */
  signatureWidth?: number;
  /** Placements per page: { [pageNumber]: { x, y } } */
  placements?: Record<number, { x: number; y: number }>;
}

export interface DocumentCreatePageData {
  csrfToken: string;
  signerOptions: DocumentSignerOption[];
  userTtdUrl: string; // e.g. /image/ttd_{nim}.png
}

// --- Detail ---

export interface DocumentDetail {
  uuid: string;
  title: string;
  originalFileName: string;
  activeVersion: number;
  status: string; // 'ACTIVE', 'REJECTED', etc.
  publicId: string;
  verificationToken: string;
  csrfToken: string;
  signers: DocumentDetailSigner[];
  versions: DocumentVersion[];
  auditTrail: DocumentAuditEntry[];
  canCountersign: boolean;
  countersignUrl?: string;
  downloadUrl?: string;
}

export interface DocumentDetailSigner {
  name: string;
  email: string;
  role: string; // 'Pembuat Dokumen' | 'Penerima TTD / Akses'
  status: string; // 'Belum TTD' | 'Sudah TTD (v2)' etc.
  signed: boolean;
  shareId?: number; // for revoking access
}

export interface DocumentVersion {
  version: number;
  action: string; // 'UPLOADED', 'COUNTERSIGNED'
  fileSize: string;
  fileSizeDiff?: string;
  hash: string;
  previousHash?: string;
  downloadUrl: string;
  previewUrl?: string;
}

export interface DocumentAuditEntry {
  timestamp: string;
  event: string;
  actor: string;
  newHash: string;
}

// --- Countersign ---

export interface DocumentCountersignData {
  uuid: string;
  title: string;
  pdfUrl: string; // inline preview URL
  csrfToken: string;
  userTtdUrl: string;
  formAction: string; // POST target
}

// --- PDF Placer ---

export interface PlacementData {
  pageNumber: number;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
}
