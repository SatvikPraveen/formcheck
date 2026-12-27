/**
 * Nothing leaves this device. The pose runtime (MediaPipe Tasks) contains a
 * usage logger that posts performance metrics to a Google endpoint every 60
 * seconds, and offers no option to turn it off. The page's Content Security
 * Policy already forbids every connection to another origin. This guard is
 * the second lock: it refuses such a request in the app's own code, before
 * the browser is even asked, and keeps a count so the refusal can be checked.
 */

/** Whether a request to `url`, made from a page at `base`, stays on the page's own origin (or is local data). */
export function staysOnOrigin(url: string, base: string): boolean {
  let target: URL;
  try {
    target = new URL(url, base);
  } catch {
    return false; // an address that cannot be parsed is not sent
  }
  if (target.protocol === 'blob:' || target.protocol === 'data:') return true;
  return target.origin === new URL(base).origin;
}

/** Hosts a request was refused for, with how many times. Exposed for the privacy test and for anyone checking. */
export const refused = new Map<string, number>();

function note(url: string): void {
  let host = url;
  try {
    host = new URL(url, location.href).host;
  } catch { /* keep the raw string */ }
  refused.set(host, (refused.get(host) ?? 0) + 1);
}

const addressOf = (input: RequestInfo | URL): string =>
  typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

/** Wraps every way a script can open a connection: fetch, XMLHttpRequest, sendBeacon, WebSocket and EventSource. */
export function installNetworkGuard(): void {
  const base = location.href;
  const allowed = (url: string): boolean => {
    if (staysOnOrigin(url, base)) return true;
    note(url);
    return false;
  };

  const realFetch = window.fetch.bind(window);
  window.fetch = (input, init) =>
    allowed(addressOf(input)) ? realFetch(input, init) : Promise.reject(new TypeError('Refused: this app sends nothing to other origins.'));

  const realOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, method: string, url: string | URL, ...rest: unknown[]): void {
    if (!allowed(String(url))) throw new DOMException('Refused: this app sends nothing to other origins.', 'SecurityError');
    (realOpen as (...a: unknown[]) => void).call(this, method, url, ...rest);
  } as typeof XMLHttpRequest.prototype.open;

  if (navigator.sendBeacon) {
    const realBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url, data) => (allowed(String(url)) ? realBeacon(url, data) : false);
  }

  for (const name of ['WebSocket', 'EventSource'] as const) {
    const Real = window[name] as unknown as new (url: string | URL, ...rest: unknown[]) => object;
    if (!Real) continue;
    // Vite's dev server reloads over a WebSocket on the page's own host, which passes the origin test below.
    const sameHost = (url: string): boolean => {
      try {
        return new URL(url, base).host === new URL(base).host;
      } catch {
        return false;
      }
    };
    (window as unknown as Record<string, unknown>)[name] = new Proxy(Real, {
      construct(target, args: [string | URL, ...unknown[]]) {
        const url = String(args[0]);
        if (!sameHost(url)) {
          note(url);
          throw new DOMException('Refused: this app sends nothing to other origins.', 'SecurityError');
        }
        return new target(...args);
      },
    });
  }

  (window as unknown as { __formcheckRefused: Map<string, number> }).__formcheckRefused = refused;
}
