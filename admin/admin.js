(() => {
  const app = document.getElementById('app');
  const db = window.kmSupabase;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const shell = html => { app.innerHTML = '<div class="sub"><div class="wrap"><h1 class="gold">پنل ادمین</h1><p>مدیریت KMathematics</p></div></div><div class="wrap">' + html + '</div>'; };
  const status = (s, bad=false) => { const el=document.getElementById('status'); if(el){el.textContent=s;el.className=bad?'err':'mut';} };
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function retryRequest(task,label){
    let last;
    for(let attempt=0;attempt<3;attempt++){
      try{
        const result=await task();
        if(result?.error)throw result.error;
        return result;
      }catch(err){
        last=err;
        if(attempt<2)await wait(700*(attempt+1));
      }
    }
    const message=last?.message||String(last||'');
    if(/failed to fetch|networkerror|load failed/i.test(message))throw Error('ارتباط با سرور برقرار نشد. اینترنت یا دسترسی به Supabase را بررسی کن و دوباره تلاش کن.');
    throw Error(label+': '+message);
  }
  async function optimizeImage(file){
    if(!file)return file;
    if(!('createImageBitmap' in window))return file;
    try{
      const bitmap=await createImageBitmap(file);
      const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const ctx=canvas.getContext('2d');
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      bitmap.close?.();
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.82));
      return blob&&blob.size<file.size?blob:file;
    }catch(_){return file;}
  }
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
    return '<h2>افزودن آزمون</h2><form id="exam-form"><input type="hidden" id="eid"><label>عنوان آزمون<input class="in" id="etitle" required></label><label>توضیحات<input class="in" id="edesc"></label><label>مدت (دقیقه)<input class="in" id="emin" type="number" min="0" value="0"></label><div class="question-tools"><h2>سؤال‌های آزمون</h2><button class="btn s" type="button" id="add-question">+ افزودن سؤال</button></div><p class="mut">عکس هر سؤال را انتخاب کن، چهار گزینه را بنویس و پاسخ صحیح را مشخص کن. فرمت JPG، PNG و WEBP؛ حداکثر ۱۰ مگابایت برای هر عکس.</p><div id="question-list"></div><button class="btn p" type="submit" id="save-exam">ذخیره آزمون</button> <button class="btn s" type="button" id="ecancel">پاک‌کردن فرم</button></form><h2 style="margin-top:32px">آزمون‌های ثبت‌شده</h2>'+rows+'<style>.question-tools{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:24px}.q-editor{border:1px solid rgba(212,175,55,.35);border-radius:14px;padding:16px;margin:14px 0;background:rgba(255,255,255,.025)}.q-editor-head{display:flex;align-items:center;justify-content:space-between}.q-preview{display:block;max-width:100%;max-height:240px;object-fit:contain;margin:12px 0;border-radius:10px}.q-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.q-editor label{display:block;margin:10px 0}.q-editor .in{width:100%}@media(max-width:600px){.q-grid{grid-template-columns:1fr}}</style>';
  }
  function bankPanel(rows){
    return '<h2>افزودن / ویرایش فایل بانک سؤالات</h2><form id="bank-form"><input type="hidden" id="qid"><label>عنوان مجموعه<input class="in" id="qtitle" required></label><div class="two"><label>مبحث<input class="in" id="qtopic"></label><label>سطح<input class="in" id="qlevel"></label></div><label>توضیحات<input class="in" id="qdesc"></label><label>مسیر PDF در سایت<input class="in" id="qpath" placeholder="pdfs/algebra.pdf" required></label><p class="mut">ابتدا فایل را در پوشهٔ pdfs مخزن GitHub بارگذاری کن؛ سپس مسیر آن را دقیقاً همین‌جا وارد کن. مثال: pdfs/algebra.pdf</p><button class="btn p" type="submit">ذخیره مجموعه</button></form><h2 style="margin-top:32px">فایل‌های ثبت‌شده</h2>'+rows;
  }
  let questionCounter=0;
  function addQuestion(q={}){
    const list=document.getElementById('question-list'),card=document.createElement('section');card.className='q-editor';card.dataset.oldPath=q.image_path||'';card.dataset.oldUrl=q.image_url||'';
    const opts=Array.isArray(q.options)?q.options:[];
    card.innerHTML='<div class="q-editor-head"><h3>سؤال جدید</h3><button class="btn s" type="button">حذف سؤال</button></div><label>عکس صورت سؤال<input class="in q-file" type="file" accept="image/jpeg,image/png,image/webp"></label>'+(q.image_url?'<img class="q-preview" src="'+esc(q.image_url)+'" alt="پیش‌نمایش">':'')+'<label>متن سؤال (اختیاری)<input class="in q-text" value="'+esc(q.q||'')+'" placeholder="در صورت نیاز متن کوتاه سؤال"></label><div class="q-grid">'+[0,1,2,3].map(k=>'<label>گزینه '+(k+1)+'<input class="in q-option" value="'+esc(opts[k]||'')+'" required></label>').join('')+'</div><label>پاسخ صحیح<select class="in q-answer">'+[0,1,2,3].map(k=>'<option value="'+k+'" '+(Number(q.answer||0)===k?'selected':'')+'>گزینه '+(k+1)+'</option>').join('')+'</select></label><label>پاسخ تشریحی (اختیاری)<textarea class="in q-solution" rows="2">'+esc(q.solution||'')+'</textarea></label>';
    card.querySelector('.q-editor-head button').onclick=()=>card.remove();
    card.querySelector('.q-file').onchange=e=>{const f=e.target.files[0];if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>10*1024*1024){status('فقط JPG، PNG یا WEBP تا حجم ۱۰ مگابایت مجاز است.',true);e.target.value='';return;}let im=card.querySelector('.q-preview');if(!im){im=document.createElement('img');im.className='q-preview';e.target.after(im);}im.src=URL.createObjectURL(f);};
    list.appendChild(card);questionCounter++;
  }
  function collectQuestions(){
    const cards=[...document.querySelectorAll('.q-editor')];if(!cards.length)throw Error('حداقل یک سؤال اضافه کن.');
    return cards.map((card,i)=>{const file=card.querySelector('.q-file').files[0],q=card.querySelector('.q-text').value.trim(),options=[...card.querySelectorAll('.q-option')].map(x=>x.value.trim());if(!file&&!card.dataset.oldUrl&&!q)throw Error('برای سؤال '+(i+1)+' عکس یا متن سؤال وارد کن.');if(options.some(x=>!x))throw Error('هر چهار گزینه سؤال '+(i+1)+' را تکمیل کن.');if(file&&(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024))throw Error('عکس سؤال '+(i+1)+' معتبر نیست یا بیش از ۱۰ مگابایت است.');return {file,q,options,answer:Number(card.querySelector('.q-answer').value),solution:card.querySelector('.q-solution').value.trim(),oldPath:card.dataset.oldPath,oldUrl:card.dataset.oldUrl};});
  }
  async function saveExam(user){
    const items=collectQuestions(),id=document.getElementById('eid').value||'exam-'+Date.now(),uploaded=[],questions=[];
    status('در حال بارگذاری عکس سؤال‌ها…');
    for(let i=0;i<items.length;i++){
      const x=items[i];let image_path=x.oldPath,image_url=x.oldUrl;
      if(x.file){
        const blob=await optimizeImage(x.file);
        const ext=blob.type==='image/webp'?'webp':blob.type==='image/png'?'png':'jpg';
        const path=id+'/question-'+(i+1)+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,7)+'.'+ext;
        try{
          await retryRequest(()=>db.storage.from('question-images').upload(path,blob,{contentType:blob.type||x.file.type,upsert:false}),'آپلود تصویر');
        }catch(err){
          if(uploaded.length)await db.storage.from('question-images').remove(uploaded).catch(()=>{});
          throw err;
        }
        uploaded.push(path);image_path=path;image_url=db.storage.from('question-images').getPublicUrl(path).data.publicUrl;
      }
      questions.push({q:x.q,options:x.options,answer:x.answer,solution:x.solution,image_path,image_url});
    }
    const row={id,title:document.getElementById('etitle').value.trim(),description:document.getElementById('edesc').value.trim(),minutes:Number(document.getElementById('emin').value)||0,choices:4,questions,updated_at:new Date().toISOString()};
    try{await retryRequest(()=>db.from('exams').upsert(row),'ذخیره آزمون');}
    catch(err){if(uploaded.length)await db.storage.from('question-images').remove(uploaded).catch(()=>{});throw err;}
    const old=exams.find(x=>x.id===id);if(old){const keep=new Set(questions.map(q=>q.image_path).filter(Boolean)),obsolete=(old.questions||[]).map(q=>q.image_path).filter(p=>p&&!keep.has(p));if(obsolete.length)await db.storage.from('question-images').remove(obsolete);}
    status('آزمون با موفقیت ذخیره شد.');await loadData(user);
  }
  function wire(user){
    const ef=document.getElementById('exam-form');
    if(ef){
      document.getElementById('add-question').onclick=()=>addQuestion();
      addQuestion();
      ef.onsubmit=async ev=>{ev.preventDefault();const b=document.getElementById('save-exam');b.disabled=true;try{await saveExam(user);}catch(err){status(err.message,true);b.disabled=false;}};
      document.getElementById('ecancel').onclick=()=>{ef.reset();document.getElementById('eid').value='';document.getElementById('question-list').innerHTML='';addQuestion();};
      exams.forEach(x=>{
        const edit=document.getElementById('edit-e-'+x.id);
        if(edit)edit.onclick=()=>{document.getElementById('eid').value=x.id;document.getElementById('etitle').value=x.title;document.getElementById('edesc').value=x.description||'';document.getElementById('emin').value=x.minutes||0;document.getElementById('question-list').innerHTML='';(x.questions||[]).forEach(q=>addQuestion(q));scrollTo(0,0);};
        const del=document.getElementById('del-e-'+x.id);
        if(del)del.onclick=async()=>{if(!confirm('این آزمون حذف شود؟'))return;const {error}=await db.from('exams').delete().eq('id',x.id);if(error){status(error.message,true);return;}const paths=(x.questions||[]).map(q=>q.image_path).filter(Boolean);if(paths.length){const rm=await db.storage.from('question-images').remove(paths);if(rm.error)status('آزمون حذف شد اما حذف عکس‌ها ناموفق بود: '+rm.error.message,true);}await loadData(user);};
      });
    }
    const bf=document.getElementById('bank-form');
    if(bf)bf.onsubmit=async ev=>{ev.preventDefault();const editing=document.getElementById('qid').value;const path=document.getElementById('qpath').value.trim().replace(/^\/+|\/+$/g,'');if(!/^pdfs\/[A-Za-z0-9_ .()\-\u0600-\u06FF]+\.pdf$/i.test(path)||path.includes('..'))return status('مسیر باید به شکل pdfs/name.pdf و بدون .. باشد.',true);
      const id=editing||'pdf-'+Date.now();status('در حال ذخیره اطلاعات…');
      const row={id,title:document.getElementById('qtitle').value.trim(),topic:document.getElementById('qtopic').value.trim(),level:document.getElementById('qlevel').value.trim(),description:document.getElementById('qdesc').value.trim(),file_path:path};
      const {error}=await db.from('question_bank').upsert(row);if(error){status(error.message,true);return;}status('اطلاعات مجموعه ذخیره شد. فایل PDF باید در پوشه pdfs مخزن GitHub موجود باشد.');await loadData(user);
    };
    banks.forEach(x=>{const edit=document.getElementById('edit-q-'+x.id);if(edit)edit.onclick=()=>{document.getElementById('qid').value=x.id;document.getElementById('qtitle').value=x.title;document.getElementById('qtopic').value=x.topic||'';document.getElementById('qlevel').value=x.level||'';document.getElementById('qdesc').value=x.description||'';document.getElementById('qpath').value=x.file_path||'';scrollTo(0,0);};const open=document.getElementById('open-q-'+x.id);if(open)open.onclick=()=>{const u=new URL('../'+x.file_path,document.baseURI);if(u.origin!==location.origin||!u.pathname.includes('/pdfs/'))return status('مسیر PDF معتبر نیست.',true);window.open(u.href,'_blank','noopener');};const del=document.getElementById('del-q-'+x.id);if(del)del.onclick=async()=>{if(!confirm('فقط اطلاعات این مجموعه از بانک سؤال حذف شود؟ فایل داخل GitHub باقی می‌ماند و باید جداگانه حذفش کنی.'))return;const {error}=await db.from('question_bank').delete().eq('id',x.id);if(error){status(error.message,true);return;}await loadData(user);}});
  }
  function init(){if(!db){shell('<p class="err">کتابخانه Supabase بارگذاری نشد.</p>');return;}checkAdmin();}
  init();
})();