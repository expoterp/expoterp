(function () {
  var root = document.documentElement;
  document.querySelectorAll('[data-font]').forEach(function (b) {
    if (b.tagName !== 'BUTTON') return;
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-font');
      root.setAttribute('data-font', v);
      try { localStorage.setItem('font', v); } catch (e) {}
    });
  });
  var cb = document.querySelector('[data-contrast]');
  if (cb) {
    cb.setAttribute('aria-pressed', root.getAttribute('data-contrast') === '1' ? 'true' : 'false');
    cb.addEventListener('click', function () {
      var on = root.getAttribute('data-contrast') !== '1';
      if (on) root.setAttribute('data-contrast', '1'); else root.removeAttribute('data-contrast');
      cb.setAttribute('aria-pressed', on ? 'true' : 'false');
      try { localStorage.setItem('contrast', on ? '1' : '0'); } catch (e) {}
    });
  }
  // Show the company-name field only for employers on the registration form.
  var emp = document.querySelector('[data-show-for="employer"]');
  if (emp) {
    var sync = function () {
      var r = document.querySelector('input[name="role"]:checked');
      var show = r && r.value === 'employer';
      emp.hidden = !show;
      var input = emp.querySelector('input');
      if (input) input.required = show;
    };
    document.querySelectorAll('input[name="role"]').forEach(function (r) { r.addEventListener('change', sync); });
    sync();
  }
})();
