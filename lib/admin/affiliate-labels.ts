// Shared by the Affiliates and Users admin pages so both describe affiliate
// code verification with the same words. "Confirmed" here is not email
// confirmation: it means the "Referred by" code the user typed matched the
// code detected on install (Play Install Referrer or the iOS clipboard token).

export const AFFILIATE_CONFIRMED_LABEL = 'Confirmed';
export const AFFILIATE_CONFIRMED_HINT = 'Typed code matched the code detected at install.';

export const AFFILIATE_UNVERIFIED_LABEL = 'Code not verified';
export const AFFILIATE_UNVERIFIED_HINT =
  'User typed this code, but it did not match the code detected when they installed the app. Manual assignments are counted separately.';

export const AFFILIATE_MANUAL_LABEL = 'Manual';
export const AFFILIATE_MANUAL_HINT =
  'Assigned by an admin on the Users page. Not included in Signups, Confirmed, or Code not verified.';

export const USERS_AFFILIATE_PARAM = 'affiliate';
export const USERS_VERIFIED_PARAM = 'verified';
export const USERS_UNVERIFIED_PARAM_VALUE = 'no';

export function getUnverifiedUsersHref(affiliateCode: string): string {
  const params = new URLSearchParams({
    [USERS_AFFILIATE_PARAM]: affiliateCode,
    [USERS_VERIFIED_PARAM]: USERS_UNVERIFIED_PARAM_VALUE,
  });
  return `/admin/users?${params.toString()}`;
}
