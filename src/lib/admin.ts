/**
 * Second lock for /admin, on top of users_profile.role: the email must also be in
 * ADMIN_EMAILS (comma-separated, server env). Fails closed: if the variable is
 * missing, nobody gets in.
 */
export function isAllowedAdminEmail(email: string | null | undefined, list = process.env.ADMIN_EMAILS): boolean {
  if (!email || !list) return false;
  const allowed = list.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}
