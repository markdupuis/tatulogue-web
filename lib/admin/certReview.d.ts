export interface CertificateFields {
  id?: string;
  verification_status: 'pending' | 'verified' | 'rejected';
  certificate_doc: string | null;
  cert_expires_at: string | null;
  has_bloodborne_pathogen_cert: boolean;
}

export type CertificateState = 'certified' | 'review' | 'expired' | 'none';

export function needsCertificateReview(row: CertificateFields, now?: Date): boolean;
export function certificateState(row: CertificateFields, now?: Date): CertificateState | null;
export const CERTIFICATE_STATE_LABELS: Record<CertificateState, string>;
export function certificateExpiryLabel(row: CertificateFields, now?: Date): string | null;
export function canApproveCertificateOf(row: CertificateFields, adminId: string | null): boolean;
