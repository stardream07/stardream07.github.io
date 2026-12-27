const find=selector=>document.querySelector(selector);
const nav=find('.mast'),menu=find('#toggle');
function setMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('expanded',open);
}
menu.onclick=()=>setMenu(!nav.classList.contains('expanded'));
document.addEventListener('click',event=>{if(!menu.contains(event.target))setMenu(false)});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&nav.classList.contains('expanded')){setMenu(false);menu.focus()}
});
nav.addEventListener('focusout',event=>{if(!nav.contains(event.relatedTarget))setMenu(false)});
function updateNav(){nav.classList.toggle('scrolled',scrollY>32)}
addEventListener('scroll',updateNav,{passive:true});updateNav();

const stars=document.querySelectorAll('.chart button');
function chooseStar(star){
  for(const target of stars)target.setAttribute('aria-pressed',String(target===star));
  const {kind,description,id,project}=star.dataset;
  const info=find('.skill-info');
  if (info.dataset.name===star.textContent)return;
  info.dataset.name=star.textContent;
  const needle=find('.hand');
  const r=star.style, x=parseFloat(r.getPropertyValue('--x'))-50, y=parseFloat(r.getPropertyValue('--y'))-50;
  needle.style.transform='rotate('+(Math.atan2(y,x)*180/Math.PI+90)+'deg)';
  info.replaceChildren();
  for(const [tag,text] of [['small',kind],['h3',star.textContent],['p',description],['a',project+' ↗']]){
    const node=document.createElement(tag);node.textContent=text;
    if(tag==='a')node.href='#'+id;
    info.append(node);
  }
}
for(const star of stars){
  for(const event of ['click','focus','mouseenter'])star.addEventListener(event,()=>chooseStar(star));
}
chooseStar(stars[0]);

const emailLink = find('.email-row a');
const copyEmail = find('[data-copy-email]');
copyEmail.hidden = false;
let resetCopy;
copyEmail.addEventListener('click', async () => {
  clearTimeout(resetCopy);
  try {
    await navigator.clipboard.writeText(emailLink.textContent.trim());
    copyEmail.textContent = 'Copied';
  } catch {
    window.getSelection()?.selectAllChildren(emailLink);
    copyEmail.textContent = 'Email selected';
  }
  resetCopy = setTimeout(() => { copyEmail.textContent = 'Copy email'; }, 3200);
});

const chat = find('[data-chat]');
const answers = [
  ['How long does the spell last?', 'You saw the big version, right?'],
  ['And how old are you?', 'Eleven seconds. I was told that would be plenty.'],
  ['What do you guard?', 'Old enough to have my own library key. Almost.'],
  ['Can I see the big version again?', 'Four stories. And a biscuit. The biscuit is private.']
];
let turn = 0;
chat.hidden = false;
chat.addEventListener('click', () => {
  turn = (turn + 1) % answers.length;
  find('#speech').textContent = answers[turn][1];
  chat.textContent = answers[turn][0];
  if (!turn) {
    playOpening();
    location.hash = 'cover';
  }
});

function replay(couponFirst, freshCart) {
  const shared = {price: 100};
  const makeCart = () => freshCart ? {price: 100} : shared;
  const applyCoupon = () => { makeCart().price -= 20; };
  const testPrice = () => makeCart().price;
  if (couponFirst) applyCoupon();
  const observed = testPrice();
  if (!couponFirst) applyCoupon();
  return observed;
}

function demonstrate() {
  const coupon = find('[data-coupon]').checked;
  const fresh = find('[data-fresh]').checked;
  const price = replay(coupon, fresh);
  const note = fresh ? 'Every test gets a fresh cart.' :
    coupon ? 'The previous test left a coupon on this cart.' : 'The price check ran before the coupon.';
  const result = find('[data-result]');
  result.textContent=note;find('#total').textContent='₹'+price;
  find('#verdict').textContent=price===100?'Passed':'Failed';
  find('.proof').classList.toggle('clear',price===100);
  result.dataset.pass = String(price === 100);
  find('[data-case-line]').textContent = fresh ? '“A fresh cart! I knew the ghost was innocent.”'
    : coupon ? '“That coupon followed us into the next test.”' : '“Wait. Run the coupon test first.”';
}
find('[data-demo]').hidden = false;
find('[data-demo]').addEventListener('change', demonstrate);
demonstrate();

const evidence = {
  scholar: {
    clue: 'Mana analysis finds three weeks of Frostbane in the heir’s system. Something he consumed every day carried the poison.',
    line: '“Three weeks? Then we need his daily routine.”'
  },
  fixer: {
    clue: 'The shipment passed through three intermediaries. The last payment came in gold minted by the royal treasury.',
    line: '“I know those coins. My allowance comes in those.”'
  },
  inquisitor: {
    clue: 'A royal file names an agent called the Gentle Hand, placed in the Northern Duchy twenty years ago. The real name is missing.',
    line: '“Twenty years is a long time to keep one secret.”'
  }
};
find('[data-guilds]').hidden = false;
function selectGuild() {
  const choice = find('input[name="guild"]:checked');
  if (!choice) return;
  const record = evidence[choice.value];
  find('[data-evidence]').textContent = record.clue;
  const sheet=find('.clue');
  sheet.dataset.guild=choice.value;
  find('#exhibit').textContent={scholar:'I   /   Toxicology',fixer:'II   /   Treasury ledger',inquisitor:'III   /   Sealed file'}[choice.value];
  if(!document.documentElement.classList.contains('still'))sheet.animate([{opacity:.1,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:320});
  find('[data-velaris-line]').textContent = record.line;
}
selectGuild();
find('[data-guilds]').addEventListener('change', selectGuild);

const wake = find('[data-wake]');
wake.hidden = false;
wake.addEventListener('click', () => {
  const awake = find('.asleep .sprite').classList.toggle('reader');
  find('.asleep .sprite').classList.toggle('sleeping', !awake);
  find('.asleep .sprite').setAttribute('aria-label', awake ? 'Aster reads with both paws holding a book.' : 'Aster is asleep, hugging a biscuit.');
  find('[data-answer]').textContent = awake ? '“Five more pages.”' : '';
  wake.textContent = awake ? 'Let him sleep' : 'Wake the prince';
});



// A scene is pinned for one chapter only. No wheel, touch or keyboard scroll interception.
(()=>{
const root=document.documentElement, reduce=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=n=>Math.min(1,Math.max(0,n));
const ease=n=>{n=clamp(n);return n*n*(3-2*n)};
const beat=(n,a,b)=>ease((n-a)/(b-a));
const all=(s,el=document)=>Array.from(el.querySelectorAll(s));
const prop=(el,key,value)=>{
 const name='--'+key, next=value.toFixed(4);
 if(el.style.getPropertyValue(name)!==next)el.style.setProperty(name,next);
};
let seed=711;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const petals=[],snow=[],paper=[];
function parts(sel,count,list){
 const layer=find(sel);
 for(let i=0;i<count;i++){
  const el=document.createElement('i'),x=random()*100,y=random()*100,z=random();
  el.style.left=x+'%';el.style.top=y+'%';
  if(list===snow){el.style.width=el.style.height=(1.4+z*z*5)+'px';el.style.opacity=.34+.6*z}
  layer.append(el);list.push({el,x,y,z});
 }
}
parts('.petals',16,petals);parts('.papers',10,paper);parts('.flurries',76,snow);
const rail=find('#train'),rod=find('#rod'),plume=find('#steam'),vapor=[];
for(let i=0;i<30;i++){
 const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
 plume.append(c);vapor.push(c);
}
const ink=find('.print'),milestones=all('#experience li'),tracks=['velaris','blob','nyxoria','pahaar','flakehunter'];
let held=false;
function mark(n){
 if(ink.dataset.key===tracks[n])return;
 ink.dataset.key=tracks[n];milestones.forEach((item,i)=>item.classList.toggle('hot',n===i));
 if(!root.classList.contains('still'))ink.animate([{transform:'rotate(-8deg) translateX(-12px)',opacity:.36},{transform:'rotate(-4deg)',opacity:1}],{duration:380,easing:'ease-out'});
}
milestones.forEach((item,i)=>{
 item.addEventListener('pointerenter',()=>{held=true;mark(i)});
 item.addEventListener('pointerleave',()=>held=false);
 item.addEventListener('focusin',()=>{held=true;mark(i)});
 item.addEventListener('focusout',()=>held=false);
});
mark(0);
all('[data-notes]').forEach(b=>{
 const d=find('#notes-'+b.dataset.notes);
 b.onclick=()=>{d.showModal();d.scrollTop=0};
 d.addEventListener('click',ev=>{const r=d.getBoundingClientRect();if(ev.target===d&&(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom))d.close()});
});
const buttons=find('[data-reading]'),nyx=find('#nyxoria');
function quiet(value){
 nyx.classList.toggle('quiet',value); buttons.textContent=value?'Restore the room':'Quiet mode';
 buttons.setAttribute('aria-pressed',value);
 find('[data-library-line]').textContent=value?'“I can whisper. See? I’m doing it right now.”':'“I marked my favourite paragraph. You may borrow it.”';
}
buttons.onclick=()=>quiet(!nyx.classList.contains('quiet'));
function returnCheck(){
 const taken=find('[data-reserved]').checked;
 find('.ticket').classList.toggle('full',taken);
 find('#capacity').textContent=taken?'Full':'1 left';
 const out=find('[data-return]');out.dataset.pass=String(!taken);
 out.textContent=taken?'Family B can get there, but there’s no seat home. Pick another date.':'Family B can still reserve a round trip.';
 find('[data-train-line]').textContent=taken?'“I could carry them. For eleven seconds.”':'“Did you plan the way back?”';
}
find('[data-reserved]').addEventListener('change',returnCheck);
returnCheck();
const index=all('#menu a[href^="#"]').map(a=>[a,find(a.getAttribute('href'))]);
const chapters=all('.sequence').map((el,i)=>{
 const f=el.querySelector('.frame'),b=el.querySelector('[data-turn]'),demo=el.querySelector('.perform,.punch');
 const ch={el,f,b,demo,i,dirty:true,label:b.firstChild.textContent,force:null,opened:null,scroll:0};
 b.addEventListener('click',()=>{
  if(!enabled||ch.scroll<1){
   ch.force=ch.opened?0:1;if(!i)ch.force=1;
   ch.dirty=true;paint();return;
  }
  const offset=el.getBoundingClientRect().top+scrollY-ch.pin;
  const target=ch.opened?0:ch.scroll*.89;
  const byKey=b.matches(':focus-visible');
  if(byKey&&!ch.opened) ch.pending=true;
  window.scrollTo({top:offset+target,behavior:'smooth'});
 });
 return ch;
});
const sky=find('#skills'),desk=find('#about'),record=find('#experience');
const navBar=find('.mast');
// The viewpoint changes with the scroll, including yaw, bank, and wing articulation.
const sweep=find('.sweep'),wings=sweep.querySelector('canvas');
let dragon,attempted=false,poseFrame=-1;
function bank(d){
  const z=clamp((d-.37)/.82);
  sweep.style.transform='translate3d('+(119-156*z)+'cqw,'+(14+Math.sin(z*3.2)*6)+'cqh,0) translate(-50%,-50%) scale('+(.5+1.4*z)+')';
  if(!enabled||z>=1||z<.015)return;
  if(!attempted){
    attempted=true;
    try{dragon=window.createDragon(wings)}catch{dragon=null}
    sweep.classList.toggle('has-wings',!!dragon);
  }
  const frame=Math.round(z*220);
  if(!dragon||poseFrame===frame)return;
  poseFrame=frame;
  dragon.draw({time:.7+z*3.1,x:.43,y:.5,size:.093,yaw:-1.35+.56*Math.sin(z*4),bank:-.27+Math.sin(z*6)*.4,pitch:.05-.12*Math.cos(z*4)});
}
function decorate(ch,p,t){
 const drift=t*.65+p;
 if(ch.i===0){
  for(const {el,x,y,z} of petals){
   const a=(1-z*.45);
   el.style.transform=`translate(${(1-drift)*32*a}vw,${(drift-1)*27*(z+.4)}vh) rotate(${230*drift+x*4}deg) scale(${.3+z*1.25})`;
  }
 }else if(ch.i===1){
  for(const [i,{el,x,y,z}] of paper.entries()){
   if(!el.dataset.placed){el.style.left=(3+i*5.6)+'%';el.dataset.placed='1'}
   el.style.transform=`translate3d(${Math.sin(5*drift+z*6)*14}vw,${(1-drift)*67-29+z*45}vh,${(z-.5)*560}px) rotateZ(${z*290+drift*110}deg) rotateX(${x*3-200*drift}deg)`;
  }
 }else if(ch.i===2){
  bank(drift);
  const v=t*736+1080*p;
  rail.setAttribute('transform','translate('+(250+v)+',153)');
  rod.setAttribute('transform','translate('+Math.sin(v/14)*4+','+Math.cos(v/14)*4+')');
  vapor.forEach((c,i)=>{
    const u=(i/30+drift*.9)%1;
    c.setAttribute('cx',-26-450*u*u);
    c.setAttribute('cy',-12-94*(1-Math.exp(-7*u))+9*Math.sin(u*18+drift*4));
    c.setAttribute('r',6+30*u+6*Math.sin(i*3)*u);
    c.setAttribute('opacity',1-u*u);
  });
  for(const {el,x,y,z} of snow)el.style.transform=`translate3d(${Math.sin(z*10+drift*3)*4}vw,${(drift-1)*(z+.22)*32}vh,0)`;
 }
}
// Read all sticky-frame geometry before making any style changes.
function measure(ch){
 const {el,f}=ch;
 if(ch.dirty){
   const y=parseFloat(getComputedStyle(f).top);
   ch.pin=Number.isFinite(y)?y:64;
   ch.scroll=el.offsetHeight-f.offsetHeight+parseFloat(getComputedStyle(el).marginBottom);
 }
 ch.rect=el.getBoundingClientRect();
}
function position(ch,delta){
 const {el,f,b,demo,i}=ch;
 const r=ch.rect,top=ch.pin;
 if((r.top>innerHeight+80 || r.bottom<0)&&!ch.dirty){ch.snap=true;return}
 const target=enabled&&ch.scroll>=1?clamp((top-r.top)/ch.scroll):(ch.force??(enabled?0:1));
 const arrival=enabled?clamp((innerHeight-r.top)/(innerHeight-top)):1;
 // Dampen small wheel steps, never delay deep links, restores, or reduced motion.
 const instant=!enabled||ch.dirty||ch.snap||ch.scroll<1||Math.abs(ch.progress-target)>.46;
 const follow=(from,to)=>{
   if(instant||from==null||Math.abs(from-to)<.00045)return to;
   queue();
   return from+(to-from)*(1-Math.exp(-delta/62));
 };
 const p=ch.progress=follow(ch.progress,target);
 const t=ch.arrival=follow(ch.arrival,arrival);
 ch.snap=false;
 const sig=p.toFixed(5)+':'+t.toFixed(5);
 if(sig===ch.prev&&!ch.dirty)return;
 ch.prev=sig;
 ch.dirty=false;
 const opening=i===0?beat(p,.32,.70):beat(p,.22,.78);
 const object=i===0?opening:beat(p,.035,.46);
 const cut=beat(p,.035,.37);
 prop(el,'p',p);prop(el,'arrival',ease(t));prop(el,'cut',cut);
 prop(el,'object',object);prop(el,'open',opening);prop(el,'verso',beat(opening,.58,.98));prop(el,'bang',Math.sin(opening*Math.PI)*.68);prop(el,'shade',object*.43);
 if(i===1&&p<.13&&nyx.classList.contains('quiet'))quiet(false);
 const ready=opening>.84;
 if(ch.opened!==ready){
  demo.inert=!ready;
  if(!i){
    find('.boast').inert=ready;find('.skipstory').hidden=ready;
  }else{
    b.firstChild.textContent=ready?['','Close the book ','Put the ticket away ','Hide the receipt ','Close the letter '][i]:ch.label;
    b.lastElementChild.textContent=ready?'↖':'↘';
    b.setAttribute('aria-expanded',ready);
    b.hidden=!enabled;
  }
  ch.opened=ready;
 }
 if(ready&&ch.pending){
   demo.querySelector('input,button')?.focus({preventScroll:true});ch.pending=false;
 }
 decorate(ch,p,t);
}
let frameId=0,lastTick=0;
function paint(now=performance.now()){
 if(frameId)cancelAnimationFrame(frameId);
 frameId=0;
 const delta=Math.max(1,Math.min(34,now-lastTick));
 lastTick=now;
 for(const ch of chapters)measure(ch);
 const top=64;
 const view=innerHeight;
 
 const read=clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-view));
 prop(navBar,'percent',read);
 let current;
 for(const [a,section] of index){
  const bounds=section.getBoundingClientRect();
  if(bounds.top<view*.37&&bounds.bottom>view*.37)current=a;
 }
 for(const [a] of index){
  if(a===current){if(!a.hasAttribute('aria-current'))a.setAttribute('aria-current','location')}
  else if(a.hasAttribute('aria-current'))a.removeAttribute('aria-current');
 }
 for(const ch of chapters)position(ch,delta);
 for(const scene of [sky,desk]){
   const r=scene.getBoundingClientRect();
   if(r.top>view||r.bottom<0)continue;
   prop(scene,'seen',enabled?ease((view-r.top)/Math.max(view,r.height)):1);
 }
 if(!held&&record.getBoundingClientRect().top<view&&record.getBoundingClientRect().bottom>0){
   let distance=Infinity,selected=0;
   milestones.forEach((item,i)=>{
     const r=item.getBoundingClientRect(),d=Math.abs(r.top+.5*r.height-view*.48);
     if(d<distance){distance=d;selected=i}
   });
   mark(selected);
 }
}
function queue(){if(!frameId)frameId=requestAnimationFrame(paint)}
let enabled;
function setup(){
 const active=!root.classList.contains('motion-paused')&&!reduce.matches;
 const prev=enabled;
 if(prev===active)return;
 const anchor=prev===undefined?null:[...chapters.map(c=>c.el),desk,sky,record,find('#contact')].find(el=>{
    const r=el.getBoundingClientRect();return r.top<innerHeight*.5&&r.bottom>=innerHeight*.5});
 const offset=anchor?anchor.getBoundingClientRect().top:0;
 enabled=active;root.classList.toggle('live',active);
 for(const ch of chapters){ch.dirty=true;ch.force=null;ch.opened=null;}
 if(anchor){
   const scene=chapters.find(ch=>ch.el===anchor);
   const shift=scene?scene.pin:offset;
   scrollTo({top:scrollY+anchor.getBoundingClientRect().top-shift,behavior:'instant'});
 }
 paint();
}
document.addEventListener('starlight-motion',setup);
reduce.addEventListener('change',setup);
addEventListener('scroll',queue,{passive:true});
addEventListener('resize',()=>{chapters.forEach(c=>c.dirty=true);queue()});
addEventListener('pageshow',queue);
setup();
})();

