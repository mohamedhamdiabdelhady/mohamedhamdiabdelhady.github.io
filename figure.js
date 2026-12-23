// Figure 1: choosing a question highlights the part of the system it covers.
(function () {
  var fig = document.getElementById('figure');
  var cap = document.getElementById('cap');
  var all = document.getElementById('all');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.q button'));
  var legend = cap.textContent;

  function show(q) {
    fig.dataset.q = q;
    all.hidden = !q;
    cap.textContent = legend;
    fig.querySelectorAll('[data-k]').forEach(function (el) {
      el.classList.toggle('off', !!q && el.dataset.k.split(' ').indexOf(q) < 0);
    });
    buttons.forEach(function (b) {
      var on = b.dataset.q === q;
      b.setAttribute('aria-pressed', String(on));
      if (on) cap.textContent = 'Showing: ' + b.textContent;
    });
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      show(fig.dataset.q === b.dataset.q ? '' : b.dataset.q);
      // On a phone the figure is above the question, so bring it into view.
      if (fig.dataset.q && fig.getBoundingClientRect().top < -40) {
        var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        fig.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });
  all.addEventListener('click', function () { show(''); });
})();
