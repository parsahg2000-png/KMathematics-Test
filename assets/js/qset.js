(()=>{
const S=window.QSET,K=window.K,app=document.getElementById('app'),{fa,esc}=K;
if(/\$|\\\(/.test(JSON.stringify(S)))K.loadMath();
app.innerHTML=`<div class="sub"><div class="wrap"><h1 class="gold">${esc(S.title)}</h1>${S.desc?`<p>${esc(S.desc)}</p>`:''}</div></div><div class="wrap qs">${S.questions.map((q,k)=>`<article><h3>سوال ${fa(k+1)}</h3><p class="q">${esc(q.q)}</p>${q.options?`<div class="opts">${q.options.map((o,j)=>`<div class="o${j===q.answer?' right':''}"><span class="n">${fa(j+1)}</span>${esc(o)}</div>`).join('')}</div>`:''}<button class="btn s">نمایش پاسخ</button><div class="ans" hidden>${q.options&&q.answer!=null?`<p>جواب درست: ${esc(q.options[q.answer])}</p>`:''}${q.solution?`<p class="sol">${esc(q.solution)}</p>`:''}</div></article>`).join('')}<a class="btn s" href="${K.root}questions.html">همه‌ی مجموعه‌ها</a></div>`;
app.querySelectorAll('article button').forEach(b=>b.onclick=()=>{
  const a=b.nextElementSibling;
  a.hidden=!a.hidden;
  b.textContent=a.hidden?'نمایش پاسخ':'پنهان کردن پاسخ';
  b.closest('article').classList.toggle('show',!a.hidden);
});
K.math(app);
})();
