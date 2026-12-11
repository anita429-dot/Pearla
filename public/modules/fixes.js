/* 修正與新增：輸入框視覺換行、鍵盤避讓、引用訊息連點跳轉 */
(function () {
    'use strict';
    /* ── 1. 單行輸入框 → 自動增高、不插入換行的文字框 ── */
    var SKIP_ID = { cphex: 1, mh1: 1, mh2: 1, abn: 1, 'cal-me': 1, 'mn-emoji': 1, punt: 1 };
    var TEXTY = { text: 1, search: 1, tel: 1, url: 1, email: 1, '': 1 };
    var COPY = ['id', 'class', 'placeholder', 'maxlength', 'style', 'disabled', 'readonly', 'autocomplete', 'enterkeyhint', 'spellcheck', 'autocapitalize', 'aria-label', 'title', 'name'];
    function wanted(i) {
        var ty = (i.getAttribute('type') || '').toLowerCase();
        if (!TEXTY[ty])
            return false;
        if (i.id && SKIP_ID[i.id])
            return false;
        var im = (i.getAttribute('inputmode') || '').toLowerCase();
        if (im === 'numeric' || im === 'decimal' || im === 'tel')
            return false;
        if (i.hasAttribute('data-nosl') || i.hasAttribute('list'))
            return false;
        return true;
    }
    function fit(t, full) {
        if (!t || !t.isConnected)
            return;
        var len = t.value.length, w = t.clientWidth;
        /* 只是多打幾個字、而且還沒滿：不用重量（避免每個字都讓整個聊天室重排兩次） */
        if (!full && t._h && t._w === w && len >= (t._ll || 0) && t.scrollHeight <= t.clientHeight + 1) {
            t._ll = len;
            return;
        }
        if (!full && t._h && t._w === w && len >= (t._ll || 0) && t.scrollHeight > t.clientHeight + 1 && t._bw != null) {
            var g = t.scrollHeight + t._bw;
            t.style.height = g + 'px';
            t._h = g;
            t._ll = len;
            return;
        }
        t.style.height = 'auto';
        var h = t.scrollHeight;
        if (!h)
            return;
        var cs = getComputedStyle(t), bw = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
        t._bw = cs.boxSizing === 'border-box' ? bw : 0;
        h += t._bw;
        t.style.height = h + 'px';
        t._h = h;
        t._w = t.clientWidth;
        t._ll = len;
    }
    var fq = null, fqs = [];
    function fitSoon(t) { if (fqs.indexOf(t) < 0)
        fqs.push(t); if (fq)
        return; fq = requestAnimationFrame(function () { fq = null; var l = fqs; fqs = []; l.forEach(function (x) { fit(x); }); }); }
    /* 以事件與 observer 處理動態節點，不覆寫原生 DOM prototype。 */
    var ro = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (e) { var t = e.target; if (t._w !== t.clientWidth)
        fitSoon(t); }); }) : null;
    function conv(i) {
        var t = document.createElement('textarea');
        COPY.forEach(function (a) { if (i.hasAttribute(a))
            t.setAttribute(a, i.getAttribute(a)); });
        Object.keys(i.dataset).forEach(function (k) { t.dataset[k] = i.dataset[k]; });
        t.rows = 1;
        t.classList.add('sl');
        t.value = (i.getAttribute('value') != null ? i.getAttribute('value') : i.value) || '';
        /* 換掉的這個輸入框如果正拿著焦點（例如剛重畫完立刻 focus），新的文字框要接手焦點與游標，
           不然鍵盤會收起、版面跳動 */
        var had = document.activeElement === i, s0 = 0, s1 = 0;
        if (had) {
            try {
                s0 = i.selectionStart;
                s1 = i.selectionEnd;
            }
            catch (x) { }
        }
        i.replaceWith(t);
        if (had) {
            try {
                t.focus({ preventScroll: true });
                t.setSelectionRange(s0 == null ? t.value.length : s0, s1 == null ? t.value.length : s1);
            }
            catch (x) { }
        }
        if (ro)
            ro.observe(t);
        requestAnimationFrame(function () { fit(t, 1); });
    }
    function sweep(root) {
        if (!root || !root.querySelectorAll)
            return;
        var l = root.querySelectorAll('input');
        for (var k = 0; k < l.length; k++)
            if (wanted(l[k]))
                conv(l[k]);
    }
    function observeInputs() {
        if (!window.MutationObserver || !document.body)
            return;
        var mo = new MutationObserver(function (records) {
            records.forEach(function (r) {
                for (var k = 0; k < r.addedNodes.length; k++) {
                    var n = r.addedNodes[k];
                    if (n.nodeType === 1)
                        sweep(n.matches && n.matches('input') ? n.parentNode || n : n);
                }
            });
        });
        mo.observe(document.body, { childList: true, subtree: true });
    }
    document.addEventListener('DOMContentLoaded', function () { sweep(document.body); observeInputs(); });
    document.addEventListener('input', function (e) {
        var t = e.target;
        if (!t || !t.classList || !t.classList.contains('sl'))
            return;
        if (t.id !== 'in' && /[\r\n]/.test(t.value)) {
            var p = t.selectionStart, v = t.value, n = v.replace(/[\r\n]+/g, '');
            t.value = n;
            try {
                t.setSelectionRange(Math.max(0, p - (v.length - n.length)), Math.max(0, p - (v.length - n.length)));
            }
            catch (x) { }
        }
        fitSoon(t);
    }, true);
    document.addEventListener('keydown', function (e) {
        var t = e.target;
        if (e.key === 'Enter' && !e.isComposing && t && t.classList && t.classList.contains('sl') && t.id !== 'in')
            e.preventDefault();
    });
    document.addEventListener('focusin', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('sl'))
        setTimeout(function () { fit(t, 1); }, 0); });
    addEventListener('resize', function () { document.querySelectorAll('textarea.sl').forEach(function (t) { fit(t, 1); }); });
    /* ── 2. 鍵盤避讓：輸入框在鍵盤下面時自動移到鍵盤上面 ── */
    var vv = window.visualViewport, root = document.documentElement, chatFocus = false;
    function kbVars() {
        if (!vv)
            return;
        var full = Math.max(0, innerHeight - vv.height), kb = Math.max(0, full - vv.offsetTop);
        var open = full > 100 && (vv.scale || 1) < 1.05;
        var ae = document.activeElement, inF = !!(ae && ae.closest && (ae.closest('#f') || (ae.closest('#v') && isField(ae)))), kc = inF && (open || chatFocus);
        if (kc && !open) {
            root.style.setProperty('--vvt', Math.max(0, vv.offsetTop || 0) + 'px');
            root.style.setProperty('--vvh', vv.height + 'px');
        }
        if (root.classList.contains('kb-open') !== open)
            root.classList.toggle('kb-open', open);
        if (root.classList.contains('kb-chat') !== kc)
            root.classList.toggle('kb-chat', kc);
        var key = open ? Math.round(vv.offsetTop) + '|' + Math.round(vv.height) + '|' + Math.round(kb) : (kc ? 'c' : '0');
        if (key === kbVars._k)
            return;
        kbVars._k = key;
        if (open) {
            root.style.setProperty('--vvt', Math.max(0, vv.offsetTop) + 'px');
            root.style.setProperty('--vvh', vv.height + 'px');
            root.style.setProperty('--kb', kb + 'px');
        }
        else {
            if (!kc) {
                root.style.removeProperty('--vvt');
                root.style.removeProperty('--vvh');
            }
            root.style.setProperty('--kb', '0px');
        }
    }
    function isField(el) { return !!(el && el.matches && el.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=button]),textarea,[contenteditable=""],[contenteditable="true"]')); }
    function reveal() {
        var el = document.activeElement;
        if (!isField(el) || !vv)
            return;
        var r = el.getBoundingClientRect(), bottom = vv.offsetTop + vv.height - 12, top = vv.offsetTop + 8;
        var d = 0;
        if (r.bottom > bottom)
            d = r.bottom - bottom;
        else if (r.top < top && r.height < vv.height)
            d = r.top - top;
        if (!d)
            return;
        var p = el.parentElement;
        while (p && p !== document.body && p !== root) {
            var cs = getComputedStyle(p);
            if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) {
                var before = p.scrollTop;
                p.scrollTop = before + d;
                d -= (p.scrollTop - before);
                if (Math.abs(d) < 2)
                    return;
            }
            p = p.parentElement;
        }
        /* 沒有可捲動的容器（例如固定在底部的輸入列）：交給瀏覽器 */
        try {
            el.scrollIntoView({ block: 'nearest' });
        }
        catch (x) { }
    }
    var kt = null;
    function kbSoon() { clearTimeout(kt); kt = setTimeout(function () { kbVars(); reveal(); }, 60); }
    if (vv) {
        vv.addEventListener('resize', function () { kbVars(); kbSoon(); });
        vv.addEventListener('scroll', function () { kbVars(); });
    }
    document.addEventListener('focusin', function (e) {
        if (!isField(e.target))
            return;
        /* 點到聊天室輸入框：不等鍵盤量測，立刻收起導覽列，讓輸入框直接貼在鍵盤上方 */
        chatFocus = !!(e.target.closest && (e.target.closest('#f') || e.target.closest('#v'))) && !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
        kbVars._k = null;
        kbVars();
        [120, 350, 700, 1000].forEach(function (ms) { setTimeout(function () { kbVars(); reveal(); }, ms); });
    });
    document.addEventListener('focusout', function () { setTimeout(function () { var a = document.activeElement; if (!(a && a.closest && (a.closest('#f') || (a.closest('#v') && isField(a)))))
        chatFocus = false; if (!isField(a)) {
        kbVars._k = null;
        kbVars();
    } }, 200); });
    /* 鍵盤開著時，在輸入列、標題列這類「本來就不用捲動」的地方往上滑，iOS 會把整個頁面頂走：直接擋掉 */
    document.addEventListener('touchmove', function (e) {
        if (!root.classList.contains('kb-open') && !root.classList.contains('kb-chat'))
            return;
        if (e.touches && e.touches.length > 1)
            return;
        var p = e.target;
        while (p && p !== document.body && p !== root) {
            if (p.nodeType === 1) {
                var cs = getComputedStyle(p);
                if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1)
                    return;
                if (/(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1)
                    return;
                if (p.tagName === 'TEXTAREA' && p.scrollHeight > p.clientHeight + 1)
                    return;
            }
            p = p.parentElement;
        }
        if (e.cancelable)
            e.preventDefault();
    }, { passive: false });
    /* 頁面本身被拉動時（橡皮筋）立刻歸位 */
    if (vv)
        vv.addEventListener('scroll', function () { if (root.classList.contains('kb-chat') && (window.scrollY || document.body.scrollTop))
            window.scrollTo(0, 0); });
    /* 表情浮窗：點分類前先記住分類列捲到哪裡，重繪後還原 */
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-a=ecsw],[data-a=mecsw],[data-a=lccsw]'); if (!b)
        return; var ec = b.closest('.emo-cats'); window.__catsLeft = ec ? ec.scrollLeft : 0; }, true);
    /* ── 3. 聊天室引用訊息：點一下跳到被引用的訊息 ── */
    function findTarget(msgEl) {
        var id = msgEl.id.slice(2);
        try {
            var list = ms(S.cur), i = list.findIndex(function (x) { return x.id === id; }), m = list[i];
            if (!m)
                return null;
            if (m.qid && list.some(function (x) { return x.id === m.qid; }))
                return m.qid;
            for (var k = i - 1; k >= 0; k--) {
                var x = list[k];
                if (m.qi ? x.img === m.qi : (m.q && ((x.x === m.q) || (m.q === '[語音]' && x.audio) || (m.q === '[表情包]' && x.img && !x.x))))
                    return x.id;
            }
        }
        catch (e) { }
        return null;
    }
    document.addEventListener('click', function (e) {
        var q = e.target.closest && e.target.closest('#cl .qt');
        if (!q)
            return;
        var msg = q.closest('.m');
        if (!msg || !msg.id)
            return;
        e.stopPropagation();
        e.preventDefault();
        var old = document.querySelector('#cl .mact');
        if (old)
            old.remove();
        var tid = findTarget(msg), tg = tid && document.getElementById('m-' + tid);
        if (!tg && tid && window.chReveal) {
            try {
                chReveal(tid);
            }
            catch (x) { }
            tg = document.getElementById('m-' + tid);
        }
        if (!tg) {
            try {
                toast('找不到原本的訊息，可能已被刪除');
            }
            catch (x) { }
            return;
        }
        tg.scrollIntoView({ block: 'center', behavior: 'smooth' });
        tg.classList.add('qt-flash');
        setTimeout(function () { tg.classList.remove('qt-flash'); }, 1600);
    }, true);
    /* ── 4. 朋友圈吸頂：量標題高度，讓分頁籤接在標題下面 ── */
    function mhh() {
        var v = document.getElementById('v'), h = v && v.querySelector('.mom-stkh');
        if (h)
            v.style.setProperty('--mhh', Math.round(h.getBoundingClientRect().height - 16) + 'px');
    }
    var vEl = null;
    function watchV() {
        var v = document.getElementById('v');
        if (!v || v === vEl)
            return;
        vEl = v;
        new MutationObserver(mhh).observe(v, { childList: true });
        mhh();
    }
    document.addEventListener('DOMContentLoaded', function () { watchV(); setInterval(watchV, 1500); });
    /* ── 5. 請瀏覽器把資料標成「持久儲存」，降低被系統自動清掉的機率 ── */
    try {
        if (navigator.storage && navigator.storage.persist)
            navigator.storage.persist();
    }
    catch (e) { }
})();

/* ── 聊天室：輸入框上方是哪一條訊息，點輸入框（鍵盤升起）或收起鍵盤時，都停在同一條訊息的位置 ──
   原理：隨時記住「貼著輸入框上緣的那條訊息」和它離上緣的距離；版面一變（鍵盤、導覽列收放），
   就在動畫期間每一幀把捲動位置補回去，讓那條訊息維持在輸入框上方原本的位置。 */
(function () {
  var anc = null, until = 0, looping = false, capAt = 0;
  function box() { return document.getElementById('cl'); }
  function capture() {
    capAt = Date.now();
    var c = box(); if (!c || !c.children.length) { anc = null; return; }
    var cr = c.getBoundingClientRect(), k = c.children, i, r, bot = c.scrollHeight - c.scrollTop - c.clientHeight < 24;
    for (i = k.length - 1; i >= 0; i--) {
      r = k[i].getBoundingClientRect();
      /* 只挑有固定 id 的訊息當錨點：「正在輸入」「日期」這類元素沒有固定 id，聊天室一重畫（新訊息進來）就找不回來，收鍵盤就補不回位置 */
      if (r.height > 0 && r.top < cr.bottom - 1 && k[i].id && k[i].id !== 'typing') { anc = { el: k[i], id: k[i].id, off: cr.bottom - r.bottom, bot: bot }; return; }
    }
    anc = null;
  }
  function restore() {
    var c = box(); if (!c || !anc) return;
    /* 原本就停在最底：新訊息進來時照樣貼底，不要釘在舊訊息上 */
    if (anc.bot) { var gap = c.scrollHeight - c.scrollTop - c.clientHeight; if (gap > 0.5) c.scrollTop += gap; return; }
    if (!anc.el.isConnected || !c.contains(anc.el)) {
      /* 畫面被重畫過：用 id 找回同一條訊息 */
      var again = anc.id ? document.getElementById(anc.id) : null;
      if (!again || !c.contains(again)) return;
      anc.el = again;
    }
    var cr = c.getBoundingClientRect(), r = anc.el.getBoundingClientRect(), d = r.bottom - (cr.bottom - anc.off);
    if (Math.abs(d) > 0.5) c.scrollTop += d;
  }
  function loop() {
    restore();
    if (Date.now() < until) requestAnimationFrame(loop);
    else { looping = false; capture(); }
  }
  function run(ms) {
    if (!box()) return;
    if (!looping) { /* 剛在「點下輸入框」那一刻記過位置就沿用：focus 時導覽列已經收掉、版面已變，這時再記會記到偏掉的位置 */ if (Date.now() >= until && Date.now() - capAt > 700) capture(); looping = true; until = Date.now() + ms; requestAnimationFrame(loop); }
    else until = Math.max(until, Date.now() + ms);
  }
  document.addEventListener('scroll', function (e) {
    if (e.target && e.target.id === 'cl' && !looping) capture();
  }, true);
  /* 手指碰訊息列：馬上停止補償，不跟使用者搶捲動 */
  document.addEventListener('touchstart', function (e) {
    if (e.target.closest && e.target.closest('#cl')) { until = 0; }
  }, { capture: true, passive: true });
  /* 碰輸入框那一刻（鍵盤還沒出來）先記下位置 */
  ['pointerdown', 'touchstart', 'mousedown'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      if (e.target.closest && e.target.closest('#f') && !looping) { capture(); }
    }, { capture: true, passive: true });
  });
  document.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('#f')) run(1100); });
  document.addEventListener('focusout', function (e) { if (e.target.closest && e.target.closest('#f')) { if (!looping) capture(); run(1100); } });
  if (window.visualViewport) {
    visualViewport.addEventListener('resize', function () { if (box()) run(700); });
  }
  new MutationObserver(function () { if (box()) run(700); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', function () { if (box()) run(700); });
  /* 平常也定期更新，確保記的是最新位置 */
  setInterval(function () { if (!looping && box()) capture(); }, 1500);
})();

/* ── iOS 防自動放大（保險）：只要有欄位取得焦點，就暫時鎖住縮放比例；離開欄位後恢復，仍可雙指縮放。
   即使有欄位漏改字級，也不會在點擊時被放大，收起鍵盤後聊天室位置才不會跑掉。 */
(function () {
  var ua = navigator.userAgent || '';
  var ios = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios) return;
  var meta = document.querySelector('meta[name=viewport]');
  if (!meta) return;
  var base = meta.getAttribute('content') || '';
  function isField(t) {
    return !!(t && t.matches && t.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=button]),textarea,select,[contenteditable=""],[contenteditable="true"]'));
  }
  document.addEventListener('focusin', function (e) {
    if (isField(e.target)) meta.setAttribute('content', base + ', maximum-scale=1');
  });
  document.addEventListener('focusout', function () {
    setTimeout(function () {
      if (!isField(document.activeElement)) meta.setAttribute('content', base);
    }, 350);
  });
})();

/* ── 發送後輸入框縮回一行 ──
   程式用 value = '' 清空輸入框不會觸發 input 事件，輸入框會停在多行高度。
   送出、點按、按鍵之後，檢查內容是否變短，變短就重新量高度。 */
(function () {
  function refitShrunk() {
    document.querySelectorAll('textarea.sl').forEach(function (t) {
      if (!t.isConnected) return;
      var shrunk = t.value.length < (t._ll || 0) || (!t.value && t.clientHeight > 0 && t._h && t.scrollHeight > 0);
      if (!shrunk) return;
      t.style.height = 'auto';
      var h = t.scrollHeight, cs = getComputedStyle(t);
      var bw = cs.boxSizing === 'border-box' ? (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0) : 0;
      if (h) { t.style.height = (h + bw) + 'px'; t._h = h + bw; t._bw = bw; t._w = t.clientWidth; }
      t._ll = t.value.length;
    });
  }
  function later() { [0, 60, 250].forEach(function (ms) { setTimeout(refitShrunk, ms); }); }
  ['submit', 'click', 'keyup', 'change'].forEach(function (ev) { document.addEventListener(ev, later, true); });
})();

/* ── 擋掉頁面橫向位移 ──
   鍵盤升降、欄位取得焦點時，瀏覽器可能把頁面或捲動容器往左右推。
   沒有被使用者雙指放大時，就把橫向捲動位置歸零。 */
(function () {
  var vv = window.visualViewport;
  function snapX() {
    if (vv && vv.scale > 1.02) return;
    var se = document.scrollingElement || document.documentElement;
    if (window.scrollX || (se && se.scrollLeft)) window.scrollTo(0, window.scrollY || 0);
    ['v', 'cl', 'app', 'f'].forEach(function (id) {
      var e = document.getElementById(id);
      if (e && e.scrollLeft) e.scrollLeft = 0;
    });
  }
  addEventListener('scroll', snapX, { passive: true });
  document.addEventListener('scroll', function (e) {
    var t = e.target;
    if (t && t.id && (t.id === 'v' || t.id === 'cl' || t.id === 'app') && t.scrollLeft) t.scrollLeft = 0;
  }, true);
  if (vv) { vv.addEventListener('scroll', snapX); vv.addEventListener('resize', snapX); }
  document.addEventListener('focusout', function () { [0, 200, 600].forEach(function (ms) { setTimeout(snapX, ms); }); });
  document.addEventListener('submit', function () { [0, 200, 600].forEach(function (ms) { setTimeout(snapX, ms); }); }, true);
})();

/* ── 梅花易數「所問之事」「備注」等 .mh-in 多行輸入框：依內容自動長高 ──
   原本寫死 48px／76px 且 overflow 隱藏：一行字就被切到、多行內容看不到也捲不到。 */
(function () {
  var SEL = 'textarea.mh-in';
  function grow(t) {
    if (!t || !t.isConnected) return;
    t.style.height = 'auto';
    var cs = getComputedStyle(t);
    var bw = cs.boxSizing === 'border-box' ? (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0) : 0;
    var h = t.scrollHeight + bw;
    if (!t.scrollHeight) return;
    var cap = Math.round(innerHeight * 0.4);
    t.style.overflowY = h > cap ? 'auto' : 'hidden';
    t.style.height = Math.min(h, cap) + 'px';
  }
  function all() { document.querySelectorAll(SEL).forEach(grow); }
  function soon() { [0, 60, 250].forEach(function (ms) { setTimeout(all, ms); }); }
  document.addEventListener('input', function (e) { if (e.target.matches && e.target.matches(SEL)) grow(e.target); }, true);
  document.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches(SEL)) grow(e.target); });
  ['click', 'change'].forEach(function (ev) { document.addEventListener(ev, soon, true); });
  new MutationObserver(function (recs) {
    var hit = false;
    recs.forEach(function (r) {
      r.addedNodes.forEach(function (n) {
        if (n.nodeType === 1 && ((n.matches && n.matches(SEL)) || (n.querySelector && n.querySelector(SEL)))) hit = true;
      });
    });
    if (hit) { requestAnimationFrame(all); setTimeout(all, 150); setTimeout(all, 500); }
  }).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('resize', all);
})();

/* ── 霧海背景視差：依主頁分頁列的捲動位置（0＝第 1 頁、1＝最後一頁）更新 --bgp ── */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0, last = '';
  function apply() {
    raf = 0;
    if (reduce) return;
    var p = document.querySelector('#v .pager'), app = document.getElementById('app');
    if (!p || !app) return;
    var max = p.scrollWidth - p.clientWidth, v = max > 0 ? Math.max(0, Math.min(1, p.scrollLeft / max)) : 0;
    v = v.toFixed(3);
    if (v !== last) { last = v; app.style.setProperty('--bgp', v); }
  }
  function soon() { if (!raf) raf = requestAnimationFrame(apply); }
  document.addEventListener('scroll', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('pager')) soon(); }, true);
  var host = document.getElementById('v') || document.body;
  new MutationObserver(soon).observe(host, { childList: true });
  soon();
})();

/* ── 輸入框旁的表情／送出鍵不搶走輸入框的焦點 ──
   點這些鍵時輸入框不失焦 → 鍵盤不會收起再升起 → 版面不跳。（朋友圈留言列、信箱回信框） */
document.addEventListener('mousedown', function (e) {
  var b = e.target.closest && e.target.closest('.mom-crow button, .mom-cbox button, .rp .lc-row button, .rp .lc-imgs button, #f button, #sh.chat-pop button');
  var a = document.activeElement;
  if (b && a && ((a.classList && a.classList.contains('mom-cin')) || a.id === 'lrt' || a.id === 'in')) e.preventDefault();
});
/* 聊天室：鍵盤開著時點表情／更多／送出鍵，或點浮窗裡的表情，輸入框都不失焦，鍵盤不會收起 */
document.addEventListener('touchstart', function (e) {
  var a = document.activeElement;
  if (!a || a.id !== 'in') return;
  var b = e.target.closest && e.target.closest('#f button[data-a="emo"], #f button[data-a="more"], #sh.chat-pop .emo-cats button, #sh.chat-pop .chat-pop-cats button');
  if (b) { a.__keepKb = Date.now(); }
}, { passive: true });
document.addEventListener('focusout', function (e) {
  var a = e.target;
  if (a && a.id === 'in' && a.__keepKb && Date.now() - a.__keepKb < 400 && (!e.relatedTarget || e.relatedTarget === document.body)) {
    a.__keepKb = 0;
    setTimeout(function () { try { a.focus({ preventScroll: true }); } catch (x) { } }, 0);
  }
}, true);

/* ── 收起鍵盤後，整個頁面（視窗）的捲動位置歸零 ──
   iOS 升起鍵盤時可能把頁面往上頂，收起後沒有自動回去，整個畫面（聊天記錄、導覽列）就會停在偏上的位置。 */
(function () {
  var vv = window.visualViewport;
  function typing() {
    var a = document.activeElement;
    return !!(a && a.matches && a.matches('input,textarea,[contenteditable=""],[contenteditable="true"]'));
  }
  function snapY() {
    if (typing()) return;
    if (vv && vv.scale > 1.02) return;
    var de = document.documentElement, b = document.body;
    if (window.scrollY || de.scrollTop || (b && b.scrollTop)) {
      window.scrollTo(0, 0);
      de.scrollTop = 0;
      if (b) b.scrollTop = 0;
    }
  }
  document.addEventListener('focusout', function () { [0, 150, 400, 800, 1300].forEach(function (ms) { setTimeout(snapY, ms); }); });
  if (vv) { vv.addEventListener('resize', function () { setTimeout(snapY, 50); }); vv.addEventListener('scroll', function () { setTimeout(snapY, 50); }); }
})();

/* ── 鍵盤診斷（預設關閉）：網址加 ?kbdebug=1 會在畫面左上角顯示可視區域、捲動位置等數字，
   回報「鍵盤升起／收起後位置不對」時，截這個畫面最有用。 ── */
(function () {
  if (!/[?&]kbdebug=1/.test(location.search)) return;
  var d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:4px;top:calc(env(safe-area-inset-top,0px) + 4px);z-index:99999;background:#000c;color:#0f0;font:11px/1.35 monospace;padding:4px 6px;border-radius:6px;pointer-events:none;white-space:pre';
  document.body.appendChild(d);
  function tick() {
    var v = window.visualViewport, c = document.getElementById('cl'), a = document.getElementById('app'), r = a && a.getBoundingClientRect();
    d.textContent = 'inner ' + innerWidth + 'x' + innerHeight + '  scrollY ' + Math.round(scrollY) + '\n' +
      'vv ' + (v ? Math.round(v.width) + 'x' + Math.round(v.height) + ' top ' + Math.round(v.offsetTop) + ' sc ' + (v.scale || 1).toFixed(2) : '-') + '\n' +
      'app top ' + (r ? Math.round(r.top) : '-') + ' h ' + (r ? Math.round(r.height) : '-') + '\n' +
      'cl st ' + (c ? Math.round(c.scrollTop) + ' gap ' + Math.round(c.scrollHeight - c.scrollTop - c.clientHeight) : '-') + '\n' +
      document.documentElement.className;
    requestAnimationFrame(tick);
  }
  tick();
})();

/* ── 數字輸入框：多指同時點按時，照常輸入 ──
   以前在數字框上偵測到三指以上就 preventDefault，iOS 會把「整次觸碰」取消，同時按幾個數字就會漏字／亂序。
   現在完全不攔截、不取消任何觸碰，按到什麼數字就照順序輸入什麼數字。
   只保留：1. 擋掉「還原／重做」的輸入動作（三指左右滑、搖一搖走這個）　2. 數字框不顯示長按的拷貝選單 */
(function () {
  function isNum(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    var ty = (el.getAttribute('type') || '').toLowerCase(), im = (el.getAttribute('inputmode') || '').toLowerCase();
    return ty === 'number' || ty === 'tel' || im === 'numeric' || im === 'decimal' || im === 'tel';
  }
  function onNumField(e) {
    var a = document.activeElement, t = e.target;
    return isNum(a) || isNum(t) || !!(t && t.closest && isNum(t.closest('input')));
  }
  document.addEventListener('gesturestart', function (e) { if (onNumField(e) && e.cancelable) e.preventDefault(); }, true);
  document.addEventListener('beforeinput', function (e) {
    if ((e.inputType === 'historyUndo' || e.inputType === 'historyRedo') && isNum(e.target)) e.preventDefault();
  }, true);
  var st = document.createElement('style');
  st.textContent = 'input[type="number"],input[inputmode="numeric"],input[inputmode="decimal"],input[type="tel"]{-webkit-touch-callout:none;touch-action:manipulation}';
  document.head.appendChild(st);
})();

/* ── 禁止手動縮放（畫面仍會自適應螢幕／橫豎屏）──
   viewport 已設 maximum-scale=1, user-scalable=no；但 iOS Safari 會忽略它，所以再擋：
   1) gesturestart／gesturechange／gestureend（iOS 的雙指縮放手勢）
   2) 兩根手指以上的 touchmove（其他瀏覽器的雙指縮放）
   3) ctrl／⌘＋滾輪（桌機觸控板雙指縮放、ctrl＋滾輪）
   雙擊放大由 touch-action（見 responsive.css 最後一段）擋掉。 */
(function () {
    var stop = function (e) { if (e.cancelable) e.preventDefault(); };
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) { document.addEventListener(t, stop, { passive: false }); });
    document.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) stop(e); }, { passive: false });
    document.addEventListener('wheel', function (e) { if (e.ctrlKey || e.metaKey) stop(e); }, { passive: false });
})();
