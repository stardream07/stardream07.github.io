function initFlight(){
  const court=document.querySelector('.court');
  const video=court.querySelector('video');
  const narrow=matchMedia(court.querySelector('source').media);
  const control=document.querySelector('.replay');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const save=matchMedia('(prefers-reduced-data: reduce)');
  const connection=navigator.connection;
  const key='starlight.winter-flight.v1';
  const limited=()=>reduce.matches||save.matches||connection?.saveData;
  let visible=false,active=false,attempt=0,pending=true;
  try{pending=!sessionStorage.getItem(key)}catch{}
  // A deep link can briefly expose the cover before the browser scrolls to its target.
  let enteringAtAnchor=location.hash.length>1&&location.hash!=='#cover'&&!!document.getElementById(location.hash.slice(1));
  video.muted=true;
  control.hidden=false;

  function remember(){
    pending=false;
    try{sessionStorage.setItem(key,'played')}catch{}
  }
  function stop(poster=false){
    ++attempt;
    active=false;
    video.pause();
    control.textContent='Replay flight';
    if(poster){
      video.classList.remove('ready');
      if(video.hasAttribute('src')){
        video.removeAttribute('src');
        video.load();
      }
    }
  }
  function sync(){
    if(!visible||document.hidden||document.documentElement.classList.contains('motion-paused')){
      ++attempt;
      video.pause();
      return;
    }
    if(!active&&pending&&!enteringAtAnchor&&!limited())start(false);
    else if(active&&video.paused){
      const current=++attempt;
      video.play().catch(()=>{if(current===attempt)stop(true)});
    }
  }
  function start(explicit=true){
    remember();
    if(explicit&&document.documentElement.classList.contains('motion-paused'))document.querySelector('#motion').click();
    active=true;
    control.textContent='Skip flight';
    if(!video.hasAttribute('src')){
      video.src=narrow.matches?video.dataset.mobile:video.dataset.desktop;
    }else video.currentTime=0;
    sync();
  }
  function skip(){
    stop();
    // Seek just inside the last of the 180 frames and leave it on screen.
    if(video.readyState>=1&&Number.isFinite(video.duration)){
      video.currentTime=Math.max(0,video.duration-1/48);
    }else stop(true);
  }
  video.addEventListener('playing',()=>{if(active)video.classList.add('ready')});
  video.addEventListener('ended',()=>stop());
  video.addEventListener('error',()=>{if(video.hasAttribute('src'))stop(true)});
  control.addEventListener('click',()=>active?skip():start());
  function preferences(){
    if(limited())stop(true);
    else sync();
  }
  reduce.addEventListener('change',preferences);
  save.addEventListener('change',preferences);
  connection?.addEventListener?.('change',preferences);
  narrow.addEventListener('change',()=>{
    // Reframe without fetching another movie or disturbing the reader's scroll.
    if(video.hasAttribute('src'))stop(true);
  });
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting&&entry.intersectionRatio>0;
    if(!visible)enteringAtAnchor=false;
    sync();
  },{threshold:[0,.001]}).observe(court);
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('starlight-motion',sync);
  window.addEventListener('pagehide',()=>stop(true));
  window.addEventListener('pageshow',sync);
  return start;
}
const playOpening=initFlight();

// Existing observatory and closing balcony motion remain independent of the opening.
function initChapterMotion(){
  const toggle=document.querySelector('#motion');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=false;
  // The balcony only needs a small viewport. Draw a separate distant glide,
  // and reclaim its buffers as soon as the visitor leaves.
  const horizon=document.querySelector('.far-flight');
  let distant,passing=false,clock=0,last=0,loop=0;
  function glide(now){
    if(last)clock+=(now-last)/1000;
    last=now;
    const s=clock%34;
    if(s<22){
      distant.draw({time:1.05+.25*Math.sin(s*.64),x:.73-s*.024,y:.36+.08*Math.sin(s*.19),
        size:.033,yaw:-1.19,bank:.48+.21*Math.sin(s*.35),pitch:.07});
      horizon.style.opacity=Math.min(1,(22-s)/2,s/2);
    }else horizon.style.opacity=0;
    loop=requestAnimationFrame(glide);
  }
  function updateGlide(stop){
    cancelAnimationFrame(loop);last=0;
    if(stop||!passing||!window.createDragon){
      if(distant){distant.dispose();distant=null;horizon.width=240;horizon.height=140}
      horizon.classList.remove('passing');horizon.style.opacity='';return;
    }
    if(!distant){
      horizon.width=800;horizon.height=320;
      try{distant=window.createDragon(horizon)}catch{distant=null}
    }
    if(distant){horizon.classList.add('passing');loop=requestAnimationFrame(glide)}
  }

  function sync(){
    const stop=paused||document.hidden||reduced.matches;
    document.documentElement.classList.toggle('still',stop);
    document.documentElement.classList.toggle('motion-paused',paused);
    toggle.hidden=reduced.matches;
    toggle.ariaLabel=toggle.title=paused?'Resume motion':'Pause motion';
    toggle.classList.toggle('paused',paused);

    updateGlide(stop);
  }
  toggle.addEventListener('click',()=>{
    paused=!paused;
    sync();
    document.dispatchEvent(new Event('starlight-motion'));
  });
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      entry.target.classList.toggle('offstage',!entry.isIntersecting);
      if(entry.target.id==='contact'){passing=entry.isIntersecting;sync()}
    }
  });
  document.querySelectorAll('#skills,#contact').forEach(el=>observer.observe(el));
  sync();
}
initChapterMotion();



;
