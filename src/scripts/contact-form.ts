/**
 * Contact form enhancement (SRS FR-2): inline field errors, loading state, success
 * message without a reload. Without JS the form posts normally to /api/contact.
 */
type Errors = Partial<Record<'name' | 'email' | 'message', string>>;

declare global {
  interface Window {
    turnstile?: { reset: (el?: Element | string) => void };
  }
}

const form = document.querySelector<HTMLFormElement>('form[data-contact-form]');
const success = document.querySelector<HTMLElement>('[data-form-success]');

function showErrors(target: HTMLFormElement, errors: Errors) {
  for (const name of ['name', 'email', 'message'] as const) {
    const field = target.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null;
    const slot = document.getElementById(`${name}-error`);
    const message = errors[name] ?? '';
    if (slot) slot.textContent = message;
    field?.setAttribute('aria-invalid', message ? 'true' : 'false');
  }
  const first = (['name', 'email', 'message'] as const).find((n) => errors[n]);
  if (first) (target.elements.namedItem(first) as HTMLElement | null)?.focus();
}

function clientErrors(target: HTMLFormElement): Errors {
  const errors: Errors = {};
  const get = (n: string) => target.elements.namedItem(n) as HTMLInputElement | HTMLTextAreaElement;
  const name = get('name');
  const email = get('email');
  const message = get('message');
  if (!name.value.trim()) errors.name = 'Please enter your name.';
  if (!email.validity.valid || !email.value.trim())
    errors.email = 'Please enter a valid email address.';
  if (message.value.trim().length < 10) errors.message = 'Please write at least 10 characters.';
  return errors;
}

if (form && success) {
  const status = form.querySelector<HTMLElement>('[data-form-status]');
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const label = button?.textContent ?? 'Send message';

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!status || !button) return;
    status.textContent = '';

    const errors = clientErrors(form);
    showErrors(form, errors);
    if (Object.keys(errors).length) return;

    const data = Object.fromEntries(new FormData(form));
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.textContent = 'Sending…';

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, turnstileToken: data['cf-turnstile-response'] ?? '' }),
      });
      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        errors?: Errors;
        message?: string;
      };

      if (response.ok && result.ok) {
        form.hidden = true;
        success.hidden = false;
        success.focus();
        return;
      }
      if (result.errors) showErrors(form, result.errors);
      status.textContent = result.message ?? 'Something went wrong. Please try again, or email me.';
      window.turnstile?.reset(form.querySelector('.cf-turnstile') ?? undefined);
    } catch {
      status.textContent = "Couldn't reach the server. Check your connection and try again.";
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
      button.textContent = label;
    }
  });
}

export {};
