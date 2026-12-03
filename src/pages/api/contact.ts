/**
 * POST /api/contact (SRS FR-1). The only on-demand route on the site.
 * Accepts JSON (enhanced form) or form-encoded (no-JS) bodies; validates fields,
 * checks the honeypot and Turnstile token, then emails the message via Resend.
 */
import type { APIRoute } from 'astro';
import {
  CONTACT_DRY_RUN,
  CONTACT_FROM_EMAIL,
  CONTACT_TO_EMAIL,
  RESEND_API_KEY,
  TURNSTILE_SECRET_KEY,
} from 'astro:env/server';
import { site } from '../../config/site';
import {
  BUDGETS,
  STAGES,
  cleanChoice,
  normalise,
  validate,
  type ContactInput,
} from '../../lib/contact';

export const prerender = false;

/** Cloudflare's always-pass test secret, allowed only outside production. */
const TEST_TURNSTILE_SECRET = '1x0000000000000000000000000000000AA';
const isProduction = import.meta.env.PROD && !CONTACT_DRY_RUN;

type Result =
  { ok: true } | { ok: false; status: number; message: string; errors?: Record<string, string> };

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const type = request.headers.get('content-type') ?? '';
  if (type.includes('application/json')) {
    const body: unknown = await request.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  }
  if (type.includes('application/x-www-form-urlencoded') || type.includes('multipart/form-data')) {
    return Object.fromEntries(await request.formData());
  }
  return {};
}

async function verifyTurnstile(token: string, ip: string | null): Promise<boolean> {
  const secret = TURNSTILE_SECRET_KEY ?? (isProduction ? undefined : TEST_TURNSTILE_SECRET);
  if (!secret) throw new Error('TURNSTILE_SECRET_KEY is not set');
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(8000),
  });
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}

async function sendEmail(input: ContactInput): Promise<void> {
  const to = CONTACT_TO_EMAIL ?? site.email;
  const text = [
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Stage: ${cleanChoice(input.stage, STAGES)}`,
    `Budget: ${cleanChoice(input.budget, BUDGETS)}`,
    '',
    input.message,
  ].join('\n');

  if (CONTACT_DRY_RUN) {
    console.info('[contact] dry run, not sending:', { to, from: input.email });
    return;
  }
  if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY is not set');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: CONTACT_FROM_EMAIL,
      to: [to],
      reply_to: input.email,
      subject: `New enquiry from ${input.name}`,
      text,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}: ${await res.text()}`);
}

async function handle(request: Request, clientAddress: string | null): Promise<Result> {
  let raw: Record<string, unknown>;
  try {
    raw = await readBody(request);
  } catch {
    return { ok: false, status: 400, message: "That request couldn't be read. Please try again." };
  }
  const input = normalise(raw);

  // Bots fill every field. Pretend it worked so they don't adapt.
  if (input.company) return { ok: true };

  const errors = validate(input);
  if (Object.keys(errors).length) {
    return { ok: false, status: 422, message: 'Please fix the highlighted fields.', errors };
  }

  try {
    if (!(await verifyTurnstile(input.turnstileToken, clientAddress))) {
      return {
        ok: false,
        status: 403,
        message: "We couldn't confirm you're human. Please try again, or email me directly.",
      };
    }
    await sendEmail(input);
    return { ok: true };
  } catch (error) {
    console.error('[contact] failed:', error);
    return {
      ok: false,
      status: 502,
      message: `Sorry, the message didn't send. Please email ${site.email} instead.`,
    };
  }
}

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  let ip: string | null = forwarded ?? null;
  if (!ip) {
    try {
      ip = clientAddress;
    } catch {
      ip = null;
    }
  }
  const result = await handle(request, ip);
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');

  if (wantsJson) {
    return Response.json(result.ok ? { ok: true } : result, {
      status: result.ok ? 200 : result.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
  // No-JS form post: send the browser to a static result page.
  return redirect(result.ok ? '/contact/sent' : '/contact/error', 303);
};

export const ALL: APIRoute = () =>
  new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
