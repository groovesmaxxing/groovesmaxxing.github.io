/* share cards (2026-10-11). one social image per artist, label, tracklist and newsletter issue page, rendered
   from the page's own data in headless chromium: 1200 by 630, the redline look. only pages whose name or
   subtitle changed since the last run are rendered again, so a push costs seconds, not minutes. then every page
   whose og:image still points at the generic image (or at a card of ours) gets its own; a page that names any
   other image keeps it. run from the repo root: node .github/scripts/share_cards.js
   2026-11-09 (web review, share-code-15, pt-releases-3, cr-build-14): newsletter issues get cards too
   (og/issues/fgf-NNN.jpg: the issue's headline, "issue NNN · date"), and the retag only replaces the generic
   image or one of our own cards, as the comment above always said. */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {chromium}=require('playwright');
const SITE='https://groovesmaxxing.com';
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const text=s=>String(s||'').replace(/<[^>]+>/g,' ').replace(/&#x27;/g,"'").replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&middot;/g,'·').replace(/&rarr;/g,'→').replace(/\s+/g,' ').trim();
function artists(){
  const out=[];
  for(const f of fs.readdirSync('artists')){
    if(!f.endsWith('.html'))continue;const s=fs.readFileSync(path.join('artists',f),'utf8');
    if(s.includes('http-equiv="refresh"'))continue;
    const name=(s.match(/<h1 class="aname">(.*?)<\/h1>/)||[])[1];if(!name)continue;
    const tags=[...s.matchAll(/<span class="tag(?: lane)?">(.*?)<\/span>/g)].map(m=>text(m[1])).filter(t=>t&&!/either lane/.test(t)).slice(0,3);
    out.push({kind:'artist',slug:f.slice(0,-5),file:path.join('artists',f),name:text(name),sub:tags.join(' · '),eyebrow:'the artists'});
  }
  for(const f of fs.readdirSync('labels')){
    if(!f.endsWith('.html'))continue;const s=fs.readFileSync(path.join('labels',f),'utf8');
    if(s.includes('http-equiv="refresh"'))continue;
    const name=(s.match(/<h1 class="aname">(.*?)<\/h1>/)||[])[1];if(!name)continue;
    const tags=[...s.matchAll(/<span class="tag(?: lane)?">(.*?)<\/span>/g)].map(m=>text(m[1])).filter(t=>t&&!/either lane/.test(t)).slice(0,3);
    out.push({kind:'label',slug:f.slice(0,-5),file:path.join('labels',f),name:text(name),sub:tags.join(' · '),eyebrow:'the labels'});
  }
  for(const f of fs.readdirSync('tracklists')){
    if(!f.endsWith('.html')||f==='index.html')continue;const s=fs.readFileSync(path.join('tracklists',f),'utf8');
    const name=(s.match(/<h1>(.*?)<\/h1>/)||[])[1];if(!name)continue;
    const sub=text((s.match(/<div class="sub">(.*?)<\/div>/)||[])[1]).replace(/·\s*uploaded.*$/,'').trim();
    const n=(s.match(/<td class="n">/g)||[]).length;
    out.push({kind:'tracklist',slug:f.slice(0,-5),file:path.join('tracklists',f),name:text(name),sub:[sub,n?n+' tracks, timestamped':''].filter(Boolean).join(' · '),eyebrow:'tracklist'});
  }
  /* newsletter issues: the headline, and "issue NNN · date" from the issue's eyebrow line */
  for(const f of (fs.existsSync('newsletter')?fs.readdirSync('newsletter'):[])){
    if(!/^fgf-\d+\.html$/.test(f))continue;const s=fs.readFileSync(path.join('newsletter',f),'utf8');
    if(s.includes('http-equiv="refresh"'))continue;
    const name=(s.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)||[])[1];if(!name)continue;
    const eye=text((s.match(/<(?:div|span) class="eyebrow">([\s\S]*?)<\/(?:div|span)>/)||[])[1]).split(' · ').slice(1).join(' · ');
    out.push({kind:'issue',slug:f.slice(0,-5),file:path.join('newsletter',f),name:text(name),sub:eye||'issue '+f.slice(4,-5),eyebrow:'fresh grooves friday'});
  }
  return out;
}
const MARK='<svg viewBox="0 0 240 240" width="150" height="150"><defs><filter id="gmx-sc-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter><mask id="gmx-sc-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240"><rect width="240" height="240" fill="#fff"/><polyline points="6,120 30,120 48,84 68,150 88,96 108,138 120,114 132,138 152,96 172,150 192,84 210,120 234,120" fill="none" stroke="#000" stroke-width="21.8" stroke-linecap="round" stroke-linejoin="round"/></mask></defs><g mask="url(#gmx-sc-cut)"><g class="rg" fill="none"><circle cx="120" cy="120" r="107.4" stroke="#0B0B0D" stroke-width="3.4"/><circle cx="120" cy="120" r="104" stroke="#FF1E24" stroke-width="5"/><circle cx="120" cy="120" r="79.4" stroke="#0B0B0D" stroke-width="3.4"/><circle cx="120" cy="120" r="76" stroke="#FF1E24" stroke-width="5"/><circle cx="120" cy="120" r="51.4" stroke="#0B0B0D" stroke-width="3.4"/><circle cx="120" cy="120" r="48" stroke="#FF1E24" stroke-width="5"/></g></g><circle cx="120" cy="120" r="18" fill="#0B0B0D"/><polyline points="6,120 30,120 48,84 68,150 88,96 108,138 120,114 132,138 152,96 172,150 192,84 210,120 234,120" fill="none" stroke="#FFFFFF" stroke-opacity=".6" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" filter="url(#gmx-sc-glow)"/><polyline points="6,120 30,120 48,84 68,150 88,96 108,138 120,114 132,138 152,96 172,150 192,84 210,120 234,120" fill="none" stroke="#0B0B0D" stroke-opacity=".8" stroke-width="10.4" stroke-linecap="round" stroke-linejoin="round"/><polyline points="6,120 30,120 48,84 68,150 88,96 108,138 120,114 132,138 152,96 172,150 192,84 210,120 234,120" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function html(it){
  const big=it.name.length>26?'72px':it.name.length>16?'92px':'112px';
  return `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@900&family=JetBrains+Mono:wght@600&display=swap" rel="stylesheet"><style>
  html,body{margin:0;width:1200px;height:630px;background:#0B0B0D;color:#F2F2EF;font-family:Poppins,Arial,sans-serif;overflow:hidden}
  .dots{position:absolute;inset:0;background-image:radial-gradient(circle,rgba(255,28,2,.16) 2px,transparent 3px);background-size:28px 28px;-webkit-mask-image:radial-gradient(ellipse 50% 60% at 88% 30%,#000,transparent 70%);mask-image:radial-gradient(ellipse 50% 60% at 88% 30%,#000,transparent 70%)}
  .wrap{position:absolute;inset:0;padding:72px 80px;display:flex;flex-direction:column;justify-content:flex-end}
  .eye{font-family:"JetBrains Mono",monospace;font-size:24px;letter-spacing:.34em;text-transform:uppercase;color:#FF1C02;margin-bottom:18px}
  h1{margin:0;font-weight:900;font-size:${big};line-height:1.02;letter-spacing:-.02em;max-width:900px;word-wrap:break-word}
  .sub{font-family:"JetBrains Mono",monospace;font-size:26px;color:#8A8A93;margin-top:22px;max-width:900px}
  .foot{position:absolute;right:80px;bottom:60px;font-family:"JetBrains Mono",monospace;font-size:22px;letter-spacing:.12em;color:#F2F2EF}
  .foot b{color:#FF1C02;font-weight:400}.mark{position:absolute;right:80px;top:64px}
  </style></head><body><div class="dots"></div><div class="mark">${MARK}</div><div class="wrap"><div class="eye">${esc(it.eyebrow)}</div><h1>${esc(it.name)}</h1>${it.sub?`<div class="sub">${esc(it.sub)}</div>`:''}</div><div class="foot">grooves<b>MAXXING</b>.com</div></body></html>`;
}
(async()=>{
  const items=artists();const manifestPath='og/manifest.json';
  fs.mkdirSync('og/artists',{recursive:true});fs.mkdirSync('og/labels',{recursive:true});fs.mkdirSync('og/tracklists',{recursive:true});fs.mkdirSync('og/issues',{recursive:true});
  let manifest={};try{manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'))}catch(e){}
  const limit=process.argv[2]?parseInt(process.argv[2],10):Infinity;
  /* the |v3 in each card signature (2026-12-04): the fgf cover mark replaces 10a2, so every card redraws once */
  const todo=items.filter(it=>{const key=`${it.kind}s/${it.slug}`;const sig=crypto.createHash('md5').update(it.name+'|'+it.sub+'|v3').digest('hex');it.key=key;it.sig=sig;return manifest[key]!==sig||!fs.existsSync(`og/${key}.jpg`)}).slice(0,limit);
  console.log(`${items.length} pages, ${todo.length} to render`);
  if(todo.length){
    const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
    for(const it of todo){
      await p.setContent(html(it),{waitUntil:'load'});
      try{await p.evaluate(()=>document.fonts.ready);}catch(e){}
      await p.screenshot({path:`og/${it.key}.jpg`,type:'jpeg',quality:84});
      manifest[it.key]=it.sig;
    }
    await b.close();
  }
  fs.writeFileSync(manifestPath,JSON.stringify(manifest));
  // point each page at its own card when it still carries the generic image or one of our cards; a hand-picked
  // image (anything else) stays, and twitter:image then follows whatever og:image the page kept
  const OURS=/^https:\/\/groovesmaxxing\.com\/(?:og-image\.png|og\/[^"]*)$/;
  let tagged=0;
  for(const it of items){
    if(!fs.existsSync(`og/${it.key}.jpg`))continue;
    const want=`${SITE}/og/${it.key}.jpg`;let s=fs.readFileSync(it.file,'utf8');const o=s;
    s=s.replace(/<meta property="og:image" content="([^"]*)">/,(m,cur)=>OURS.test(cur)?`<meta property="og:image" content="${want}">`:m);
    const img=(s.match(/<meta property="og:image" content="([^"]*)">/)||[])[1]||want;
    if(!/name="twitter:image"/.test(s))s=s.replace(/(<meta property="og:image" content="[^"]*">)/,`$1\n<meta name="twitter:image" content="${img}">`);
    else s=s.replace(/<meta name="twitter:image" content="([^"]*)">/,(m,cur)=>OURS.test(cur)?`<meta name="twitter:image" content="${img}">`:m);
    if(s!==o){fs.writeFileSync(it.file,s);tagged++}
  }
  console.log(`og: ${Object.keys(manifest).length} cards in the manifest, ${tagged} pages retagged`);
})().catch(e=>{console.error(e);process.exit(1)});
