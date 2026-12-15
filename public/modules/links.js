/* 設置 → 工具 → 常用網址：收藏網址；本站的程式檔可以直接在 App 裡查看與搜尋 */
(function () {
  var DEF = [{ n: '檢查經期程式', u: 'https://anita429-dot.github.io/Pearla/modules/app/08-tools.js' }];
  var edit = -1, del = -1, view = null; /* view = {n, u, text, q} */
  var list = function () { return Array.isArray(S.links) ? S.links : DEF; };
  var parse = function (u) { try { var x = new URL(u); return /^https?:$/.test(x.protocol) ? x : null; } catch (e) { return null; } };
  var local = function (u) { var x = parse(u); return !!x && x.origin === location.origin && /\.(js|css|json|txt|md)$/i.test(x.pathname); };
  var btn = function (act, i, label, cls) { return '<button class="btn ' + (cls || '') + '" data-lk="' + act + '" data-i="' + i + '">' + label + '</button>'; };

  function hits() {
    if (view.text === null) return '<p class="hint">讀取中…</p>';
    var q = view.q.trim().toLowerCase();
    if (!q) return '<p class="hint">輸入要找的文字，例如錯誤訊息裡的變數名稱。</p>';
    var out = [], total = 0;
    view.text.split('\n').forEach(function (l, i) {
      var at = l.toLowerCase().indexOf(q);
      if (at < 0) return;
      total++;
      if (out.length < 50) out.push('第 ' + (i + 1) + ' 行：' + l.slice(Math.max(0, at - 60), at + 140).trim());
    });
    return '<p class="hint">' + (total ? '找到 ' + total + ' 行' + (total > 50 ? '（只顯示前 50 行）' : '') : '找不到') + '</p>' +
      '<pre style="white-space:pre-wrap;word-break:break-all;font-size:11px;user-select:text;-webkit-user-select:text">' + esc(out.join('\n\n')) + '</pre>';
  }

  function page() {
    if (view) return '<div class="card"><h3>' + esc(view.n) + '</h3><input id="lk-q" placeholder="在檔案裡搜尋" autocapitalize="off" autocorrect="off" value="' + esc(view.q) + '"><div id="lk-hits">' + hits() + '</div>' + btn('back', 0, '回到清單') + '</div>';
    var a = list(), cur = a[edit] || { n: '', u: '' };
    var rows = a.map(function (x, i) {
      return '<div class="card"><b>' + esc(x.n) + '</b><p class="hint" style="word-break:break-all">' + esc(x.u) + '</p>' + '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">' + btn('open', i, local(x.u) ? '查看／搜尋' : '開啟', 's') + btn('copy', i, '複製') + btn('edit', i, '修改') + btn('del', i, del === i ? '確定刪除？' : '刪除') + '</div></div>';
    }).join('');
    return (rows || '<p class="hint">還沒有網址。</p>') +
      '<div class="card"><h3>' + (edit >= 0 ? '修改網址' : '新增網址') + '</h3><input id="lk-n" placeholder="名稱" value="' + esc(cur.n) + '">' +
      '<input id="lk-u" style="margin-top:8px" type="url" inputmode="url" autocapitalize="off" autocorrect="off" placeholder="https://" value="' + esc(cur.u) + '">' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">' + btn('save', 0, '儲存', 's') + (edit >= 0 ? btn('cancel', 0, '取消') : '') + '</div></div>';
  }

  function commit(a) { S.links = a; saveSoon(); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lk]');
    if (!b) return;
    var act = b.dataset.lk, i = +b.dataset.i, a = list().slice(), x = a[i];
    if (act !== 'del') del = -1;
    if (act === 'open') {
      if (!parse(x.u)) return toast('網址格式不對');
      if (!local(x.u)) return void window.open(x.u, '_blank', 'noopener');
      var v = view = { n: x.n, u: x.u, text: null, q: '' };
      fetch(x.u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (t) { v.text = t; }, function () { v.text = ''; toast('讀不到這個檔案'); })
        .then(function () { var h = document.getElementById('lk-hits'); if (view === v && h) h.innerHTML = hits(); });
    }
    else if (act === 'copy') return void navigator.clipboard.writeText(x.u).then(function () { toast('已複製'); }, function () { toast('複製失敗，請長按網址複製'); });
    else if (act === 'back') view = null;
    else if (act === 'edit') edit = i;
    else if (act === 'cancel') edit = -1;
    else if (act === 'del') {
      if (del !== i) del = i;
      else { a.splice(i, 1); commit(a); del = edit = -1; }
    }
    else if (act === 'save') {
      var n = document.getElementById('lk-n').value.trim(), u = document.getElementById('lk-u').value.trim();
      if (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
      if (!parse(u)) return toast('請輸入正確的網址');
      var item = { n: n || parse(u).hostname, u: u };
      if (edit >= 0 && a[edit]) a[edit] = item; else a.push(item);
      edit = -1; commit(a);
    }
    render();
  });
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'lk-q' || !view) return;
    view.q = e.target.value;
    document.getElementById('lk-hits').innerHTML = hits();
  });
  window.PLinks = { page: page };
})();
