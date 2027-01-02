/**
 * Runs in a frame page's head, before anything is drawn (D128): on a phone or
 * tablet, whether what shows over the photo is showing. Stepping from photo
 * to photo keeps it as it was; any other way in shows it for a moment first
 * (the page's script then fades it). Without it, it always shows.
 */
export const siteDetailsScript = `(function () {
  var kept = null;
  try {
    kept = sessionStorage.getItem('filmfile.details');
    sessionStorage.removeItem('filmfile.details');
  } catch (error) {
    // No storage here: every photo opens as if it were the first.
  }
  var state = kept === 'shown' || kept === 'hidden' ? kept : 'first';
  document.documentElement.setAttribute('data-details', state);
})();
`;
