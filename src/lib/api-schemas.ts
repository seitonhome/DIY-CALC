import { z } from "zod";

// Codes look like XXXX-XXXX-XXXX-XXXX; accept a little slack for older formats.
const code = z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{4,40}$/);

export const PRIVACY_POLICY_VERSION = "2026-12-02";

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  // 72 = bcrypt's real limit
  password: z.string().min(8).max(72),
  code,
  dataConsent: z.literal(true),
  termsAccepted: z.literal(true),
  captchaToken: z.string().max(4096).optional(),
});

export const activateSchema = z.object({ code });
