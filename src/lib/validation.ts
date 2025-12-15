import { z } from 'zod';

/**
 * Validation schemas for form inputs
 */

// Email validation schema
export const emailSchema = z
  .string()
  .min(1, 'Email is required')
  .email('Please enter a valid email address')
  .toLowerCase()
  .trim();

// Password validation schema with strength requirements
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

// Auth form schema
export const authSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

// Person name validation
export const personNameSchema = z
  .string()
  .min(1, 'Name is required')
  .max(100, 'Name must be less than 100 characters')
  .trim();

// Date validation (must be a valid date string)
export const dateSchema = z
  .string()
  .min(1, 'Date is required')
  .refine(
    (date) => {
      const d = new Date(date);
      return !isNaN(d.getTime());
    },
    { message: 'Please enter a valid date' }
  )
  .refine(
    (date) => {
      const d = new Date(date);
      const today = new Date();
      today.setHours(23, 59, 59, 999); // End of today
      return d <= today;
    },
    { message: 'Date cannot be in the future' }
  )
  .refine(
    (date) => {
      const d = new Date(date);
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
      return d >= oneYearAgo;
    },
    { message: 'Date cannot be more than 1 year ago' }
  );

// Cycle length validation (21-35 days)
export const cycleLengthSchema = z
  .number()
  .int('Cycle length must be a whole number')
  .min(21, 'Cycle length must be at least 21 days')
  .max(35, 'Cycle length must be at most 35 days');

// Period length validation (1-14 days)
export const periodLengthSchema = z
  .number()
  .int('Period length must be a whole number')
  .min(1, 'Period length must be at least 1 day')
  .max(14, 'Period length must be at most 14 days');

// Add person form schema
export const addPersonSchema = z.object({
  name: personNameSchema,
  last_period_date: dateSchema,
  cycle_length: cycleLengthSchema.default(28),
  period_length: periodLengthSchema.default(5),
  birth_year: z.number().int().min(1900).max(new Date().getFullYear()).nullable().optional(),
  notes: z.string().max(1000, 'Notes must be less than 1000 characters').nullable().optional(),
});

// Edit person form schema
export const editPersonSchema = z.object({
  last_period_date: dateSchema,
  cycle_length: cycleLengthSchema,
  period_length: periodLengthSchema,
});

// Type exports for TypeScript
export type AuthFormData = z.infer<typeof authSchema>;
export type AddPersonFormData = z.infer<typeof addPersonSchema>;
export type EditPersonFormData = z.infer<typeof editPersonSchema>;

/**
 * Calculate password strength score (0-4)
 * @param password - Password to evaluate
 * @returns Strength score from 0 (weak) to 4 (very strong)
 */
export function calculatePasswordStrength(password: string): number {
  let strength = 0;
  
  if (password.length >= 8) strength++;
  if (password.length >= 12) strength++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[^A-Za-z0-9]/.test(password)) strength++;
  
  return Math.min(strength, 4);
}

/**
 * Get password strength label
 * @param strength - Strength score (0-4)
 * @returns Human-readable strength label
 */
export function getPasswordStrengthLabel(strength: number): { label: string; color: string } {
  if (strength <= 1) return { label: 'Weak', color: 'text-destructive' };
  if (strength === 2) return { label: 'Fair', color: 'text-orange-500' };
  if (strength === 3) return { label: 'Good', color: 'text-yellow-500' };
  return { label: 'Strong', color: 'text-green-500' };
}

