/**
 * A frame's page (D105): a few lines of plain JavaScript, no dependencies.
 * Every link works without it; it adds the arrow keys and Esc, scrolls the
 * filmstrip to the frame shown and, on a phone or tablet (D128), swiping and
 * showing or hiding what's over the photo with a tap.
 */
export const siteScript = `(function () {
  var root = document.documentElement;
  var touch = window.matchMedia('(hover: none) and (pointer: coarse)');

  function follow(selector) {
    var link = document.querySelector(selector);
    if (link) link.click();
  }

  // The next photo's page finds these as they are here: showing only if a tap
  // (or reaching one) had shown them.
  function keepDetails() {
    try {
      sessionStorage.setItem(
        'filmfile.details',
        root.getAttribute('data-details') === 'shown' ? 'shown' : 'hidden',
      );
    } catch (error) {
      // Not kept: the next photo opens as if it were the first.
    }
  }

  document.querySelectorAll('.step').forEach(function (link) {
    link.addEventListener('click', keepDetails);
  });

  document.addEventListener('keydown', function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft') follow('.step.previous');
    if (event.key === 'ArrowRight') follow('.step.next');
    if (event.key === 'Escape') follow('.frame-bar .back');
  });

  function details(state) {
    window.clearTimeout(first);
    root.setAttribute('data-details', state);
  }

  // Shown for a moment when the photo is opened, then faded.
  var first = window.setTimeout(function () {
    if (root.getAttribute('data-details') === 'first') details('hidden');
  }, 2000);

  // Touching, scrolling or reaching what's over the photo keeps it showing.
  document
    .querySelectorAll('.frame-bar, .frame-info, .step')
    .forEach(function (over) {
      ['pointerdown', 'scroll', 'focusin'].forEach(function (kind) {
        over.addEventListener(kind, function () {
          details('shown');
        });
      });
    });

  var stage = document.querySelector('.frame-stage');
  if (stage) {
    stage.addEventListener('click', function (event) {
      if (!touch.matches || event.target.closest('a, .frame-info')) return;
      if (document.activeElement) document.activeElement.blur();
      details(
        root.getAttribute('data-details') === 'hidden' ? 'shown' : 'hidden',
      );
    });

    // One finger, mostly sideways, and not while zoomed in: two fingers zoom,
    // and then one moves around the photo.
    var start = null;
    stage.addEventListener('touchstart', function (event) {
      var zoomed = window.visualViewport && window.visualViewport.scale > 1.01;
      start =
        event.touches.length === 1 && !zoomed
          ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
          : null;
    });
    stage.addEventListener('touchend', function (event) {
      if (start === null) return;
      var x = event.changedTouches[0].clientX - start.x;
      var y = event.changedTouches[0].clientY - start.y;
      start = null;
      if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y)) {
        follow(x < 0 ? '.step.next' : '.step.previous');
      }
    });
  }

  // The frame shown in the middle of the filmstrip: sideways only, so opening
  // a frame never scrolls the page itself.
  var strip = document.querySelector('.filmstrip');
  var current = strip && strip.querySelector('[aria-current="page"]');
  if (current) {
    var box = strip.getBoundingClientRect();
    var shown = current.getBoundingClientRect();
    strip.scrollLeft += shown.left - box.left - (box.width - shown.width) / 2;
  }
})();
`;
