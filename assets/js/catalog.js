(() => {
 const db=window.kmSupabase, list=document.getElementById('list'), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 if(!db||!list){if(list)list.textContent='اتصال به سامانه برقرار نشد.';return;}
 const fa=n=>String(n).replace(/\d/g,c=>'۰۱۲۳۴۵۶۷۸۹'[c]);
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 async function fetchWithRetry(make){
  let last;
  for(let i=0;i<3;i++){
   try{const r=await make();if(r.error)throw r.error;return r;}
   catch(e){last=e;if(i<2)await wait(700*(i+1));}
  }
  throw last||new Error('Network error');
 }

 async function run(){
  if(document.body.dataset.nav==='exam'){
   const {data}=await fetchWithRetry(()=>db.from('exams').select('id,title,description,minutes,questions').order('created_at',{ascending:false}));
   list.innerHTML=data.length?'<div class="idx">'+data.map(x=>'<a class="row" href="exam.html?id='+encodeURIComponent(x.id)+'"><div><h3>'+esc(x.title)+'</h3><p>'+esc(x.description||'')+'</p></div><small>'+fa((x.questions||[]).length)+' سؤال · '+(x.minutes?fa(x.minutes)+' دقیقه':'بدون محدودیت زمان')+'</small></a>').join('')+'</div>':'<div class="empty"><b>هنوز آزمونی اضافه نشده</b><p>به‌زودی آزمون‌های جدید این‌جا قرار می‌گیرن.</p></div>';
  }else{
   const {data}=await fetchWithRetry(()=>db.from('question_bank').select('id,title,topic,level,description,file_path').order('created_at',{ascending:false}));
   list.innerHTML=data.length?'<div class="idx">'+data.map(x=>{const p=String(x.file_path||'').replace(/^\/+|\/+$/g,'');const valid=/^pdfs\/[A-Za-z0-9_ .()\-\u0600-\u06FF]+\.pdf$/i.test(p)&&!p.includes('..');const u=valid?new URL(p,document.baseURI).href:'#';return '<a class="row" href="'+esc(u)+'" '+(valid?'download':'aria-disabled="true"')+'><div><h3>'+esc(x.title)+'</h3><p>'+esc(x.description||'')+'</p></div><small>'+esc(x.topic||'')+(x.level?' · '+esc(x.level):'')+' · '+(valid?'دانلود PDF':'مسیر نامعتبر')+'</small></a>';}).join('')+'</div>':'<div class="empty"><b>هنوز فایلی اضافه نشده</b><p>فایل‌های PDF این‌جا قرار می‌گیرن.</p></div>';
  }
 }
 run().catch(error=>{const message=/failed to fetch|networkerror|load failed/i.test(error?.message||'')?'ارتباط با سرور برقرار نشد. اتصال اینترنت یا دسترسی به Supabase را بررسی کن.':(error?.message||'خطای نامشخص');list.innerHTML='<p class="err">دریافت اطلاعات ناموفق بود: '+esc(message)+'</p><button class="btn s" id="retry-catalog" type="button">تلاش دوباره</button>';document.getElementById('retry-catalog').onclick=()=>{list.textContent='در حال تلاش دوباره…';run().catch(()=>{list.innerHTML='<p class="err">هنوز ارتباط برقرار نشد. کمی بعد دوباره امتحان کن.</p>';});};});
})();