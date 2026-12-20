// Each line is complete without JS. Only the drawing, never the text, waits for a pen.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const replay = document.querySelector('.replay');
  if (!replay) return;
  const strokes = new Set();
  function draw(svg) {
    if (motion.matches) return;
    const fruit = svg.classList.contains('fruit');
    svg.querySelectorAll('path').forEach((path,i) => {
      path.getAnimations().forEach(a => a.cancel());
      const length = path.getTotalLength()+1;
      const pen = path.animate([
        {strokeDasharray:length+'px',strokeDashoffset:length+'px'},
        {strokeDasharray:length+'px',strokeDashoffset:'0px'}
      ],{duration:fruit?650:550,delay:fruit?i*175:i*43,fill:'backwards',easing:'cubic-bezier(.35,0,.24,1)'});
      strokes.add(pen);
      pen.onfinish = pen.oncancel = () => strokes.delete(pen);
    });
  }
  function sync() {
    replay.disabled = motion.matches;
    if (motion.matches) strokes.forEach(a=>a.cancel());
  }
  sync();
  motion.addEventListener('change',sync);
  replay.onclick = () => draw(replay.firstElementChild);
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (motion.matches) continue;
      if (target.matches('svg')) draw(target);
      else target.querySelectorAll('.note > *').forEach((el,i) => {
        const a=el.animate([{opacity:0,translate:'0 9px'},{opacity:1,translate:'0 0'}],
          {duration:540,delay:i*235,fill:'backwards',easing:'ease-out'});
        strokes.add(a);
        a.onfinish=a.oncancel=()=>strokes.delete(a);
      });
    }
  },{threshold:.24});
  document.querySelectorAll('.ink,.home').forEach(el=>observer.observe(el));
})();

// Keep the native disclosures if dialog is unavailable.
(() => {
  const work = document.querySelector('#work');
  if (!work) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Set();
  function focusIn(el, delay=0) {
    if (reduced.matches || !el.animate || el.matches(':focus-within')) return;
    const a=el.animate([
      {filter:'blur(9px)',opacity:.14,transform:'translateY(6px)'},
      {filter:'blur(0px)',opacity:1,transform:'translateY(0)'}
    ],{duration:820,delay,easing:'cubic-bezier(.21,.62,.28,1)',fill:'backwards'});
    active.add(a);
    a.oncancel=a.onfinish=()=>active.delete(a);
  }
  reduced.addEventListener('change',()=>active.forEach(a=>a.cancel()));
  document.addEventListener('focusin',e=>active.forEach(a=>{
    if(a.effect.target.contains(e.target)) a.finish();
  }));
  const pieces=[...work.querySelectorAll('.piece')];
  const dialog=document.createElement('dialog');
  const labels=['At-home concierge','Independent research','Dining concierge','Prior in-house work'];
  if (dialog.showModal) {
    const shelf=document.createElement('div');
    shelf.className='shelf';
    work.querySelector('h2').after(shelf);
    dialog.className='reading';
    dialog.setAttribute('aria-labelledby','work-title');
    dialog.innerHTML='<button type="button" aria-label="Close project" autofocus>×</button><h3 id="work-title"></h3><p class="subtitle"></p><div class="leaf"></div>';
    work.append(dialog);
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onclick=e=>{
      if(e.target===dialog && document.elementFromPoint(e.clientX,e.clientY)===dialog){
        const r=dialog.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();
      }
    };
    pieces.forEach((piece,i)=>{
      const name=piece.querySelector('summary span').textContent;
      const button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-haspopup','dialog');
      button.innerHTML='<span class="mini" aria-hidden="true"></span><span></span><small></small>';
      const mini=button.firstChild;
      const img=piece.querySelector('.plate img');
      if(img) mini.append(img.cloneNode()); else mini.textContent='Good morning.';
      button.children[1].textContent=name;
      button.lastChild.textContent=labels[i];
      shelf.append(button);
      piece.hidden=true;
      button.onclick=()=>{
        dialog.querySelector('h3').textContent=name;
        dialog.querySelector('.subtitle').textContent=piece.querySelector('summary small').textContent;
        const page=piece.querySelector('.project').cloneNode(true);
        dialog.querySelector('.leaf').replaceChildren(page);
        dialog.showModal();
        dialog.scrollTop=0;
        focusIn(page);
      };
    });
  }
  function reveal(){
    const i=pieces.findIndex(el=>'#'+el.id===location.hash);
    if(i<0)return;
    const btn=work.querySelectorAll('.shelf button')[i];
    if(btn){btn.focus();btn.click()}else pieces[i].open=true;
  }
  reveal();
  window.addEventListener('hashchange',reveal);
  if(!('IntersectionObserver' in window)) return;
  const io=new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting)return;
      io.unobserve(target);
      focusIn(target,Number(target.dataset.beat||0));
    });
  },{threshold:.08});
  document.querySelectorAll('.cover .replay,.cover h1,.cover p,.cover .invitation,.chapter h2,.menu8>div,.terms>p,.shelf button,.origin .block,.origin div>p,.close>p').forEach(el=>{
    if(el.closest('.cover,.shelf'))el.dataset.beat=[...el.parentNode.children].indexOf(el)*115;
    io.observe(el);
  });
})();
