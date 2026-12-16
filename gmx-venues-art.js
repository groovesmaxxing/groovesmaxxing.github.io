/* the denver venues on the events page, with pictures (2026-12-16, G-MO: pictures on the venues too).
   every venue card gets a still on top from a video shot in that room, picked by eye: the venue's or
   the club group's own video first, else an artist's own upload of a set there. a still that will not
   load leaves the card as it was. the page markup is untouched. the list is keyed by the card's name. */
(function(){
  var cards=document.querySelectorAll('#venues .v');
  if(!cards.length)return;
  var PICK={
    'the church':'QrnJeGwXMr4',
    'club vinyl':'puyyXYXZ5mE',
    'bar standard':'j1t6bK5AOQ0',
    'milk':'Qb0448t4eHQ',
    'the black box':'uHK0dNS6mTs',
    'the beacon':'LX32Tx6mvY0',
    'larimer lounge':'4fLUBx8izPQ',
    'mission ballroom':'1ODJN6u_ZC8',
    'ogden theatre':'0hbMavw2Q-E',
    'fillmore auditorium':'L80dIG7M4vU',
    "cervantes' masterpiece ballroom":'sGrxuspmI74',
    'meow wolf / perplexiplex':'IIbwMDfTuvY',
    'red rocks amphitheatre':'Z7Mr3_CfSqg',
    'reelworks':'ifu1669Sk8w',
    'summit':'PTB6gfzcwmI',
    'gothic theatre':'VX6tHRXPkYo'
  };
  var st=document.createElement('style');
  st.textContent='#venues .v.pic{overflow:hidden}'
    +'#venues .v.pic .vp{display:block;margin:-20px -20px 6px;aspect-ratio:16/9;background:#16161a;overflow:hidden}'
    +'#venues .v.pic .vp img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .3s}'
    +'#venues .v.pic:hover .vp img{transform:scale(1.04)}';
  document.head.appendChild(st);
  [].forEach.call(cards,function(c){
    var h=c.querySelector('h3');if(!h)return;
    var id=PICK[(h.textContent||'').trim().toLowerCase().replace(/’/g,"'")];
    if(!id)return;
    var box=document.createElement('span'),im=new Image();
    box.className='vp';box.setAttribute('aria-hidden','true');
    im.alt='';im.loading='lazy';im.decoding='async';im.width=320;im.height=180;
    function back(){c.classList.remove('pic');if(box.parentNode)box.parentNode.removeChild(box)}
    im.onerror=back;
    im.onload=function(){if(im.naturalWidth<=120)back()};
    im.src='https://i.ytimg.com/vi/'+id+'/mqdefault.jpg';
    box.appendChild(im);c.classList.add('pic');c.insertBefore(box,c.firstChild);
  });
})();
