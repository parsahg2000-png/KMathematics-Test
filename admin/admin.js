(() => {
  const app = document.getElementById('app');
  const db = window.kmSupabase;
  const BUCKET = 'question-pdfs';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const shell = html => { app.innerHTML = '<div class="sub"><div class="wrap"><h1 class="gold">پنل ادمین</h1><p>مدیریت KMathematics</p></div></div><div class="wrap">' + html + '</div>'; };
  const status = (s, bad=false) => { const el=document.getElementById('status'); if(el){el.textContent=s;el.className=bad?'err':'mut';} };
  let exams=[], banks=[], active='exams';
  const btn=(id,label,cls='s')=>'<button class="btn '+cls+'" id="'+id+'" type="button">'+label+'</button>';

  function login(note='') {
    shell('<form class="xp ad" id="login-form"><h2>ورود مدیر</h2><label>ایمیل<input class="in" id="email" type="email" autocomplete="username" required></label><label>رمز عبور<input class="in" id="password" type="password" autocomplete="current-password" required></label><button class="btn p" id="login-button">ورود به پنل</button><p id="status" class="err">'+esc(note)+'</p></form>');
    document.getElementById('login-form').addEventListener('submit',async e=>{
      e.preventDefault(); const b=document.getElementById('login-button'); b.disabled=true; status('در حال ورود…');
      const {error}=await db.auth.signInWithPassword({email:document.getElementById('email').value.trim(),password:document.getElementById('password').value});
      if(error){login(error.message==='Invalid login credentials'?'ایمیل یا رمز عبور اشتباه است.':error.message);return;}
      await checkAdmin();
    });
  }
  async function checkAdmin(){
    const {data:{user},error:ue}=await db.auth.getUser();
    if(ue||!user)return login('برای ادامه وارد حساب مدیر شو.');
    const {data,error}=await db.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
    if(error){shell('<section class="xp ad"><h2>خطا در بررسی دسترسی</h2><p class="err">'+esc(error.message)+'</p></section>');return;}
    if(!data){await db.auth.signOut();return login('این حساب دسترسی مدیر ندارد.');}
    await loadData(user);
  }
  async function loadData(user){
    shell('<section class="xp ad"><p class="mut">در حال بارگذاری اطلاعات…</p></section>');
    const [e,q]=await Promise.all([db.from('exams').select('*').order('created_at',{ascending:false}),db.from('question_bank').select('*').order('created_at',{ascending:false})]);
    if(e.error||q.error){shell('<section class="xp ad"><h2>خطا در دریافت اطلاعات</h2><p class="err">'+esc((e.error||q.error).message)+'</p><p class="mut">ساخت جدول‌ها، دسترسی Data API و سیاست‌های RLS را بررسی کن.</p></section>');return;}
    exams=e.data||[];banks=q.data||[];dashboard(user);
  }
  function dashboard(user){
    const examRows=exams.map(x=>'<div class="arow"><div><h3>'+esc(x.title)+'</h3><p>'+esc(x.description||'')+' · '+(x.questions||[]).length+' سؤال</p></div><div class="acts">'+btn('edit-e-'+esc(x.id),'ویرایش')+btn('del-e-'+esc(x.id),'حذف')+'</div></div>').join('')||'<p class="mut">هنوز آزمونی ثبت نشده است.</p>';
    const bankRows=banks.map(x=>'<div class="arow"><div><h3>'+esc(x.title)+'</h3><p>'+esc(x.topic||'')+' · '+esc(x.level||'')+'</p></div><div class="acts">'+btn('edit-q-'+esc(x.id),'ویرایش')+btn('open-q-'+esc(x.id),'مشاهده PDF')+btn('del-q-'+esc(x.id),'حذف')+'</div></div>').join('')||'<p class="mut">هنوز فایلی ثبت نشده است.</p>';
    shell('<section class="xp ad"><p class="mut">مدیر: <b dir="ltr">'+esc(user.email||'')+'</b></p><div class="tabs"><button id="tab-exams" class="'+(active==='exams'?'on':'')+'">مدیریت آزمون‌ها</button><button id="tab-bank" class="'+(active==='bank'?'on':'')+'">بانک سؤالات و PDF</button><button class="out" id="logout">خروج</button></div><div id="panel">'+(active==='exams'?examPanel(examRows):bankPanel(bankRows))+'</div><p id="status" class="mut" aria-live="polite"></p></section>');
    document.getElementById('tab-exams').onclick=()=>{active='exams';dashboard(user)};
    document.getElementById('tab-bank').onclick=()=>{active='bank';dashboard(user)};
    document.getElementById('logout').onclick=async()=>{await db.auth.signOut();login('با موفقیت خارج شدی.');};
    wire(user);
  }
  function examPanel(rows){
    return '<h2>افزودن آزمون</h2><form id="exam-form"><input type="hidden" id="eid"><label>عنوان آزمون<input class="in" id="etitle" required></label><label>توضیحات<input class="in" id="edesc"></label><div class="two"><label>مدت (دقیقه)<input class="in" id="emin" type="number" min="0" value="0"></label><label>تعداد گزینه‌ها<input class="in" id="echoices" type="number" min="2" max="6" value="4"></label></div><label>سؤال‌ها (JSON)<textarea class="in" id="equestions" rows="10" required placeholder=\'[{"q":"صورت سؤال","options":["گزینه ۱","گزینه ۲","گزینه ۳","گزینه ۴"],"answer":0,"solution":"پاسخ تشریحی"}]\'></textarea></label><p class="mut">شماره پاسخ صحیح از صفر شروع می‌شود؛ یعنی ۰ گزینه اول است. هر سؤال باید q، options و answer داشته باشد.</p><button class="btn p" type="submit">ذخیره آزمون</button> <button class="btn s" type="button" id="ecancel">پاک‌کردن فرم</button></form><h2 style="margin-top:32px">آزمون‌های ثبت‌شده</h2>'+rows;
  }
  function bankPanel(rows){
    return '<h2>افزودن / ویرایش فایل بانک سؤالات</h2><form id="bank-form"><input type="hidden" id="qid"><label>عنوان مجموعه<input class="in" id="qtitle" required></label><div class="two"><label>مبحث<input class="in" id="qtopic"></label><label>سطح<input class="in" id="qlevel"></label></div><label>توضیحات<input class="in" id="qdesc"></label><label>فایل PDF<input class="in" id="qfile" type="file" accept="application/pdf,.pdf"></label><button class="btn p" type="submit">بارگذاری و ذخیره</button></form><h2 style="margin-top:32px">فایل‌های ثبت‌شده</h2>'+rows;
  }
  function wire(user){
    const ef=document.getElementById('exam-form');
    if(ef){
      ef.onsubmit=async ev=>{ev.preventDefault();let qs;try{qs=JSON.parse(document.getElementById('equestions').value);if(!Array.isArray(qs)||!qs.length)throw Error('حداقل یک سؤال لازم است.');qs.forEach((q,i)=>{if(!q.q||!Array.isArray(q.options)||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length)throw Error('ساختار سؤال شماره '+(i+1)+' معتبر نیست.');});}catch(err){status('JSON سؤال‌ها معتبر نیست: '+err.message,true);return;}
        const id=document.getElementById('eid').value||('exam-'+Date.now());
        const row={id,title:document.getElementById('etitle').value.trim(),description:document.getElementById('edesc').value.trim(),minutes:Number(document.getElementById('emin').value)||0,choices:Number(document.getElementById('echoices').value)||4,questions:qs,updated_at:new Date().toISOString()};
        const {error}=await db.from('exams').upsert(row);if(error){status(error.message,true);return;}status('آزمون با موفقیت ذخیره شد.');await loadData(user);
      };
      document.getElementById('ecancel').onclick=()=>ef.reset();
      exams.forEach(x=>{const edit=document.getElementById('edit-e-'+x.id);if(edit)edit.onclick=()=>{document.getElementById('eid').value=x.id;document.getElementById('etitle').value=x.title;document.getElementById('edesc').value=x.description||'';document.getElementById('emin').value=x.minutes||0;document.getElementById('echoices').value=x.choices||4;document.getElementById('equestions').value=JSON.stringify(x.questions||[],null,2);scrollTo(0,0);};const del=document.getElementById('del-e-'+x.id);if(del)del.onclick=async()=>{if(!confirm('این آزمون حذف شود؟'))return;const {error}=await db.from('exams').delete().eq('id',x.id);if(error){status(error.message,true);return;}await loadData(user);};});
    }
    const bf=document.getElementById('bank-form');
    if(bf)bf.onsubmit=async ev=>{ev.preventDefault();const file=document.getElementById('qfile').files[0];const editing=document.getElementById('qid').value; if(!file&&!editing)return status('یک فایل PDF انتخاب کن.',true);if(file&&file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf'))return status('فقط فایل PDF مجاز است.',true);if(file&&file.size>20*1024*1024)return status('حجم فایل باید کمتر از ۲۰ مگابایت باشد.',true);
      const id=editing||'pdf-'+Date.now(),path=file?id+'/'+file.name.replace(/[^\w.\-\u0600-\u06FF]/g,'_'):null;status('در حال ذخیره…');
      let filePath=null;if(file){const up=await db.storage.from(BUCKET).upload(path,file,{contentType:'application/pdf',upsert:false});if(up.error){status(up.error.message,true);return;}filePath=up.data.path;}
      const row={id,title:document.getElementById('qtitle').value.trim(),topic:document.getElementById('qtopic').value.trim(),level:document.getElementById('qlevel').value.trim(),description:document.getElementById('qdesc').value.trim()};if(filePath)row.file_path=filePath;
      const {error}=await db.from('question_bank').upsert(row);if(error){if(filePath)await db.storage.from(BUCKET).remove([filePath]);status(error.message,true);return;}if(filePath&&editing){const old=banks.find(x=>x.id===editing);if(old?.file_path)await db.storage.from(BUCKET).remove([old.file_path]);}status('مجموعه با موفقیت ذخیره شد.');await loadData(user);
    };
    banks.forEach(x=>{const edit=document.getElementById('edit-q-'+x.id);if(edit)edit.onclick=()=>{document.getElementById('qid').value=x.id;document.getElementById('qtitle').value=x.title;document.getElementById('qtopic').value=x.topic||'';document.getElementById('qlevel').value=x.level||'';document.getElementById('qdesc').value=x.description||'';document.getElementById('qfile').required=false;scrollTo(0,0);};const open=document.getElementById('open-q-'+x.id);if(open)open.onclick=()=>{const {data}=db.storage.from(BUCKET).getPublicUrl(x.file_path);window.open(data.publicUrl,'_blank','noopener');};const del=document.getElementById('del-q-'+x.id);if(del)del.onclick=async()=>{if(!confirm('این مجموعه و PDF آن حذف شود؟'))return;const {error}=await db.from('question_bank').delete().eq('id',x.id);if(error){status(error.message,true);return;}const rm=await db.storage.from(BUCKET).remove([x.file_path]);if(rm.error){status('رکورد حذف شد اما حذف فایل ناموفق بود: '+rm.error.message,true);}await loadData(user);};});
  }
  function init(){if(!db){shell('<p class="err">کتابخانه Supabase بارگذاری نشد.</p>');return;}checkAdmin();}
  init();
})();