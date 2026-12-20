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
  const root=document.documentElement;
  let io;
  function stop(){
    io?.disconnect();
    root.classList.remove('preparing');
    document.querySelectorAll('.waiting').forEach(el=>el.classList.remove('waiting'));
    running.forEach(a=>a.cancel());
  }
  function preference(){
    if(replay) replay.disabled=reduce.matches;
    if(reduce.matches) stop();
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
  // Never rewind content if the initial load timed out or motion was off.
  if(!root.classList.contains('preparing'))return;
  io=new IntersectionObserver(entries=>{
    for(const {target:el,isIntersecting} of entries){
      if(!isIntersecting)continue;
      io.unobserve(el);
      el.classList.remove('waiting');
      if(reduce.matches||el.matches(':focus-within'))continue;
      if(el.matches('svg')){
        pen(el);
        focus(el);
      }else if(el.matches('h1,h2,h3,p:not(.folio)')){
        words(el,el.closest('.cover')?(el.matches('h1')?200:430):0);
      }else focus(el,el.closest('.cover')?650:0);
    }
  },{rootMargin:'0px 0px -7% 0px',threshold:.08});
  const targets='main :is(h1,h2,h3,p,.plate,.choices,svg,.book,.quiet,.turn,.back,.work10 a>span,.print,.vista,.caption),.fees dl>div,header .contact';
  document.querySelectorAll(targets).forEach(el=>{
    if(el.closest('.plate') && !el.matches('.plate'))return;
    el.classList.add('waiting');
    io.observe(el);
  });
  root.classList.remove('preparing');
  // Keyboard users should never tab to an invisible action.
  document.addEventListener('focusin',({target})=>{
    if(!target.matches("a,button,summary"))return;
    for(const el of [target,...target.querySelectorAll('.waiting')]){
      io.unobserve(el);
      el.classList.remove('waiting');
    }
    target.getAnimations({subtree:true}).forEach(a=>{if(running.has(a))a.cancel()});
  });
})();

// Without scripting, all three readings stay in the document.
for(const spread of document.querySelectorAll('.spread')){
  const controls=spread.querySelector('.choices');
  const buttons=[...controls.children];
  function select(index){
    buttons.forEach((button,i)=>{
      const active=i===index;
      button.setAttribute('aria-pressed',String(active));
      document.getElementById(button.getAttribute('aria-controls')).hidden=!active;
    });
  }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
  select(0);
  controls.hidden=false;
}

// A deterministic illustration: minutes after 10 PM, no live travel data.
const delay = document.querySelector('#delay');
if (delay) {
  const time = minutes => (10+Math.floor(minutes/60))+':'+String(minutes%60).padStart(2,'0')+' PM';
  const advice = document.querySelector('.advice');
  const margin = document.querySelector('#margin');
  const buffer = document.querySelector('#buffer');
  const draft = document.querySelector('#ride-draft');
  const minutes = n => n+' minute'+(n===1?'':'s');
  function updateTrip(){
    const arrival = Number(delay.value);
    const platform = arrival+35, spare = 75-platform;
    delay.setAttribute('aria-valuetext',time(arrival));
    document.querySelector('#gate').textContent=time(arrival);
    document.querySelector('#platform').textContent=time(platform);
    margin.firstChild.nodeValue=spare<0?'After departure':'Time to spare';
    margin.querySelector('b').textContent=Math.abs(spare)+' min';
    let headline, note;
    const preferred=Number(buffer.value);
    if(spare>=preferred){
      headline='I’d take the train.';
      note='You have '+minutes(spare)+' before departure. That meets your '+preferred+'-minute buffer if the transfer runs on time.';
      draft.textContent='I’m on track for the 11:15. I’ll confirm once I’m on board before you head out.';
    } else if(spare>0){
      headline='It’s possible, but I wouldn’t count on it.';
      note='You’re '+minutes(preferred-spare)+' short of your preferred buffer. I’d ask your ride to wait for confirmation and keep the night bus as a backup.';
      draft.textContent='It’s going to be tight. Please wait for my text before leaving for the station.';
    } else {
      headline='I’d plan another way home.';
      note=(spare===0?'You’d reach the platform as the train leaves.':'You’d reach the platform '+minutes(-spare)+' after departure.')+' The 11:55 bus gives you '+minutes(115-arrival-10)+' to spare. I’d take it instead of paying for a car.';
      draft.textContent='I’ll miss the last train. Please don’t drive to the station. I’ll text when I’m on my way home.';
    }
    advice.querySelector('strong').textContent=headline;
    advice.querySelector('div').textContent=note;
  }
  buffer.addEventListener('change',updateTrip);
  delay.addEventListener('input',updateTrip);
  updateTrip();
  delay.parentElement.hidden=false;
}

// Load films near the reader. Honor pause, reduced motion and data saving.
if(window.IntersectionObserver && !navigator.connection?.saveData){
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const started=new WeakSet();
  const cinema=new IntersectionObserver(entries=>{
    for(const {target:video,intersectionRatio} of entries){
      if(intersectionRatio<.15){video.pause();continue;}
      if(intersectionRatio<.6||started.has(video)||reduceMotion.matches||!video.paused)continue;
      started.add(video);
      video.muted=true;
      video.play().catch(()=>{ /* Native controls remain available. */ });
    }
  },{threshold:[0,.15,.6]});
  document.querySelectorAll('.reel video').forEach(video=>{
    video.addEventListener('play',()=>started.add(video));
    reduceMotion.addEventListener('change',()=>{if(reduceMotion.matches)video.pause()});
    cinema.observe(video);
  });
}
