/**
 * Styles for the download menu.
 *
 * The menu follows YouTube's own surfaces (12px popup, 8px row highlight,
 * 24px icons, Roboto, #065fd4/#3ea6ff accent) so it reads as a native
 * YouTube popup in both themes. Animations are short and placement-aware.
 */

export const menuStyles = `
  :host {
    --yd-surface: #ffffff;
    --yd-text: #0f0f0f;
    --yd-muted: #606060;
    --yd-hover: rgba(0, 0, 0, 0.05);
    --yd-press: rgba(0, 0, 0, 0.1);
    --yd-border: rgba(0, 0, 0, 0.1);
    --yd-divider: rgba(0, 0, 0, 0.1);
    --yd-accent: #065fd4;
    --yd-accent-soft: rgba(6, 95, 212, 0.1);
    --yd-track: rgba(0, 0, 0, 0.08);
    --yd-success: #2ba640;
    --yd-danger: #c00;
    --yd-shadow: 0 24px 48px rgba(0, 0, 0, 0.16), 0 2px 8px rgba(0, 0, 0, 0.1);
    --yd-pop-shadow: 0 12px 28px rgba(0, 0, 0, 0.18), 0 2px 6px rgba(0, 0, 0, 0.08);
    --yd-ease: cubic-bezier(0.05, 0.7, 0.1, 1);
    --yd-ease-out: cubic-bezier(0.4, 0, 0.2, 1);

    position: fixed;
    top: 0;
    left: 0;
    z-index: 2147483001;
    color-scheme: light;
  }

  :host([data-theme='dark']) {
    --yd-surface: #282828;
    --yd-text: #f1f1f1;
    --yd-muted: #aaaaaa;
    --yd-hover: rgba(255, 255, 255, 0.1);
    --yd-press: rgba(255, 255, 255, 0.16);
    --yd-border: rgba(255, 255, 255, 0.14);
    --yd-divider: rgba(255, 255, 255, 0.14);
    --yd-accent: #3ea6ff;
    --yd-accent-soft: rgba(62, 166, 255, 0.14);
    --yd-track: rgba(255, 255, 255, 0.16);
    --yd-success: #3ba55d;
    --yd-danger: #ff6b6b;
    --yd-shadow: 0 24px 48px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.35);
    --yd-pop-shadow: 0 12px 28px rgba(0, 0, 0, 0.55), 0 2px 6px rgba(0, 0, 0, 0.35);
    color-scheme: dark;
  }

  * { box-sizing: border-box; }

  .menu {
    width: 320px;
    max-width: calc(100vw - 24px);
    max-height: min(74vh, 600px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 12px;
    background: var(--yd-surface);
    color: var(--yd-text);
    box-shadow: var(--yd-shadow);
    font: 400 14px/20px Roboto, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    visibility: hidden;
    opacity: 0;
    transform: translateY(6px) scale(0.98);
    transform-origin: bottom right;
    transition:
      opacity 160ms var(--yd-ease),
      transform 160ms var(--yd-ease),
      visibility 0s linear 160ms;
  }
  .menu.is-open {
    visibility: visible;
    opacity: 1;
    transform: none;
    transition:
      opacity 160ms var(--yd-ease),
      transform 160ms var(--yd-ease);
  }
  .menu.is-closing {
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
    transition:
      opacity 110ms ease-in,
      transform 110ms ease-in,
      visibility 0s linear 110ms;
  }

  :host([data-placement='below']) .menu { transform-origin: top right; }
  :host([data-placement='below']) .menu:not(.is-open) {
    transform: translateY(-6px) scale(0.98);
  }
  :host([data-placement='left']) .menu { transform-origin: center right; }
  :host([data-placement='left']) .menu:not(.is-open) {
    transform: translateX(6px) scale(0.98);
  }

  .menu-head {
    flex: none;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 10px 8px 8px 16px;
  }
  .head-text {
    flex: 1;
    min-width: 0;
    padding: 2px 0;
  }
  .head-title {
    font-size: 16px;
    font-weight: 500;
    line-height: 22px;
  }
  .head-sub {
    margin-top: 1px;
    font-size: 12px;
    line-height: 16px;
    color: var(--yd-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .icon-btn {
    flex: none;
    width: 40px;
    height: 40px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--yd-text);
    cursor: pointer;
    transition: background-color 120ms ease;
  }
  .icon-btn:hover { background: var(--yd-hover); }
  .icon-btn:active { background: var(--yd-press); }
  .icon-btn svg { width: 24px; height: 24px; }

  .menu-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 2px 0 6px;
    scrollbar-width: thin;
    scrollbar-color: var(--yd-border) transparent;
  }
  .menu-body::-webkit-scrollbar { width: 8px; }
  .menu-body::-webkit-scrollbar-thumb {
    background: var(--yd-border);
    border-radius: 8px;
  }
  .menu-body::-webkit-scrollbar-track { background: transparent; }

  .section {
    padding: 2px 0;
    animation: yd-rise 200ms var(--yd-ease) both;
    animation-delay: calc(var(--yd-i, 0) * 40ms);
  }
  .section + .section {
    margin-top: 4px;
    padding-top: 6px;
    border-top: 1px solid var(--yd-divider);
  }
  .section-title {
    padding: 8px 16px 4px;
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.01em;
    color: var(--yd-muted);
  }
  .section-items { padding: 0 8px 4px; }

  .item {
    display: flex;
    align-items: center;
    gap: 2px;
    border-radius: 8px;
    transition: background-color 120ms ease;
  }
  .item:hover { background: var(--yd-hover); }
  .item.is-disabled:hover { background: transparent; }

  .item-main {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 16px;
    min-height: 48px;
    padding: 8px;
    border: 0;
    border-radius: inherit;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .item-main:disabled {
    cursor: default;
    opacity: 0.45;
  }

  .item-icon {
    flex: none;
    width: 24px;
    height: 24px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--yd-muted);
    transition: color 120ms ease;
  }
  .item-icon svg { width: 24px; height: 24px; }
  .item:not(.is-disabled) .item-main:hover .item-icon { color: var(--yd-text); }

  .item-text { flex: 1; min-width: 0; }
  .item-label {
    display: block;
    font-size: 14px;
    line-height: 20px;
    font-weight: 400;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .item-hint {
    display: block;
    margin-top: 1px;
    font-size: 12px;
    line-height: 16px;
    color: var(--yd-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .item.is-disabled .item-hint { white-space: normal; }

  .item-side {
    flex: none;
    width: 40px;
    height: 40px;
    margin-right: 2px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--yd-muted);
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease;
  }
  .item-side:hover { background: var(--yd-hover); color: var(--yd-text); }
  .item-side:active { background: var(--yd-press); }
  .item-side:disabled { cursor: default; opacity: 0.4; background: transparent; }
  .item-side svg { width: 20px; height: 20px; }

  .item.is-running {
    gap: 14px;
    padding: 10px 6px 10px 8px;
    background: var(--yd-accent-soft);
    animation: yd-row-in 200ms var(--yd-ease) both;
  }
  .item.is-running:hover { background: var(--yd-accent-soft); }
  .item.is-running .item-icon { color: var(--yd-accent); }
  .item-status {
    display: block;
    margin-top: 1px;
    font-size: 12px;
    line-height: 16px;
    font-variant-numeric: tabular-nums;
    color: var(--yd-muted);
  }
  .item.is-running .item-status { color: var(--yd-accent); }

  .progress {
    height: 3px;
    margin-top: 8px;
    border-radius: 999px;
    overflow: hidden;
    background: var(--yd-track);
  }
  .progress-fill {
    height: 100%;
    width: 0;
    border-radius: inherit;
    background: var(--yd-accent);
    transition: width 220ms var(--yd-ease-out);
  }
  .item.is-done .progress-fill { background: var(--yd-success); }

  .state {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 20px 16px;
    color: var(--yd-muted);
    font-size: 14px;
    line-height: 20px;
  }
  .state .spin {
    flex: none;
    width: 20px;
    height: 20px;
    animation: yd-spin 0.9s linear infinite;
  }
  .state svg { flex: none; width: 20px; height: 20px; }
  .state--error { color: var(--yd-danger); }
  .state-text { flex: 1; min-width: 0; }
  .state-retry {
    flex: none;
    height: 36px;
    padding: 0 16px;
    border: 0;
    border-radius: 18px;
    background: transparent;
    color: var(--yd-accent);
    font: 500 14px/36px Roboto, Arial, sans-serif;
    cursor: pointer;
    transition: background-color 120ms ease;
  }
  .state-retry:hover { background: var(--yd-accent-soft); }

  @keyframes yd-spin { to { transform: rotate(360deg); } }
  @keyframes yd-rise {
    from { opacity: 0; transform: translateY(4px); }
    to { opacity: 1; transform: none; }
  }
  @keyframes yd-row-in {
    from { opacity: 0.6; transform: scale(0.99); }
    to { opacity: 1; transform: none; }
  }

  .menu-foot {
    flex: none;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 8px;
    border-top: 1px solid var(--yd-divider);
  }
  .foot-btn {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    height: 40px;
    padding: 0 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--yd-text);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
    transition: background-color 120ms ease;
  }
  .foot-btn:hover { background: var(--yd-hover); }
  .foot-btn:active { background: var(--yd-press); }
  .foot-btn svg { width: 24px; height: 24px; color: var(--yd-muted); }
  .foot-version {
    margin-left: auto;
    padding-right: 8px;
    font-size: 11px;
    color: var(--yd-muted);
    opacity: 0.8;
  }

  .settings { padding: 6px 16px 16px; }
  .set-group + .set-group { margin-top: 20px; }
  .set-label {
    margin-bottom: 8px;
    font-size: 14px;
    line-height: 20px;
    font-weight: 500;
    color: var(--yd-text);
  }
  .segmented { display: flex; gap: 8px; }
  .seg-btn {
    flex: 1;
    height: 32px;
    padding: 0 12px;
    border: 1px solid var(--yd-border);
    border-radius: 8px;
    background: transparent;
    color: var(--yd-text);
    font: 500 14px/30px Roboto, Arial, sans-serif;
    cursor: pointer;
    transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
  }
  .seg-btn:hover { background: var(--yd-hover); }
  .seg-btn:active { background: var(--yd-press); }
  .seg-btn[aria-pressed='true'] {
    border-color: var(--yd-text);
    background: var(--yd-text);
    color: var(--yd-surface);
  }

  .select { position: relative; }
  .select-trigger {
    width: 100%;
    height: 44px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 12px 0 14px;
    border: 1px solid var(--yd-border);
    border-radius: 10px;
    background: var(--yd-surface);
    color: var(--yd-text);
    font: 500 14px/20px Roboto, Arial, sans-serif;
    text-align: left;
    cursor: pointer;
    transition:
      background-color 120ms ease,
      border-color 120ms ease,
      box-shadow 120ms ease;
  }
  .select-trigger:hover { background: var(--yd-hover); }
  .select-trigger:active { background: var(--yd-press); }
  .select.is-open .select-trigger {
    border-color: var(--yd-accent);
    box-shadow: 0 0 0 3px var(--yd-accent-soft);
  }
  .select-icon {
    flex: none;
    display: inline-flex;
    color: var(--yd-muted);
  }
  .select-icon svg { width: 20px; height: 20px; }
  .select-value {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .select-chevron {
    flex: none;
    display: inline-flex;
    color: var(--yd-muted);
    transition: transform 160ms var(--yd-ease);
  }
  .select-chevron svg { width: 20px; height: 20px; }
  .select.is-open .select-chevron { transform: rotate(180deg); }

  .select-menu {
    position: fixed;
    z-index: 5;
    top: 0;
    left: 0;
    width: 100%;
    max-height: 264px;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 6px;
    border: 1px solid var(--yd-border);
    border-radius: 10px;
    background: var(--yd-surface);
    box-shadow: var(--yd-pop-shadow);
    animation: yd-select-in 140ms var(--yd-ease) both;
    scrollbar-width: thin;
    scrollbar-color: var(--yd-border) transparent;
  }
  .select-menu::-webkit-scrollbar { width: 8px; }
  .select-menu::-webkit-scrollbar-thumb {
    background: var(--yd-border);
    border-radius: 8px;
  }
  .select-menu::-webkit-scrollbar-track { background: transparent; }

  .select-option {
    width: 100%;
    min-height: 38px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 10px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--yd-text);
    font: 400 14px/20px Roboto, Arial, sans-serif;
    text-align: left;
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease;
  }
  .select-option:hover { background: var(--yd-hover); }
  .select-option:active { background: var(--yd-press); }
  .select-option[aria-selected='true'] {
    background: var(--yd-accent-soft);
    color: var(--yd-accent);
    font-weight: 500;
  }
  .select-option-label {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .select-check {
    flex: none;
    width: 18px;
    height: 18px;
    display: inline-flex;
    color: var(--yd-accent);
  }
  .select-check svg { width: 18px; height: 18px; }

  @keyframes yd-select-in {
    from { opacity: 0; transform: translateY(-4px) scale(0.99); }
    to { opacity: 1; transform: none; }
  }

  .reset-btn {
    width: 100%;
    height: 36px;
    margin-top: 22px;
    padding: 0 16px;
    border: 0;
    border-radius: 18px;
    background: transparent;
    color: var(--yd-accent);
    font: 500 14px/36px Roboto, Arial, sans-serif;
    cursor: pointer;
    transition: background-color 120ms ease;
  }
  .reset-btn:hover { background: var(--yd-accent-soft); }
  .logs-btn { margin-top: 2px; color: var(--yd-muted); }
  .logs-btn:hover { color: var(--yd-accent); }

  .icon-btn:focus-visible,
  .item-main:focus-visible,
  .item-side:focus-visible,
  .seg-btn:focus-visible,
  .select-trigger:focus-visible,
  .select-option:focus-visible,
  .foot-btn:focus-visible,
  .reset-btn:focus-visible,
  .state-retry:focus-visible {
    outline: 2px solid var(--yd-accent);
    outline-offset: -2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .menu,
    .menu.is-open,
    .menu.is-closing { transition: none; }
    .section,
    .item.is-running { animation: none; }
    .progress-fill { transition: none; }
    .select-menu { animation: none; }
    .select-chevron { transition: none; }
    .state .spin { animation-duration: 2s; }
  }
`;
