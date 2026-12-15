// The admin Artists page lists verified artists who added or renewed a
// certificate since their approval, and "Approve certificate" approves them
// again, which marks them "Bloodborne pathogen certified" in the app (tat-logue
// migrations 20261215222000_artist_cert_mark.sql and
// 20261215224000_verified_cert_review.sql). Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  canApproveCertificateOf,
  certificateExpiryLabel,
  certificateState,
  needsCertificateReview,
  CERTIFICATE_STATE_LABELS,
} from '../lib/admin/certReview.js';

const NOW = new Date('2026-12-15T19:00:00Z');
const row = (over = {}) => ({
  verification_status: 'verified',
  certificate_doc: 'u1/verification/certificate_1_cert.pdf',
  cert_expires_at: null,
  has_bloodborne_pathogen_cert: false,
  ...over,
});
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('a verified, unmarked artist with a certificate on file waits for review', () => {
  assert.equal(needsCertificateReview(row(), NOW), true);
  assert.equal(needsCertificateReview(row({ cert_expires_at: '2027-06-01T00:00:00+00:00' }), NOW), true);
  assert.equal(certificateState(row(), NOW), 'review');
});

test('marked, missing, blank or expired certificates need no review', () => {
  assert.equal(needsCertificateReview(row({ has_bloodborne_pathogen_cert: true }), NOW), false);
  assert.equal(needsCertificateReview(row({ certificate_doc: null }), NOW), false);
  assert.equal(needsCertificateReview(row({ certificate_doc: '  ' }), NOW), false);
  // Stored as midnight UTC of the day: today's date has passed, tomorrow's hasn't.
  assert.equal(needsCertificateReview(row({ cert_expires_at: '2026-12-15T00:00:00+00:00' }), NOW), false);
  assert.equal(needsCertificateReview(row({ cert_expires_at: '2026-12-16T00:00:00+00:00' }), NOW), true);
  assert.equal(certificateState(row({ has_bloodborne_pathogen_cert: true }), NOW), 'certified');
  assert.equal(certificateState(row({ certificate_doc: '' }), NOW), 'none');
  assert.equal(certificateState(row({ cert_expires_at: '2026-12-01T00:00:00+00:00' }), NOW), 'expired');
});

test('pending and rejected artists are decided by their application, not this list', () => {
  for (const verification_status of ['pending', 'rejected']) {
    assert.equal(needsCertificateReview(row({ verification_status }), NOW), false);
    assert.equal(certificateState(row({ verification_status }), NOW), null);
  }
});

test('every state has a label, and the upload column is no longer the only sign', () => {
  assert.deepEqual(Object.keys(CERTIFICATE_STATE_LABELS).sort(), ['certified', 'expired', 'none', 'review']);
  assert.equal(CERTIFICATE_STATE_LABELS.certified, 'BBP certified');
});

test('the Artists page reads the mark, the certificate and its date', () => {
  const queries = read('../lib/admin/queries.ts');
  const fetchArtists = queries.slice(queries.indexOf('export async function fetchArtists'), queries.indexOf('export async function fetchArtistDocPaths'));
  for (const column of ['certificate_doc', 'cert_expires_at', 'has_bloodborne_pathogen_cert']) {
    assert.match(fetchArtists, new RegExp(`select\\([^)]*${column}`), column);
  }
});

test('the Artists page approves a verified artist again from the certificate list', () => {
  const page = read('../app/admin/artists/page.tsx');
  assert.match(page, /'certificate'/, 'a Certificate review filter');
  const button = page.slice(page.indexOf('{needsCertificateReview(a) && canApproveCertificateOf(a, adminId) && ('), page.indexOf('Approve certificate\n'));
  assert.match(button, /onClick=\{\(\) => decide\(a, 'verified'\)\}/, 'Approve certificate approves the artist again');
  assert.doesNotMatch(button, /'rejected'/);
});

test('the admin sees the expiry date the artist typed, as the calendar day they picked', () => {
  assert.equal(certificateExpiryLabel(row({ cert_expires_at: '2027-03-01T00:00:00+00:00' }), NOW), 'Expires Mar 1, 2027');
  assert.equal(certificateExpiryLabel(row({ cert_expires_at: '2026-12-01T00:00:00+00:00' }), NOW), 'Expired Dec 1, 2026');
  assert.equal(certificateExpiryLabel(row(), NOW), 'No expiry date given');
  assert.equal(certificateExpiryLabel(row({ certificate_doc: null, cert_expires_at: '2027-03-01T00:00:00+00:00' }), NOW), null);
});

test('the Artists page shows the expiry date in the Status column and beside the certificate', () => {
  const page = read('../app/admin/artists/page.tsx');
  const status = page.slice(page.indexOf('const cert = certificateState(a);'), page.indexOf('</td>', page.indexOf('const cert = certificateState(a);')));
  assert.match(status, /certificateExpiryLabel\(a\)/, 'Status column');
  const docs = page.slice(page.indexOf('Documents:'));
  assert.match(docs, /BBP Cert: \{certificateExpiryLabel\(a\)\}/, 'beside the documents');
});

test('nobody approves their own certificate', () => {
  assert.equal(canApproveCertificateOf({ ...row(), id: 'artist-1' }, 'admin-1'), true);
  assert.equal(canApproveCertificateOf({ ...row(), id: 'admin-1' }, 'admin-1'), false);
  const page = read('../app/admin/artists/page.tsx');
  const button = page.slice(page.indexOf('{needsCertificateReview(a) && canApproveCertificateOf(a, adminId) && ('), page.indexOf('Approve certificate\n'));
  assert.match(button, /onClick=\{\(\) => decide\(a, 'verified'\)\}/, 'the button sits behind the own-row rule');
  assert.match(page, /needsCertificateReview\(a\) && !canApproveCertificateOf\(a, adminId\) && \(\s*<span[^>]*>Your own certificate: another admin approves it</, 'own row says why');
  // The page's own copy of the mark after an approval follows the database.
  assert.match(page, /status === 'verified' &&\s*canApproveCertificateOf\(a, adminId\) &&/, 'own approval leaves the mark off');
});
