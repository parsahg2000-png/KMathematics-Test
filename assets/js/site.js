(()=>{
const d=document,B=d.body,R=B.dataset.root||'',N=B.dataset.nav||'';
const K=window.K={
  root:R,
  fa:n=>String(n).replace(/\d/g,c=>'۰۱۲۳۴۵۶۷۸۹'[c]),
  esc:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  math(el){const M=window.MathJax;if(M&&M.startup&&M.startup.promise)M.startup.promise=M.startup.promise.then(()=>M.typesetPromise([el])).catch(()=>{})},
  loadMath(){
    if(window.MathJax)return;
    window.MathJax={tex:{inlineMath:[['$','$'],['\\(','\\)']]},startup:{typeset:false}};
    const s=d.createElement('script');
    s.src='https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-svg.js';
    s.onload=()=>K.math(d.body);
    d.head.appendChild(s);
  }
};

const L=[['exam','آزمون','exams.html'],['bank','بانک سوالات','questions.html'],['blog','وبلاگ','blog.html']];
const nav=a=>`<nav aria-label="${a}">${L.map(([k,t,h])=>`<a href="${R+h}"${k===N?' aria-current="page"':''}>${t}</a>`).join('')}</nav>`;
B.insertAdjacentHTML('afterbegin',`<header><div class="wrap"><a class="brand" href="${R}index.html" aria-label="KMathematics، صفحه‌ی اصلی"><span class="logo" role="img" aria-label="لوگوی KMathematics"></span><b>KMathematics</b></a>${nav('منوی اصلی')}</div></header>`);
B.insertAdjacentHTML('beforeend',`<footer><div class="wrap"><span class="logo" role="img" aria-label="لوگوی KMathematics"></span>${nav('پیوندهای پایین صفحه')}<hr class="rule"><p>© ${K.fa(new Date().getFullYear())} KMathematics</p></div></footer>`);

const ls=d.getElementById('list');
if(ls){
  const items=window[ls.dataset.src]||[];
  ls.innerHTML=items.length
    ?`<div class="idx">${items.map(x=>{
        const pdf=/\.pdf$/i.test(x.file),m=[pdf&&'PDF',x.topic,x.level,x.questions&&K.fa(x.questions)+' سوال',x.minutes&&K.fa(x.minutes)+' دقیقه',x.date].filter(Boolean).join('، ');
        return `<a class="row" href="${R+K.esc(x.file)}"${pdf?' target="_blank" rel="noopener"':''}><div><h3>${K.esc(x.title)}</h3>${x.desc?`<p>${K.esc(x.desc)}</p>`:''}</div>${m?`<small>${K.esc(m)}</small>`:''}</a>`;
      }).join('')}</div>`
    :`<div class="empty"><svg class="orb" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="9" fill="none" stroke="#d4a24a" stroke-width="1.4"/><ellipse cx="32" cy="32" rx="29" ry="10.5" fill="none" stroke="#d4a24a" stroke-width="1.4" transform="rotate(-24 32 32)"/><circle cx="55.5" cy="21.5" r="2.6" fill="#f5dc96"/></svg><b>${K.esc(ls.dataset.empty||'')}</b><p>این بخش به‌زودی راه‌اندازی می‌شه.</p><a class="btn s" href="${R}index.html">برگشت به صفحه‌ی اصلی</a></div>`;
}

d.querySelectorAll('[data-count]').forEach(s=>{
  const c=(window[s.dataset.count]||[]).length;
  s.textContent=c?K.fa(c)+' '+s.dataset.unit:'به‌زودی';
});

const bg=d.querySelector('.bg'),mq=matchMedia('(prefers-reduced-motion:reduce)');
let q=0;
if(bg)addEventListener('scroll',()=>{
  if(q||mq.matches)return;
  q=requestAnimationFrame(()=>{q=0;const y=scrollY;if(y<innerHeight*1.5)bg.style.transform='translate3d(0,'+y*.22+'px,0)'});
},{passive:true});
})();
