// One reading pass: let focus travel through a line rather than blurring a whole screen.
(() => {
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const replay=document.querySelector('.replay');
  const running=new Set();
  function play(node,frames,options){
    const a=node.animate(frames,{fill:'backwards',...options});
    running.add(a);
    a.onfinish=a.oncancel=()=>running.delete(a);
  }
  function preference(){
    if(replay) replay.disabled=reduce.matches;
    if(reduce.matches) running.forEach(a=>a.cancel());
  }
  preference();
  reduce.addEventListener('change',preference);
  if(!window.IntersectionObserver || !Element.prototype.animate) return;
  function pen(svg){
    const building=svg.classList.contains('block');
    const paths=svg.querySelectorAll('path');
    paths.forEach((path,i)=>{
      path.getAnimations().forEach(a=>a.cancel());
      const length=path.getTotalLength()+1;
      play(path,[{strokeDasharray:length+'px',strokeDashoffset:length+'px'},
        {strokeDasharray:length+'px',strokeDashoffset:'0px'}],
        {duration:building?900:780,delay:(building?2150:880)*i/paths.length,easing:'ease-in-out'});
    });
  }
  if(replay) replay.onclick=()=>replay.querySelectorAll('svg').forEach(pen);
  function focus(el,delay=0){
    play(el,[{filter:'blur(12px)',opacity:0},{filter:'blur(0px)',opacity:1}],
      {duration:1380,delay,easing:'ease-out'});
  }
  function words(el,delay){
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    let i=0;
    for(const text of nodes){
      const parts=text.data.split(/(\s+)/).map(word=>{
        if(!word.trim())return word;
        const span=document.createElement('span');
        span.textContent=word;
        focus(span,delay+Math.min(650,i++*24));
        return span;
      });
      text.replaceWith(...parts);
    }
  }
  const io=new IntersectionObserver(entries=>{
    for(const {target:el,isIntersecting} of entries){
      if(!isIntersecting)continue;
      io.unobserve(el);
      if(reduce.matches||el.matches(':focus-within'))continue;
      if(el.matches('svg')){
        pen(el);
        focus(el);
      }else if(el.matches('h1,h2,h3,p:not(.folio)')){
        words(el,el.closest('.cover')?(el.matches('h1')?200:430):0);
      }else focus(el);
    }
  },{rootMargin:'0px 0px -7% 0px',threshold:.08});
  document.querySelectorAll('main h1,main h2,main h3,main p,main .plate,main svg,.fees dl>div').forEach(el=>{
    if(!el.closest('.plate')||el.matches('.plate'))io.observe(el);
  });
})();
