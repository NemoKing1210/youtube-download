/**
 * Lightweight toasts in their own shadow root, so YouTube styles cannot
 * leak in and our styles cannot leak out.
 */

const STYLES = `
  :host {
    --yd-snack-bg: #0f0f0f;
    --yd-snack-fg: #ffffff;
    --yd-snack-code: rgba(255, 255, 255, 0.16);

    position: fixed;
    left: 24px;
    bottom: 24px;
    z-index: 2147483000;
    pointer-events: none;
    color-scheme: light;
  }
  :host([data-theme='dark']) {
    --yd-snack-bg: #f1f1f1;
    --yd-snack-fg: #0f0f0f;
    --yd-snack-code: rgba(0, 0, 0, 0.08);

    color-scheme: dark;
  }
  .stack {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  .toast {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 10px;
    max-width: min(400px, calc(100vw - 48px));
    padding: 12px 16px;
    border-radius: 8px;
    background: var(--yd-snack-bg);
    color: var(--yd-snack-fg);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    font: 400 14px/20px Roboto, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    opacity: 0;
    transform: translateY(8px) scale(0.98);
    transform-origin: bottom left;
    transition:
      opacity 180ms cubic-bezier(0.05, 0.7, 0.1, 1),
      transform 180ms cubic-bezier(0.05, 0.7, 0.1, 1);
    cursor: pointer;
  }
  .toast.is-visible { opacity: 1; transform: none; }
  .code {
    flex: none;
    padding: 2px 5px;
    border-radius: 4px;
    background: var(--yd-snack-code);
    font: 11px/1.4 ui-monospace, "Cascadia Code", Consolas, monospace;
    opacity: 0.75;
  }
  .message { min-width: 0; overflow-wrap: anywhere; }
  @media (prefers-reduced-motion: reduce) {
    .toast { transition: none; }
  }
`;

function isDarkTheme() {
  const html = document.documentElement;
  if (html.hasAttribute('dark')) return true;
  return Boolean(document.querySelector('ytd-app')?.hasAttribute('dark'));
}

let host = null;
let stack = null;

function ensureHost() {
  if (host?.isConnected) return;

  host = document.createElement('div');
  host.id = 'yd-toast-host';
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = STYLES;
  stack = document.createElement('div');
  stack.className = 'stack';
  stack.setAttribute('role', 'status');
  stack.setAttribute('aria-live', 'polite');
  root.append(style, stack);

  const parent = document.body || document.documentElement;
  parent.append(host);
}

export function show(message, { type = 'info', code, timeout = 4200 } = {}) {
  ensureHost();
  host.dataset.theme = isDarkTheme() ? 'dark' : 'light';

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  if (code) {
    const badge = document.createElement('span');
    badge.className = 'code';
    badge.textContent = code;
    toast.append(badge);
  }

  const text = document.createElement('span');
  text.className = 'message';
  text.textContent = String(message ?? '');
  toast.append(text);

  stack.append(toast);
  while (stack.children.length > 4) stack.firstElementChild.remove();

  let closed = false;
  let timer = 0;
  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 180);
  };
  timer = setTimeout(close, timeout);

  toast.addEventListener('click', close);
  requestAnimationFrame(() => toast.classList.add('is-visible'));

  return close;
}

export function hideAll() {
  if (!stack) return;
  for (const toast of [...stack.children]) toast.remove();
}
