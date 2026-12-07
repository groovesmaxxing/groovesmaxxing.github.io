/* gmx-studio.js, the /studio request form (2026-11-24).
   posts the request to our own api (POST /promo/request, the backend the sign-in already uses).
   links only, never files. if the api cannot be reached, the request turns into a prefilled email
   to groovesmaxxing@gmail.com instead, so nobody loses what they typed. no outside scripts. */
(function(){
  'use strict';
  var form=document.getElementById('promo'); if(!form) return;
  var msg=document.getElementById('p-msg'), send=document.getElementById('p-send'), chips=document.getElementById('p-looks');
  var INBOX='groovesmaxxing@gmail.com', TIMEOUT=20000, cfg=null;
  /* the menu (2026-12-03): no prices on the page, every job is quoted by email. tag_rate = 15% off the quote when they tag us or invite us as collaborator.
     keys are the service values the form posts. */
  var SERVICES={cover:'cover art', canvas_addon:'cover art + animated cover / canvas', reel:'reel',
    carousel:'motion carousel', support:'dj support carousel, up to 10 djs', support_report:'dj support report',
    tracklist:'set tracklist', tracklist_long:'set tracklist, long or heavy-ID set', leak_watch:'leak watch until release day',
    set_pack:'3-reel set pack', release_bundle:'release week bundle', label_month:'label month',
    newsletter:'newsletter spot', unsure:'not sure yet'};
  var RAW_OK={reel:1,set_pack:1,release_bundle:1,label_month:1,unsure:1};
  /* nothing gets posted with these, so the tag rate is off (2026-12-06, same set as NO_TAG_RATE in the api) */
  var NO_TAG={newsletter:'the newsletter spot', support_report:'the support report', leak_watch:'the leak watch'};

  function looks(){ return Array.prototype.slice.call(document.querySelectorAll('input[data-look]:checked')).map(function(i){return i.value;}); }
  function showLooks(){ var n=looks().length; chips.textContent='looks picked: '+(n? n+' (they ride along with your request)':'none yet, tick some above'); }
  document.querySelectorAll('input[data-look]').forEach(function(i){ i.addEventListener('change',showLooks); });
  /* ?service=<key> from a studio service page preselects the menu, only when it is a real option (2026-12-06). */
  (function(){
    var want=''; try{ want=new URLSearchParams(window.location.search).get('service')||''; }catch(e){ return; }
    var sel=form.elements.service; if(!want||!sel) return;
    for(var i=0;i<sel.options.length;i++){ if(sel.options[i].value&&sel.options[i].value===want){ sel.value=want; break; } }
  })();

  function say(kind,html){ msg.className='msg on '+kind; msg.innerHTML=html; msg.scrollIntoView({block:'nearest',behavior:'smooth'}); }
  function esc(s){ return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }

  function body(){
    var f=form.elements, links=f.links.value.split(/[\s,]+/).map(function(s){return s.trim();}).filter(Boolean).slice(0,5);
    return {name:f.name.value.trim(), email:f.email.value.trim(), ig_handle:f.ig_handle.value.trim()||null,
            in_us:f.in_us.value==='1', service:f.service.value, tag_rate:!!f.tag_rate.checked, raw_addon:!!f.raw_addon.checked, links:links, styles:looks(),
            release_date:f.release_date.value||null, notes:f.notes.value.trim()||null, website:f.website.value||null};
  }

  function check(b){
    if(!b.name) return 'add your artist or label name.';
    if(!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(b.email)) return 'that email does not look right.';
    if(!b.service) return 'pick what you\'re after.';
    if(b.raw_addon&&!RAW_OK[b.service]) return 'raw 4K footage cuts come with a reel, a set pack, the release week bundle or a label month.';
    if(b.tag_rate&&NO_TAG[b.service]) return 'the tag rate doesn\'t apply to '+NO_TAG[b.service]+', untick it.';
    if(b.service==='leak_watch'&&!b.release_date) return 'the leak watch runs until release day, add the release date.';
    if(!b.links.length) return 'add at least one link to the music.';
    for(var i=0;i<b.links.length;i++){ if(!/^https?:\/\/[^\s]+\.[a-z]{2,}/i.test(b.links[i])) return 'every link has to start with https:// (links only, no files).'; }
    return '';
  }

  function mailto(b){
    var t=['name: '+b.name,'email: '+b.email,'instagram: '+(b.ig_handle||'-'),'based in the us: '+(b.in_us?'yes':'no'),
           'wants: '+(SERVICES[b.service]||b.service)+' ['+b.service+']',
           'tag rate (15% off the quote): '+(b.tag_rate?'yes':'no'),'raw 4K footage cuts: '+(b.raw_addon?'yes':'no'),'release date: '+(b.release_date||'-'),'','links:'].concat(b.links)
           .concat(b.styles.length?['','looks:'].concat(b.styles.map(function(c){return 'https://www.instagram.com/p/'+c+'/';})):[])
           .concat(['','looking for:',b.notes||'-']).join('\n');
    return 'mailto:'+INBOX+'?subject='+encodeURIComponent('studio request · '+b.name)+'&body='+encodeURIComponent(t);
  }

  function loadCfg(){
    if(cfg) return Promise.resolve(cfg);
    return fetch('/gmx-config.json',{cache:'no-cache'}).then(function(r){return r.json();}).then(function(j){
      if(!j.api_base) throw new Error('no api'); cfg=j; return j; });
  }

  function post(b){
    return loadCfg().then(function(c){
      var ctl=('AbortController' in window)?new AbortController():null, timer=setTimeout(function(){ if(ctl) ctl.abort(); },TIMEOUT);
      return fetch(c.api_base.replace(/\/$/,'')+'/promo/request',{method:'POST',
        headers:{'Content-Type':'application/json','X-GMX-App-Key':c.app_key||''},body:JSON.stringify(b),signal:ctl?ctl.signal:undefined})
        .then(function(r){ clearTimeout(timer); return r.json().catch(function(){return {};}).then(function(j){ return {status:r.status,j:j}; }); },
              function(e){ clearTimeout(timer); throw e; });
    });
  }

  form.addEventListener('submit',function(e){
    e.preventDefault();
    var b=body(), bad=check(b);
    if(bad){ say('err',esc(bad)); return; }
    send.disabled=true; send.textContent='sending...';
    post(b).then(function(res){
      if(res.status===202){
        form.reset(); showLooks();
        say('ok','got it 🫡 we\'ll listen and reply to <b>'+esc(b.email)+'</b> with a quote within a couple of days. if it\'s not a fit, we\'ll tell you that too.');
      } else if(res.status===422||res.status===429){
        var d=res.j&&res.j.detail; d=typeof d==='string'?d:'something in the form needs another look.';
        say('err',esc(d));
      } else { throw new Error('http '+res.status); }
    }).catch(function(){
      say('err','our inbox is napping right now. <a href="'+esc(mailto(b))+'">tap here to send it by email instead</a>, everything you typed is already in it.');
    }).then(function(){ send.disabled=false; send.textContent='get a quote'; });
  });
})();
