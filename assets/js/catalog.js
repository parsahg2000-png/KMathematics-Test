(() => {
 const db=window.kmSupabase, list=document.getElementById('list'), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 if(!db||!list){if(list)list.textContent='اتصال به سامانه برقرار نشد.';return;}
 const fa=n=>String(n).replace(/\d/g,c=>'۰۱۲۳۴۵۶۷۸۹'[c]);
 async function run(){
  if(document.body.dataset.nav==='exam'){
   const {data,error}=await db.from('exams').select('id,title,description,minutes,questions').order('created_at',{ascending:false});
   if(error){list.innerHTML='<p class="err">دریافت آزمون‌ها ناموفق بود: '+esc(error.message)+'</p>';return;}
   list.innerHTML=data.length?'<div class="idx">'+data.map(x=>'<a class="row" href="exam.html?id='+encodeURIComponent(x.id)+'"><div><h3>'+esc(x.title)+'</h3><p>'+esc(x.description||'')+'</p></div><small>'+fa((x.questions||[]).length)+' سؤال · '+(x.minutes?fa(x.minutes)+' دقیقه':'بدون محدودیت زمان')+'</small></a>').join('')+'</div>':'<div class="empty"><b>هنوز آزمونی اضافه نشده</b><p>به‌زودی آزمون‌های جدید این‌جا قرار می‌گیرن.</p></div>';
  }else{
   const {data,error}=await db.from('question_bank').select('id,title,topic,level,description,file_path').order('created_at',{ascending:false});
   if(error){list.innerHTML='<p class="err">دریافت بانک سؤال ناموفق بود: '+esc(error.message)+'</p>';return;}
   list.innerHTML=data.length?'<div class="idx">'+data.map(x=>{const p=String(x.file_path||'').replace(/^\\/+|\\/+$/g,'');const valid=/^pdfs\\/[A-Za-z0-9_ .()\\-\\u0600-\\u06FF]+\\.pdf$/i.test(p)&&!p.includes('..');const u=valid?new URL(p,document.baseURI).href:'#';return '<a class="row" href="'+esc(u)+'" '+(valid?'download':'aria-disabled="true"')+'><div><h3>'+esc(x.title)+'</h3><p>'+esc(x.description||'')+'</p></div><small>'+esc(x.topic||'')+(x.level?' · '+esc(x.level):'')+' · '+(valid?'دانلود PDF':'مسیر نامعتبر')+'</small></a>';}).join('')+'</div>':'<div class="empty"><b>هنوز فایلی اضافه نشده</b><p>فایل‌های PDF این‌جا قرار می‌گیرن.</p></div>';
  }
 }
 run();
})();