(() => {
  const app = document.getElementById('app');
  const db = window.kmSupabase;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const shell = html => {
    app.innerHTML = `<div class="sub"><div class="wrap"><h1 class="gold">پنل ادمین</h1><p>مدیریت KMathematics</p></div></div><div class="wrap">${html}</div>`;
  };
  const message = (s, bad = true) => {
    const el = document.getElementById('status');
    if (el) { el.textContent = s; el.className = bad ? 'err' : 'mut'; }
  };

  function login(note = '') {
    shell(`<form class="xp ad" id="login-form">
      <h2>ورود مدیر</h2>
      <label>ایمیل<input class="in" id="email" type="email" autocomplete="username" required></label>
      <label>رمز عبور<input class="in" id="password" type="password" autocomplete="current-password" required></label>
      <button class="btn p" id="login-button">ورود به پنل</button>
      <p id="status" class="err">${esc(note)}</p>
    </form>`);
    document.getElementById('login-form').addEventListener('submit', async e => {
      e.preventDefault();
      const button = document.getElementById('login-button');
      button.disabled = true;
      message('در حال بررسی اطلاعات ورود…', false);
      const { error } = await db.auth.signInWithPassword({
        email: document.getElementById('email').value.trim(),
        password: document.getElementById('password').value
      });
      if (error) {
        login(error.message === 'Invalid login credentials' ? 'ایمیل یا رمز عبور اشتباه است.' : error.message);
        return;
      }
      await checkAdmin();
    });
  }

  async function checkAdmin() {
    const { data: { user }, error: userError } = await db.auth.getUser();
    if (userError || !user) return login('برای ادامه وارد حساب مدیر شو.');

    const { data, error } = await db
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      shell(`<div class="xp ad"><h2>خطا در بررسی دسترسی</h2><p class="err">${esc(error.message)}</p><p class="mut">اتصال Data API و سیاست دسترسی جدول admin_users را بررسی کن.</p><button class="btn s" id="retry">تلاش دوباره</button></div>`);
      document.getElementById('retry').onclick = checkAdmin;
      return;
    }
    if (!data) {
      await db.auth.signOut();
      return login('این حساب دسترسی مدیر ندارد.');
    }
    dashboard(user);
  }

  function dashboard(user) {
    shell(`<section class="xp ad">
      <h2>ورود موفق بود</h2>
      <p class="mut">حساب مدیر: <b dir="ltr">${esc(user.email || '')}</b></p>
      <div class="idx" style="margin-top:22px">
        <div class="row"><div><h3>آزمون‌ها</h3><p>فعلاً محتوایی برای انتشار اضافه نشده است.</p></div><small>به‌زودی</small></div>
        <div class="row"><div><h3>بانک سوالات</h3><p>مدیریت فایل‌ها در مرحله بعد فعال می‌شود.</p></div><small>به‌زودی</small></div>
      </div>
      <p class="mut" style="margin-top:22px">ورود مدیر با Supabase Auth و بررسی دسترسی از جدول admin_users انجام می‌شود.</p>
      <button class="btn s" id="logout">خروج از حساب</button>
    </section>`);
    document.getElementById('logout').onclick = async () => {
      const { error } = await db.auth.signOut();
      if (error) return message(error.message);
      login('با موفقیت خارج شدی.');
    };
  }

  if (!db) {
    shell('<div class="xp ad"><p class="err">کتابخانه Supabase بارگذاری نشد. اتصال اینترنت و اسکریپت‌های صفحه را بررسی کن.</p></div>');
    return;
  }
  checkAdmin();
})();
