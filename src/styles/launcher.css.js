/**
 * Launcher styles are injected into the page itself (not a shadow root),
 * because the launcher must sit inside YouTube's own control bar.
 *
 * The action-bar button deliberately has no look of its own: YouTube's
 * `.ytSpecButtonShapeNext*` classes, copied from a native icon button, paint it
 * exactly like Share and Download. The rules below cover the player chrome and
 * floating fallbacks, plus a zero-specificity fallback for the action button in
 * case YouTube ever drops those classes.
 */

export const launcherStyles = `
  /* Player controls and the floating overlay fallback. */
  .yd-launcher:not(.yd-launcher--action) {
    position: relative;
    display: inline-flex !important;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 100%;
    min-height: 36px;
    padding: 0;
    border: 0;
    background: transparent;
    /* Player chrome is always the dark gradient, in both page themes. */
    color: #fff;
    opacity: 0.9;
    vertical-align: top;
    cursor: pointer;
    transition: opacity 0.1s ease, color 0.1s ease;
  }
  .yd-launcher:not(.yd-launcher--action):hover { opacity: 1; }
  .yd-launcher:not(.yd-launcher--action):focus-visible {
    outline: 2px solid #3ea6ff;
    outline-offset: 2px;
  }
  .yd-launcher:not(.yd-launcher--action) svg {
    width: 24px;
    height: 24px;
    display: block;
    pointer-events: none;
  }
  .yd-launcher:not(.yd-launcher--action)[data-yd-open='1'] { color: #3ea6ff; }
  .yd-launcher:not(.yd-launcher--action) :where(yt-touch-feedback-shape, yt-light-shape) {
    display: none;
  }

  /* Action bar: the button is wrapped like YouTube's own button renderer so
     the paper tooltip has the same parent a native button would have. */
  .yd-launcher-host {
    display: inline-block;
    flex: none;
    margin-left: 8px;
  }
  .yd-launcher-host > .yd-launcher {
    margin: 0;
  }

  /* Fallback only: zero specificity, so every YouTube rule that does exist
     wins. Values mirror the computed style of the native tonal icon button. */
  :where(.yd-launcher--action) {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    min-height: 0;
    margin: 0;
    padding: 0 16px;
    border: 0;
    border-radius: 20px;
    background: rgba(0, 0, 0, 0.05);
    color: #0f0f0f;
    font-size: 14px;
    line-height: 40px;
    opacity: 1;
    position: relative;
    cursor: pointer;
  }
  :where(.yd-launcher--action:hover) { background: rgba(0, 0, 0, 0.1); }
  :where(.yd-launcher--action:active) { background: rgba(0, 0, 0, 0.16); }
  :where(html[dark], ytd-app[dark]) :where(.yd-launcher--action) {
    background: rgba(255, 255, 255, 0.1);
    color: #f1f1f1;
  }
  :where(html[dark], ytd-app[dark]) :where(.yd-launcher--action:hover) {
    background: rgba(255, 255, 255, 0.2);
  }
  :where(html[dark], ytd-app[dark]) :where(.yd-launcher--action:active) {
    background: rgba(255, 255, 255, 0.26);
  }

  /* Last-resort overlay: both the action bar and the player controls are
     missing, so the button floats over the player itself. Kept inside the
     player element so it also survives fullscreen. The doubled class beats the
     generic .yd-launcher:not(...) rule above. */
  .yd-launcher.yd-launcher--overlay {
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 2147482001;
    width: 40px;
    height: 40px;
    min-height: 0;
    margin: 0;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.62);
    color: #ffffff;
    opacity: 1;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
    transition: background-color 0.12s ease, transform 0.12s ease;
  }
  .yd-launcher.yd-launcher--overlay:hover { background: rgba(0, 0, 0, 0.82); }
  .yd-launcher.yd-launcher--overlay:active { transform: scale(0.94); }

  #yd-shorts-launcher {
    position: fixed;
    z-index: 2147482000;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.62);
    color: #ffffff;
    cursor: pointer;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
    transition: background 0.12s ease, transform 0.12s ease;
  }
  #yd-shorts-launcher:hover { background: rgba(0, 0, 0, 0.82); }
  #yd-shorts-launcher:active { transform: scale(0.94); }
  #yd-shorts-launcher:focus-visible {
    outline: 2px solid #3ea6ff;
    outline-offset: 2px;
  }
  #yd-shorts-launcher svg { width: 22px; height: 22px; display: block; }

  #yd-shorts-launcher.yd-shorts-launcher--inline {
    position: static;
    width: 40px;
    height: 40px;
    background: rgba(255, 255, 255, 0.14);
    box-shadow: none;
    margin: 6px 0;
  }
  #yd-shorts-launcher.yd-shorts-launcher--inline:hover {
    background: rgba(255, 255, 255, 0.26);
  }

  @media (prefers-reduced-motion: reduce) {
    #yd-shorts-launcher { transition: none; }
    .yd-launcher--overlay { transition: none; }
  }
`;

const STYLE_ID = 'yd-launcher-style';

export function injectLauncherStyles() {
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = launcherStyles;
  (document.head || document.documentElement).append(style);
}
