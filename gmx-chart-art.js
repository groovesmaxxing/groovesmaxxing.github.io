/* cover art on the chart pages (2026-12-16, G-MO: pictures everywhere). friday, dj-support and picks were rows
   of names. each row gets its record's cover, from the list the site build keeps (chart-art.json: spotify track
   id to cover). a row with no cover yet stays as it was. the covers load only as they scroll into view. */
(function(){
  if(!window.fetch)return;
  var fri=document.querySelectorAll('article.week .row'),
      dj=document.querySelectorAll('.wrap>.ev'),
      pk=document.querySelectorAll('.pks tbody tr');
  if(!fri.length&&!dj.length&&!pk.length)return;
  var CDN='https://i.scdn.co/image/';
  function tid(a){var m=/open\.spotify\.com\/track\/([A-Za-z0-9]{22})/.exec(a?a.getAttribute('href')||'':'');return m?m[1]:''}
  function norm(x){
    x=String(x||'');
    try{x=x.normalize('NFKD')}catch(e){}
    return x.replace(/[^\x00-\x7f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/^ +| +$/g,'');
  }
  function img(h,cls,gone){
    var im=new Image();
    im.className=cls;im.alt='';im.loading='lazy';im.decoding='async';im.width=300;im.height=300;
    im.onerror=function(){if(im.parentNode)im.parentNode.removeChild(im);if(gone)gone()};
    im.src=CDN+h;
    return im;
  }
  var st=document.createElement('style');
  st.textContent='article.week .row.pic{align-items:center}'
    +'article.week .row.pic .d{display:flex;flex-direction:column;align-items:flex-start;gap:5px}'
    +'article.week .row.pic img.cv{width:48px;height:48px;border-radius:6px;object-fit:cover;background:#16161a;display:block}'
    +'.wrap>.ev.pic{position:relative;padding-left:112px;min-height:112px}'
    +'.wrap>.ev.pic>img.cv{position:absolute;left:20px;top:18px;width:76px;height:76px;border-radius:8px;object-fit:cover;background:#16161a}'
    +'.pks td.ar-t img.cv{width:38px;height:38px;border-radius:6px;object-fit:cover;background:#16161a;vertical-align:middle;margin-right:10px}'
    +'@media(max-width:640px){article.week .row.pic img.cv{width:44px;height:44px}'
    +'.pks tr.pic{position:relative;padding-left:92px;min-height:96px}'
    +'.pks tr.pic td.ar-t img.cv{position:absolute;left:14px;top:14px;width:64px;height:64px;margin:0}}'
    +'@media(max-width:520px){.wrap>.ev.pic{padding-left:92px;min-height:96px}.wrap>.ev.pic>img.cv{left:14px;top:14px;width:64px;height:64px}}';
  fetch('/chart-art.json').then(function(r){return r.ok?r.json():null}).then(function(j){
    if(!j||!j.cover)return;
    var cover=j.cover,pick=j.pick||{};
    function ok(h){return /^[A-Za-z0-9]{40}$/.test(h||'')}
    document.head.appendChild(st);
    [].forEach.call(fri,function(r){
      var h=cover[tid(r.querySelector('.t a'))],d=r.querySelector('.d');
      if(!ok(h)||!d)return;
      r.classList.add('pic');
      d.insertBefore(img(h,'cv',function(){r.classList.remove('pic')}),d.firstChild);
    });
    [].forEach.call(dj,function(c){
      var h=cover[tid(c.querySelector('a.go'))];
      if(!ok(h))return;
      c.classList.add('pic');
      c.insertBefore(img(h,'cv',function(){c.classList.remove('pic')}),c.firstChild);
    });
    [].forEach.call(pk,function(r){
      var a=r.querySelector('td.ar-t [translate="no"]'),t=r.querySelector('td.ti [translate="no"]'),cell=r.querySelector('td.ar-t');
      if(!a||!t||!cell)return;
      var h=cover[pick[norm(a.textContent)+'|'+norm(t.textContent)]];
      if(!ok(h))return;
      r.classList.add('pic');
      var name=a;
      name.parentNode.insertBefore(img(h,'cv',function(){r.classList.remove('pic')}),name);
    });
  }).catch(function(){});
})();
