/** Maps an /api/register or /api/activate-license error code to an auth.errors message key. */
export function authErrorKey(code: string | undefined): string {
  switch (code) {
    case "email_taken": return "emailTaken";
    case "rate_limited": return "tooManyRequests";
    case "captcha_failed": return "captchaFailed";
    case "network_error": return "network";
    case "signup_failed": return "signupFailed";
    case "license_update_failed": return "licenseFailed";
    case "invalid_input":
    case "consent_required": return "genericError";
    default: return "invalidCode"; // invalid_code, expired, already used... from Seiton
  }
}
