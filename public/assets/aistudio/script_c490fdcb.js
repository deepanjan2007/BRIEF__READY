/* BriefReady – runs fully in the browser. No API, no integrations. */
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const grab=(t,re)=>[...t.matchAll(new RegExp(re.source,'gi'))].map(m=>({s:m.index,e:m.index+m[0].length,x:m[0]}));
const uq=a=>a.filter((m,i)=>a.findIndex(o=>o.x.toLowerCase()===m.x.toLowerCase())===i);
const ok=(ev,v)=>({st:'confirmed',ev,v:v??ev.map(a=>a.x).join(', ')}),no=why=>({st:'missing',why}),hm=(ev,why)=>({st:'unclear',ev,why});
const TBC='To be confirmed';

const SAMPLES=[
"Hi! We need a modern website for our bakery ASAP. It should be clean and simple, with an online ordering option. We’ll send the photos later. Let me know what you need.",
"Please build a 5-page website (Home, About, Services, Gallery, Contact) with a contact form and WhatsApp button. Content and logo will be provided by us. Deadline is 20 December. Budget is $800. Two rounds of revisions included, delivered on WordPress.",
"Looking for someone to make an app for our students to track homework. It needs to be user-friendly and fast. We want to launch soon and the budget is flexible."];

/* ---------- patterns ---------- */
const MON='(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
const DATE=`(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MON}|${MON}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?|(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|next\\s+(?:week|month)|end\\s+of\\s+(?:the\\s+)?(?:week|month|year)|\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?)`;
const DL=new RegExp(`\\b(?:(?:by|before|until|on|due(?:\\s+on)?|deadline(?:\\s+is)?(?:\\s+on)?)\\s+(?:the\\s+)?${DATE}|(?:within|in)\\s+(?:\\d+|one|two|three|four|five|six|seven|ten|a\\s+couple\\s+of)\\s+(?:days?|weeks?|months?))`);
const WORD='(?:content|copy|text|photos?|images?|pictures?|videos?|logo|assets?)';
const CR=new RegExp(`\\b(?:(?:we|i|you|they|client)(?:['’]ll|\\s+will|\\s+can)?\\s+(?:provide|send|supply|share|write)[^.!?]{0,40}?${WORD}|${WORD}[^.!?]{0,30}?(?:provided|supplied|sent|written)\\s+by\\s+\\w+)`);

/* ---------- the fields every brief needs ---------- */
const F=[
{id:'type',label:'Deliverable',pr:1,q:'What exactly should we deliver: a website, a web app, branding, something else?',
 rule:t=>{const m=grab(t,/\b(?:e-?commerce (?:store|site|website)|online (?:store|shop)|landing page|web ?site|web ?app|mobile app|app|portfolio|blog|dashboard|logo|branding|software|platform)\b/);
  return m.length?ok([m[0]]):no('The request never says what should be delivered.')}},
{id:'pages',label:'Pages or screens',pr:1,q:'Which pages or screens are needed, and roughly how many?',
 rule:t=>{const m=grab(t,/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[\s-]*(?:pages?|screens?)\b/),n=uq(grab(t,/\b(?:home|about|services?|contact|gallery|pricing|portfolio|shop|faq)\b/));
  if(m.length)return ok([...m,...n],m[0].x+(n.length>1?` (${n.map(a=>a.x).join(', ')})`:''));
  return n.length>1?ok(n):no('No page count or page list is given.')}},
{id:'feat',label:'Key features',pr:2,q:'Which features must be in the first version, and which can wait?',
 rule:t=>{const m=uq(grab(t,/\b(?:contact form|login|sign[- ]?up|payments?|checkout|online ordering|ordering|booking|appointments?|shopping cart|cart|search|admin panel|newsletter|live chat|whatsapp(?: button)?|multi-?language|seo|analytics|notifications?|map|testimonials?|reviews?)\b/));
  return m.length?ok(m):no('No specific features are listed.')}},
{id:'content',label:'Content and assets',pr:1,q:'Who will provide the text, photos and logo, and by what date?',
 rule:t=>{const m=grab(t,CR),w=grab(t,new RegExp(`\\b${WORD}\\b`));
  if(m.length){const e=m[0];return /later|soon|eventually|tbd|sometime/i.test(t.slice(e.s,e.e+30))?hm([e],'Who provides it is stated, but “later” gives no date.'):ok([e])}
  return w.length?hm([w[0]],'Content is mentioned, but not who provides it or when.'):no('Nothing says who writes the text or supplies photos and logo.')}},
{id:'date',label:'Deadline',pr:1,q:'What is the exact delivery date, and is anything tied to it (a launch, an event)?',
 rule:t=>{const d=grab(t,DL);if(d.length)return ok([d[0]]);
  const v=grab(t,/\b(?:asap|as soon as possible|urgent(?:ly)?|right away|immediately|soon|quick(?:ly)?|rush)\b/);
  return v.length?hm([v[0]],`“${v[0].x}” is not a date, so people will read it differently.`):no('No deadline or timeframe is given.')}},
{id:'budget',label:'Budget',pr:2,q:'What is the budget or price range, and how is it paid (fixed price, milestones)?',
 rule:t=>{const m=grab(t,/(?:[$£€₹]\s?\d[\d,]*(?:\.\d+)?\s?k?|\b(?:usd|inr|eur|gbp|rs\.?)\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*\s?(?:dollars|usd|inr|rupees|euros)\b)/);
  if(m.length)return ok([m[0]]);
  const b=grab(t,/\b(?:budget|affordable|cheap|low[- ]cost)\b[^.,;!?]{0,22}/);
  return b.length?hm([b[0]],'A budget is hinted at, but no amount or range is given.'):no('No budget or price range is mentioned.')}},
{id:'tech',label:'Platform and hosting',pr:2,q:'Is a platform or tool required (WordPress, Shopify, …)? Who owns hosting and the domain?',
 rule:t=>{const m=uq(grab(t,/\b(?:wordpress|shopify|wix|webflow|squarespace|react|angular|vue|next\.?js|django|laravel|flutter|react native|ios|android|html|figma)\b/));
  return m.length?ok(m):no('No platform, tech stack or hosting preference is stated.')}},
{id:'aud',label:'Target audience',pr:3,q:'Who will use this, and what should they be able to do?',
 rule:t=>{const m=grab(t,/\b(?:for|target(?:ing)?|aimed at)\s+(?:our|my|the|its|young|local)?\s*(?:[a-z-]+\s+){0,2}?(?:customers|clients|students|users|visitors|members|patients|readers|teachers|parents|shoppers|audience)\b/);
  return m.length?ok([m[0]]):no('The request does not say who the end users are.')}},
{id:'done',label:'Definition of done',pr:1,q:'How will we know it is finished? Who approves it, and how many revision rounds are included?',
 rule:t=>{const m=grab(t,/\b(?:(?:\d+|one|two|three|four|five|unlimited)\s+(?:rounds?\s+of\s+)?revisions?|sign[- ]?off|acceptance criteria|definition of done)\b/);
  return m.length?ok([m[0]]):no('Nothing says how completion or approval is decided, a common source of disputes.')}},
{id:'brand',label:'Brand and style references',pr:3,q:'Do you have a logo, colours, fonts or example sites we should follow?',
 rule:t=>{const m=uq(grab(t,/\b(?:logo|brand (?:colou?rs|guidelines|kit)|style ?guide|colou?r (?:palette|scheme)|fonts?|reference sites?)\b|#[0-9a-f]{6}\b/));
  return m.length?ok(m):no('No logo, colours or style references are mentioned.')}}
];

/* vague words: [pattern, why, question, priority] */
const VAG=[
[/\b(?:modern|sleek|stylish|stunning|beautiful|attractive|eye-catching|premium|clean|minimal(?:ist)?)\b/,'is subjective and can mean many different looks.','Which 2–3 websites or apps do you like, and what do you like about them?',2],
[/\b(?:simple|easy|intuitive|user-friendly|seamless|fast)\b/,'cannot be measured as written.','What are the main things a user must do, and what counts as “easy” or “fast” for them?',2],
[/\b(?:quick|quickly|asap|urgent|urgently|soon|rush)\b/,'is not a date.','What is the exact deadline?',1],
[/\b(?:professional|high[- ]quality)\b/,'sets no standard to build or test against.','What would “done well” look like? Can you share an example?',3],
[/\b(?:flexible|robust|scalable|secure|etc)\b/,'leaves the scope open.','Please list exactly what is included, and what is not.',2]
];

function analyze(t){
  const out=F.map(f=>({id:f.id,label:f.label,pr:f.pr,q:f.q,...f.rule(t)}));
  const used=out.flatMap(o=>o.ev||[]),seen=new Set();let n=0;
  VAG.forEach(([re,why,q,pr])=>grab(t,re).forEach(m=>{
    const k=m.x.toLowerCase();
    if(seen.has(k)||n>=6||used.some(u=>m.s<u.e&&m.e>u.s))return;
    seen.add(k);used.push(m);n++;
    out.push({id:'v'+n,label:`Vague: “${m.x}”`,pr,q,st:'unclear',ev:[m],why:`“${m.x}” ${why}`,vague:1});
  }));
  return out;
}

/* ---------- state + rendering ---------- */
let R=[],T='',D={},active='brief',filter='all';
const LBL={confirmed:'Confirmed',unclear:'Unclear',missing:'Missing'},PRI=['','High','Medium','Low'],ORD={confirmed:0,unclear:1,missing:2};
const cnt=s=>R.filter(r=>r.st===s).length;

function orig(){
  const rs=R.filter(r=>r.ev&&r.st!=='missing').flatMap(r=>r.ev.map(e=>({...e,k:r.st[0],id:r.id}))).sort((a,b)=>a.s-b.s);
  let h='',p=0;
  for(const r of rs){if(r.s<p)continue;h+=esc(T.slice(p,r.s))+`<mark class="${r.k}" data-f="${r.id}">${esc(T.slice(r.s,r.e))}</mark>`;p=r.e}
  $('#orig').innerHTML=h+esc(T.slice(p));
}

function list(){
  $('#flt').innerHTML=[['all','All',R.length],['confirmed','Confirmed',cnt('confirmed')],['unclear','Unclear',cnt('unclear')],['missing','Missing',cnt('missing')]]
    .map(([k,l,c])=>`<button class="chip${filter===k?' on':''}" data-k="${k}">${l} (${c})</button>`).join('');
  $('#list').innerHTML=R.filter(r=>filter==='all'||r.st===filter).sort((a,b)=>ORD[a.st]-ORD[b.st]).map((r,i)=>
    `<article class="f ${r.st}" data-f="${r.id}" style="--d:${i*40}ms"><div class="ft"><span class="tag">${LBL[r.st]}</span><b>${esc(r.label)}</b>${r.st==='confirmed'?'':`<span class="pri">${PRI[r.pr]} priority</span>`}</div>`
    +(r.ev?`<p class="qt">“${esc(r.ev.slice(0,4).map(e=>e.x).join('” “'))}”</p>`:'')
    +(r.why?`<p class="why">${esc(r.why)}</p>`:'')
    +(r.st==='confirmed'?'':`<p class="ask"><b>Ask:</b> ${esc(r.q)}</p>`)+`</article>`).join('');
}

/* editable outputs: only confirmed details are filled in, the rest says "To be confirmed" */
function docs(){
  const core=R.filter(r=>!r.vague),vag=R.filter(r=>r.vague),open=R.filter(r=>r.st!=='confirmed');
  const val=r=>r.st==='confirmed'?cap(r.v):TBC;
  const brief=`PROJECT BRIEF (DRAFT)\nBuilt only from details the client confirmed. Everything else is marked "${TBC}".\n\n`
    +core.map(r=>`${r.label}: ${val(r)}`).join('\n')
    +(vag.length?`\n\nVague wording to define with the client: ${vag.map(r=>`“${r.ev[0].x}”`).join(', ')} (${TBC})`:'')
    +`\n\nClient’s original request:\n“${T}”`;
  const yes=core.filter(r=>r.st==='confirmed').flatMap(r=>r.id==='feat'?r.ev.map(e=>`[ ] ${cap(e.x)}`):[`[ ] ${r.label}: ${cap(r.v)}`]);
  const todo=open.map(r=>`[ ] ${r.vague?'Define '+r.label.slice(7):r.label} (${TBC})`);
  const list=`DELIVERABLES CHECKLIST\n\nConfirmed by the client\n${yes.join('\n')||'Nothing confirmed yet'}\n\nNeeds the client’s answer\n${todo.join('\n')||'Nothing outstanding'}`;
  const seen=new Set(),qs=open.slice().sort((a,b)=>a.pr-b.pr).filter(r=>!seen.has(r.q)&&seen.add(r.q)).slice(0,8);
  let n=0;
  const body=[1,2,3].map(p=>{const x=qs.filter(r=>r.pr===p);return x.length?`${['High','Medium','Low'][p-1]} priority\n`+x.map(r=>`${++n}. ${r.q}`).join('\n'):''}).filter(Boolean).join('\n\n');
  return{brief,list,ask:`Hi! Thanks for sending this over. Before we start, could you help with these questions? Most important first.\n\n${body||'Everything we need is already confirmed. Thank you!'}\n\nThanks!`};
}

function show(k){active=k;$('#doc').value=D[k];$$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===k))}

function num(el,to){let s=null;const f=t=>{s??=t;const p=Math.min((t-s)/800,1);el.textContent=Math.round(to*(1-(1-p)**3));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}

let tt;
function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('show'),2200)}

function run(){
  T=$('#req').value.trim();
  if(T.split(/\s+/).length<6)return toast('Paste a fuller request first. One or two sentences is enough.');
  R=analyze(T);filter='all';
  const C=cnt('confirmed'),U=cnt('unclear'),M=cnt('missing'),sc=Math.round((C+U/2)/R.length*100);
  $('#out').hidden=false;
  num($('#score'),sc);
  $('#verdict').textContent=sc<40?'not ready to start':sc<75?'a few answers needed':'nearly ready to build';
  $('#legend').innerHTML=`<span style="color:var(--gt)"><b>${C}</b> confirmed</span><span style="color:var(--yt)"><b>${U}</b> unclear</span><span style="color:var(--red)"><b>${M}</b> missing</span>`;
  $$('#meter i').forEach((el,i)=>el.style.setProperty('--w',[C,U,M][i]));
  orig();list();D=docs();show('brief');
  $('#out').scrollIntoView({behavior:'smooth'});
  if(sc>=75)confetti();
}

/* highlighter-coloured confetti when a request is nearly ready */
function confetti(){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const cols=['#ffe14d','#7be8a4','#ff7ab8','#4cc9f0','#a78bfa','#ff9f43'];
  for(let i=0;i<48;i++){
    const c=document.createElement('i');c.className='cf';
    c.style.cssText=`left:${Math.random()*100}vw;background:${cols[i%6]};--d:${Math.random()*.5}s;--x:${Math.random()*160-80}px`;
    document.body.append(c);setTimeout(()=>c.remove(),2900);
  }
}

/* ---------- events ---------- */
const hit=el=>{el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit')};
$('#go').onclick=run;
$('#req').addEventListener('input',e=>$('#count').textContent=e.target.value.trim().split(/\s+/).filter(Boolean).length+' words');
$('#req').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter')run()});
$('#clear').onclick=()=>{const r=$('#req');r.value='';r.dispatchEvent(new Event('input'));$('#out').hidden=true;r.focus()};
$$('[data-s]').forEach(b=>b.onclick=()=>{const r=$('#req');r.value=SAMPLES[b.dataset.s];r.dispatchEvent(new Event('input'));run()});
document.addEventListener('click',e=>{const k=e.target.closest('[data-k]');if(k){filter=k.dataset.k;list()}});
$('#list').onclick=e=>{const c=e.target.closest('.f');if(!c)return;$$(`mark[data-f="${c.dataset.f}"]`).forEach((m,i)=>{if(!i)m.scrollIntoView({block:'center',behavior:'smooth'});hit(m)})};
$('#orig').onclick=e=>{const m=e.target.closest('mark');if(!m)return;filter='all';list();const c=$(`.f[data-f="${m.dataset.f}"]`);c.scrollIntoView({block:'center',behavior:'smooth'});hit(c)};
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b){D[active]=$('#doc').value;show(b.dataset.t)}};
$('#reset').onclick=()=>{D=docs();show(active);toast('Draft reset to the generated version')};
$('#cp').onclick=async()=>{const v=$('#doc').value;try{await navigator.clipboard.writeText(v)}catch{$('#doc').select();document.execCommand('copy')}toast('Copied to clipboard')};
$('#dl').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('#doc').value],{type:'text/plain'}));a.download=`briefready-${active}.txt`;a.click();URL.revokeObjectURL(a.href)};
