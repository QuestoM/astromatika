// Some mobile browsers resize only the visual viewport when their keyboard opens.
function fitVisibleViewport() {
  const viewport = window.visualViewport;
  if (viewport && Math.abs(viewport.scale - 1) < 0.01) {
    document.documentElement.style.setProperty('--visible-height', viewport.height + 'px');
  } else {
    document.documentElement.style.removeProperty('--visible-height');
  }
}
window.visualViewport?.addEventListener('resize', fitVisibleViewport);
window.addEventListener('resize', fitVisibleViewport);
fitVisibleViewport();
