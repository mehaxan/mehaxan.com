/** Contact form rules shared by the page (HTML attributes) and the API (validation). SRS FR-1. */

export const STAGES = ['Just an idea', 'Designs or prototype', 'Live product'] as const;
export const BUDGETS = ['Not sure yet', 'Under $5k', '$5k – $15k', '$15k – $30k', '$30k+'] as const;

export const LIMITS = {
  name: { min: 1, max: 100 },
  message: { min: 10, max: 5000 },
} as const;

export interface ContactInput {
  name: string;
  email: string;
  message: string;
  stage: string;
  budget: string;
  /** Honeypot. Humans never see or fill it. */
  company: string;
  turnstileToken: string;
}

export type FieldErrors = Partial<Record<'name' | 'email' | 'message', string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const str = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export function normalise(raw: Record<string, unknown>): ContactInput {
  return {
    name: str(raw['name']),
    email: str(raw['email']),
    message: str(raw['message']),
    stage: str(raw['stage']),
    budget: str(raw['budget']),
    company: str(raw['company']),
    turnstileToken: str(raw['turnstileToken'] ?? raw['cf-turnstile-response']),
  };
}

export function validate(input: ContactInput): FieldErrors {
  const errors: FieldErrors = {};
  if (input.name.length < LIMITS.name.min) errors.name = 'Please enter your name.';
  else if (input.name.length > LIMITS.name.max)
    errors.name = `Please keep your name under ${LIMITS.name.max} characters.`;

  if (!EMAIL.test(input.email) || input.email.length > 254)
    errors.email = 'Please enter a valid email address.';

  if (input.message.length < LIMITS.message.min)
    errors.message = `Please write at least ${LIMITS.message.min} characters.`;
  else if (input.message.length > LIMITS.message.max)
    errors.message = `Please keep it under ${LIMITS.message.max.toLocaleString('en-GB')} characters.`;

  return errors;
}

/** Unknown select values (e.g. from a crafted request) are dropped rather than echoed into the email. */
export function cleanChoice(value: string, allowed: readonly string[]): string {
  return allowed.includes(value) ? value : 'Not given';
}
