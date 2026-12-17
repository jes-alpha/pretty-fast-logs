// Settings only: never log data. localStorage stays on this machine and is never sent anywhere.
const AUTO_FIX_KEY = 'pretty-fast-logs:auto-fix';

export function readAutoFix(): boolean {
  try {
    return localStorage.getItem(AUTO_FIX_KEY) === 'on';
  } catch {
    return false; // storage blocked (private mode, strict settings): use the default
  }
}

export function storeAutoFix(on: boolean) {
  try {
    localStorage.setItem(AUTO_FIX_KEY, on ? 'on' : 'off');
  } catch {
    // Not remembered, but everything still works.
  }
}
