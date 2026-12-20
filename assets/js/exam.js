(()=>{
const E=window.EXAM,K=window.K,app=document.getElementById('app'),n=E.questions.length,{fa,esc}=K;
let i=0,ans=Array(n).fill(-1),left=0,tm=0;
if(/\$|\\\(/.test(JSON.stringify(E)))K.loadMath();
const clock=s=>fa(String(Math.floor(s/60)).padStart(2,'0'))+':'+fa(String(s%60).padStart(2,'0'));
const $=id=>document.getElementById(id);
const lab=(q,k)=>q.options?esc(q.options[k]):'گزینه‌ی '+fa(k+1);
const body=q=>q.image_url?`<img class="qimg" src="${esc(q.image_url)}" alt="تصویر سؤال">`:q.img?`<img class="qimg" src="${K.root+esc(q.img)}" alt="تصویر سؤال">`:`<p class="q">${esc(q.q)}</p>`;

function shell(h){
  app.innerHTML=`<div class="sub"><div class="wrap"><h1 class="gold">${esc(E.title)}</h1>${E.desc?`<p>${esc(E.desc)}</p>`:''}</div></div><div class="wrap"><div class="xp">${h}</div></div>`;
  K.math(app);
}
function intro(){
  clearInterval(tm);
  shell(`<ul class="facts"><li><b>${fa(n)}</b> سوال</li>${E.minutes?`<li><b>${fa(E.minutes)}</b> دقیقه</li>`:''}</ul><p class="mut">برای هر سوال یه گزینه رو انتخاب کن. می‌تونی بین سوال‌ها جابه‌جا بشی و آخر، نتیجه رو با پاسخ درست ببینی.</p><button class="btn p" id="go">شروع آزمون</button>`);
  $('go').onclick=()=>{i=0;ans.fill(-1);left=(E.minutes||0)*60;if(E.minutes)tm=setInterval(tick,1000);ask()};
}
function tick(){
  left--;
  const t=$('t');
  if(t){t.textContent=clock(Math.max(left,0));t.classList.toggle('low',left<=60)}
  if(left<=0)end();
}
function ask(){
  const q=E.questions[i];
  const opts=q.options
    ?`<div class="opts">${q.options.map((o,k)=>`<button class="opt${ans[i]===k?' on':''}" data-k="${k}"><span class="n">${fa(k+1)}</span>${esc(o)}</button>`).join('')}</div>`
    :`<div class="picks">${Array.from({length:q.choices||E.choices||4},(_,k)=>`<button class="opt pick${ans[i]===k?' on':''}" data-k="${k}" aria-label="گزینه‌ی ${fa(k+1)}">${fa(k+1)}</button>`).join('')}</div>`;
  shell(`<div class="bar"><span style="width:${(i+1)/n*100}%"></span></div><div class="top"><span>سوال ${fa(i+1)} از ${fa(n)}</span>${E.minutes?`<span class="time${left<=60?' low':''}" id="t">${clock(Math.max(left,0))}</span>`:''}</div>${body(q)}${opts}<div class="nav2"><button class="btn s" id="pv"${i?'':' disabled'}>قبلی</button><button class="btn p" id="nx">${i<n-1?'بعدی':'پایان آزمون'}</button></div>`);
  app.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{ans[i]=+b.dataset.k;app.querySelectorAll('.opt').forEach(x=>x.classList.toggle('on',x===b))});
  $('pv').onclick=()=>{i--;ask()};
  $('nx').onclick=()=>{if(i<n-1){i++;ask()}else finish()};
}
function finish(){
  const m=ans.filter(a=>a<0).length;
  if(m&&!confirm('به '+fa(m)+' سوال جواب ندادی. آزمون تموم بشه؟'))return;
  end();
}
function end(){
  clearInterval(tm);
  const ok=E.questions.filter((q,k)=>ans[k]===q.answer).length,p=Math.round(ok/n*100);
  shell(`<div class="score"><b class="gold">${fa(p)}٪</b><span>${fa(ok)} پاسخ درست از ${fa(n)} سوال</span></div><div class="rev">${E.questions.map((q,k)=>{
    const a=ans[k],c=a===q.answer;
    return `<article class="${c?'ok':'no'}"><h3>سوال ${fa(k+1)}</h3>${body(q)}<p>${a<0?'جواب ندادی.':'جواب تو: '+lab(q,a)}</p>${c?'':`<p>جواب درست: ${lab(q,q.answer)}</p>`}${q.solution?`<p class="sol">${esc(q.solution)}</p>`:''}</article>`;
  }).join('')}</div><div class="nav2"><button class="btn p" id="again">شروع دوباره</button><a class="btn s" href="${K.root}exams.html">همه‌ی آزمون‌ها</a></div>`);
  $('again').onclick=intro;
  scrollTo(0,0);
}
intro();
})();
