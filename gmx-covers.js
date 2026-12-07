/* sample cover loops on /studio/cover-art: a tile's video loads and plays only while it is on screen.
   tap or click a cover to pause or play it. with reduced motion on, nothing plays until tapped. */
(function () {
  var vids = [].slice.call(document.querySelectorAll('.cv video[data-src]'));
  if (!vids.length) return;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function load(v) {
    if (!v.getAttribute('src')) v.setAttribute('src', v.getAttribute('data-src'));
  }
  function play(v) {
    load(v);
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  vids.forEach(function (v) {
    v.dataset.off = calm ? '1' : '';
    v.addEventListener('click', function () {
      if (v.paused) { v.dataset.off = ''; play(v); } else { v.dataset.off = '1'; v.pause(); }
    });
  });
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting && !v.dataset.off) play(v);
      else if (!e.isIntersecting) v.pause();
    });
  }, { threshold: 0.35 });
  vids.forEach(function (v) { io.observe(v); });
})();
