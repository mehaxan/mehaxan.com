/**
 * Cal.com inline booking (SRS FR-3). Loaded only on /contact.
 * The container starts with a plain "Book on Cal.com" link; it's hidden once the
 * calendar reports ready, and stays (with a failure note) if the embed can't load.
 */
type CalApi = ((...args: unknown[]) => void) & {
  loaded?: boolean;
  ns: Record<string, CalApi>;
  q: unknown[][];
};

declare global {
  interface Window {
    Cal?: CalApi;
  }
}

const EMBED_SRC = 'https://app.cal.com/embed/embed.js';
const NAMESPACE = 'intro';

const container = document.getElementById('cal-inline');
const statusText = container?.querySelector<HTMLElement>('[data-cal-status]');

function fail() {
  if (!container || container.classList.contains('ready') || !statusText) return;
  statusText.textContent = "The booking calendar didn't load.";
  // Drop Cal's own error frame so only the fallback link shows.
  container.querySelectorAll(':scope > :not(.cal-fallback)').forEach((el) => el.remove());
}

/** Cal.com's documented loader, as a module instead of an inline snippet (keeps the CSP strict). */
function loadCal(): CalApi {
  const push = (api: CalApi, args: unknown[]) => api.q.push(args);
  const cal = function (...args: unknown[]) {
    const self = window.Cal!;
    if (!self.loaded) {
      self.ns = {};
      self.q = self.q || [];
      const script = document.createElement('script');
      script.src = EMBED_SRC;
      script.async = true;
      script.onerror = fail;
      document.head.appendChild(script);
      self.loaded = true;
    }
    if (args[0] === 'init') {
      const api = function (...apiArgs: unknown[]) {
        push(api, apiArgs);
      } as CalApi;
      api.q = [];
      const namespace = args[1];
      if (typeof namespace === 'string') {
        self.ns[namespace] = self.ns[namespace] || api;
        push(self.ns[namespace], args);
        push(self, ['initNamespace', namespace]);
      } else {
        push(self, args);
      }
      return;
    }
    push(self, args);
  } as CalApi;
  cal.q = [];
  cal.ns = {};
  window.Cal = window.Cal || cal;
  return window.Cal;
}

if (container?.dataset.calLink) {
  const Cal = loadCal();
  Cal('init', NAMESPACE, { origin: 'https://app.cal.com' });
  const ns = Cal.ns[NAMESPACE]!;
  ns('inline', {
    elementOrSelector: '#cal-inline',
    calLink: container.dataset.calLink,
    config: { layout: 'month_view' },
  });
  ns('ui', {
    cssVarsPerTheme: { light: { 'cal-brand': '#1E4A37' } },
    hideEventTypeDetails: false,
    layout: 'month_view',
    theme: 'light',
  });
  ns('on', {
    action: 'linkReady',
    callback: () => container.classList.add('ready'),
  });
  ns('on', { action: 'linkFailed', callback: fail });
  window.setTimeout(fail, 15000);
}

export {};
