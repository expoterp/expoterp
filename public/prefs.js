// Applies saved text-size / contrast preferences before first paint (no flash).
(function () {
  try {
    var f = localStorage.getItem('font') || '1';
    var c = localStorage.getItem('contrast') === '1';
    document.documentElement.setAttribute('data-font', f);
    if (c) document.documentElement.setAttribute('data-contrast', '1');
  } catch (e) {}
})();
