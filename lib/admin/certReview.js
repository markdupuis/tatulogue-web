// Which verified artists wait for a certificate review on the admin Artists
// page. Since the tat-logue migrations 20261215222000_artist_cert_mark.sql
// and 20261215224000_verified_cert_review.sql only an admin's approval turns
// on an artist's "Bloodborne pathogen certified" line. A verified artist who
// adds or renews a certificate is left unmarked, the app's admins are
// alerted, and approving the artist again (set_artist_verification_status
// with 'verified') marks it. Plain JS so `npm test` can run it.

function hasPath(path) {
  return typeof path === 'string' && path.trim() !== '';
}

// The expiry is stored as a timestamp (midnight UTC of the day the artist
// picked); it has passed once that moment has come, as the database counts it.
function expired(certExpiresAt, now) {
  if (!certExpiresAt) return false;
  const at = Date.parse(certExpiresAt);
  if (Number.isNaN(at)) return false;
  return at <= now.getTime();
}

/**
 * True for a verified artist with a certificate on file that hasn't expired
 * and isn't marked: approving them again marks it. The same rule as the
 * app's Verification Review and the database's alert.
 */
export function needsCertificateReview(row, now = new Date()) {
  return (
    row.verification_status === 'verified' &&
    row.has_bloodborne_pathogen_cert !== true &&
    hasPath(row.certificate_doc) &&
    !expired(row.cert_expires_at, now)
  );
}

/**
 * What the Status column says about the certificate mark, or null for
 * artists who aren't verified (their application decides it).
 *   'certified'  the profile shows "Bloodborne pathogen certified"
 *   'review'     a certificate waits for an admin (needsCertificateReview)
 *   'expired'    the certificate on file has expired
 *   'none'       no certificate on file
 */
export function certificateState(row, now = new Date()) {
  if (row.verification_status !== 'verified') return null;
  if (row.has_bloodborne_pathogen_cert === true) return 'certified';
  if (!hasPath(row.certificate_doc)) return 'none';
  if (expired(row.cert_expires_at, now)) return 'expired';
  return 'review';
}

export const CERTIFICATE_STATE_LABELS = {
  certified: 'BBP certified',
  review: 'Certificate to review',
  expired: 'Certificate expired',
  none: 'No certificate',
};

const EXPIRY_FORMAT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

/**
 * The expiry date the artist typed for the certificate on file, so an admin
 * can check it against the file before approving: "Expires Mar 1, 2027",
 * "Expired Dec 1, 2026" or "No expiry date given". Null when no certificate
 * is on file. The date is a calendar day stored as midnight UTC, so it is
 * shown in UTC, as the artist picked it.
 */
export function certificateExpiryLabel(row, now = new Date()) {
  if (!hasPath(row.certificate_doc)) return null;
  if (!row.cert_expires_at) return 'No expiry date given';
  const at = Date.parse(row.cert_expires_at);
  if (Number.isNaN(at)) return 'No expiry date given';
  const day = EXPIRY_FORMAT.format(new Date(at));
  return expired(row.cert_expires_at, now) ? `Expired ${day}` : `Expires ${day}`;
}

/**
 * An admin who is also an artist can't approve their own certificate:
 * another admin does. The database ignores such an approval too (tat-logue
 * 20261215224000_verified_cert_review.sql).
 */
export function canApproveCertificateOf(row, adminId) {
  return !adminId || row.id !== adminId;
}
