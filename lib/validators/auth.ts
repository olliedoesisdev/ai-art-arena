import { z } from "zod";

export const emailSchema = z.email("Enter a valid email address").max(254);

// 72 bytes is bcrypt's input limit; anything longer is silently truncated.
export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer");

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password").max(72),
});

export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const usernameSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_-]{3,30}$/, "Use 3-30 letters, numbers, underscores or hyphens");

export const emailOtpTypeSchema = z.enum([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);
