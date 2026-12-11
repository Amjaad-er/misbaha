// One service worker at the site root (/misbaha/sw.js) serves both the landing page and app/.
// Each page passes the path to the root relative to itself.
export function registerServiceWorker(rootPath: './' | '../'): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${rootPath}sw.js`, { scope: rootPath }).catch(() => {
      /* offline support is a bonus; the page still works without it */
    });
  });
}
