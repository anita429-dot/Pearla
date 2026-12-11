(function () {
    'use strict';
    /* 欄列：[id, 名稱, 補充說明] */
    const ROWS = [
        ['chat', '聊天室常用字卡', '包含顏文字、emoji'],
        ['pat', '拍一拍、表情包', ''],
        ['tags', '標籤', '情緒、心意、交流意圖'],
        ['imem', '靈感提取-記憶字卡', ''],
        ['iext', '靈感提取-提取字卡', ''],
        ['survey', '問卷', ''],
        ['ask', '問問他', ''],
        ['qa', '問題、吐槽', ''],
        ['status', '聊天室顯示狀態', ''],
        ['daily', '每日留言', ''],
        ['mail', '信箱', ''],
        ['moments', '朋友圈', ''],
        ['group', '群聊', ''],
        ['doodle', '塗鴉', ''],
        ['shop', '商城', ''],
        ['gift', '禮物櫃', ''],
        ['lp', '學習進度', '']
    ];
    const FREQ = ['未使用', '偶爾', '常用', '很常用'], RATE = ['困難', '有點難', '一般', '好上手', '簡單'];
    const LP = window.LP = { open: false, cid: '', rows: ROWS, rate: RATE, view: vLp, set: setRow, data: data };
    /* 每位聯絡人各有一份學習進度：S.lpc[聯絡人id][欄位id]。第一次用到時，先從舊版共用的 S.lp 複製一份當起點 */
    const cidNow = () => LP.cid || (S && S.cur);
    function lpOf(cid) { cid = cid || cidNow(); if (!S.lpc || typeof S.lpc !== 'object')
        S.lpc = {}; if (!S.lpc[cid])
        S.lpc[cid] = (S.lp && typeof S.lp === 'object') ? JSON.parse(JSON.stringify(S.lp)) : {}; return S.lpc[cid]; }
    function data(id, cid) { const d = lpOf(cid)[id] || {}; return { on: d.on !== false, p: d.p == null ? 30 : Math.max(0, Math.min(100, +d.p || 0)), f: Number.isInteger(d.f) ? Math.max(0, Math.min(3, d.f)) : -1, r: Number.isInteger(d.r) ? Math.max(0, Math.min(4, d.r)) : -1 }; }
    /* 之後各功能要回報進度時呼叫：LP.set('chat',{p:35,f:2}) */
    function setRow(id, v, cid) { const m = lpOf(cid); m[id] = Object.assign(m[id] || {}, v); try {
        save();
    }
    catch (e) { } }
    function row(r) {
        const d = data(r[0]);
        return '<div class="lp-item' + (d.on ? '' : ' off') + '"><div class="lp-top"><span class="lp-name">' + esc(r[1]) + (r[2] ? '<small>（' + esc(r[2]) + '）</small>' : '') + '</span><button type="button" class="sw' + (d.on ? ' on' : '') + '" data-a="lp:sw" data-i="' + r[0] + '" aria-label="' + esc(r[1]) + '"></button></div>'
            + '<div class="lp-pr"><span class="lp-pl">熟練度</span><div class="lp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + d.p + '"><i style="width:' + d.p + '%"></i></div><span class="lp-pct">' + d.p + '%</span></div>'
            + '<div class="lp-meta"><span>使用頻率　<b>' + (d.f < 0 ? '—' : FREQ[d.f]) + '</b></span><span>評價　<b>' + (d.r < 0 ? '—' : RATE[d.r]) + '</b></span></div></div>';
    }
    /* ── 紀錄：每次學習進度更新完成，就存一份當時所有欄位的狀態（每位聯絡人各自一份） ── */
    let lpTab = 'cur', lpEdit = false, lpSel = [], lpExp = [];
    const fmtT = t => (typeof ltime === 'function') ? ltime(t) : new Date(t).toLocaleString();
    function logAdd(cid, t) {
        cid = cid || cidNow();
        const rows = {};
        ROWS.forEach(r => { const d = data(r[0], cid); rows[r[0]] = { on: d.on ? 1 : 0, p: d.p, f: d.f, r: d.r }; });
        if (!Array.isArray(S.lplog))
            S.lplog = [];
        S.lplog.push({ id: uid(), cid, t: t || Date.now(), rows });
        if (S.lplog.length > 500)
            S.lplog = S.lplog.slice(-500);
        try {
            save();
        }
        catch (e) { }
    }
    LP.log = logAdd;
    const logList = () => (Array.isArray(S.lplog) ? S.lplog : []).filter(x => x.cid === cidNow()).sort((a, b) => b.t - a.t);
    function rowStatic(r, d) {
        return '<div class="lp-item"><div class="lp-top"><span class="lp-name">' + esc(r[1]) + (r[2] ? '<small>（' + esc(r[2]) + '）</small>' : '') + '</span></div>'
            + '<div class="lp-pr"><span class="lp-pl">熟練度</span><div class="lp-bar"><i style="width:' + d.p + '%"></i></div><span class="lp-pct">' + d.p + '%</span></div>'
            + '<div class="lp-meta"><span>使用頻率　<b>' + (d.f < 0 ? '—' : FREQ[d.f]) + '</b></span><span>評價　<b>' + (d.r < 0 ? '—' : RATE[d.r]) + '</b></span></div></div>';
    }
    function logHtml() {
        const l = logList(), ids = l.map(x => x.id), all = ids.length && ids.every(x => lpSel.includes(x));
        const bar = lpEdit ? '<div class="selbar"><button class="btn selall" data-a="lp:sall" aria-label="全選"><span class="sq ' + (all ? 'on' : '') + '"></span>全選</button><button class="btn d" data-a="lp:del" style="border-style:solid">刪除所選（' + lpSel.length + '）</button></div>' : '';
        if (!l.length)
            return bar + '<div class="empty">還沒有學習進度紀錄。<br>每次學習進度更新完成後，會記錄在這裡。</div>';
        return bar + l.map(x => {
            const sel = lpSel.includes(x.id), open = !lpEdit && lpExp.includes(x.id);
            const body = open ? '<div style="margin-top:10px">' + ROWS.filter(r => (x.rows[r[0]] || {}).on !== 0 && x.rows[r[0]]).map(r => { const o = x.rows[r[0]]; return rowStatic(r, { p: Math.max(0, Math.min(100, +o.p || 0)), f: Number.isInteger(o.f) ? o.f : -1, r: Number.isInteger(o.r) ? o.r : -1 }); }).join('') + '</div>' : '';
            return '<div class="lt' + (lpEdit ? ' pick' + (sel ? ' sel' : '') : '') + '" data-a="' + (lpEdit ? 'lp:sel' : 'lp:xp') + '" data-i="' + x.id + '" style="padding:12px 14px;cursor:pointer">'
                + (lpEdit ? '<span class="ck ' + (sel ? 'on' : '') + '"></span>' : '')
                + '<div class="ltt" style="display:flex;justify-content:space-between;align-items:center"><span>' + esc(fmtT(x.t)) + '</span>' + (lpEdit ? '' : '<span style="color:var(--soft)">' + (open ? '︿' : '﹀') + '</span>') + '</div>' + body + '</div>';
        }).join('');
    }
    function vLp() {
        const head = '<div class="stickh"><div class="ph2"><button class="ib" data-a="lp:back">‹</button><h1>學習進度</h1>' + (lpTab === 'log' ? '<span class="grow"></span><button class="btn" data-a="lp:edit" style="width:auto;padding:6px 14px">' + (lpEdit ? '完成' : '編輯') + '</button>' : '') + '</div>'
            + '<div class="stabs">' + [['cur', '當前'], ['log', '紀錄']].map(([k, n]) => '<button class="stab ' + (lpTab === k ? 'on' : '') + '" data-a="lp:tab" data-i="' + k + '">' + n + '</button>').join('') + '</div></div>';
        if (lpTab === 'log')
            return head + '<p class="hint" style="margin:0 0 8px;text-align:center">' + esc((cur() && cur().name) || '') + ' 的學習進度紀錄</p>' + logHtml();
        return head + '<p class="hint" style="margin:0 0 8px;text-align:center">' + esc((cur() && cur().name) || '') + ' 的學習進度</p>' + ROWS.map(row).join('') + '<button class="btn s lp-call" data-a="lp:call">喊他來</button>';
    }
    /* 只處理「進入」與「返回」；欄列本身沒有任何點擊反應 */
    document.addEventListener('click', e => {
        const t = e.target;
        if (!t || !t.closest)
            return;
        if (LP.open && t.closest('[data-t]') && !t.closest('[data-a]')) {
            LP.open = false;
            return;
        } // 切換底部分頁時離開
        const A = t.closest('[data-a="lp"],[data-a="lp:back"],[data-a="lp:sw"],[data-a="lp:call"],[data-a="lp:callok"],[data-a="lp:tab"],[data-a="lp:edit"],[data-a="lp:xp"],[data-a="lp:sel"],[data-a="lp:sall"],[data-a="lp:del"],[data-a="lp:delok"]');
        if (!A)
            return;
        e.stopPropagation();
        e.preventDefault();
        {
            const act = A.dataset.a, keepScroll = fn => { const v = document.querySelector('#v'), y = v ? v.scrollTop : 0; fn(); render(); const v2 = document.querySelector('#v'); if (v2)
                v2.scrollTop = y; };
            if (act === 'lp:tab') {
                lpTab = A.dataset.i === 'log' ? 'log' : 'cur';
                lpEdit = false;
                lpSel = [];
                render();
                const v = document.querySelector('#v');
                if (v)
                    v.scrollTop = 0;
                return;
            }
            if (act === 'lp:edit') {
                keepScroll(() => { lpEdit = !lpEdit; lpSel = []; });
                return;
            }
            if (act === 'lp:xp') {
                keepScroll(() => { const i = A.dataset.i; lpExp = lpExp.includes(i) ? lpExp.filter(x => x !== i) : lpExp.concat(i); });
                return;
            }
            if (act === 'lp:sel') {
                keepScroll(() => { const i = A.dataset.i; lpSel = lpSel.includes(i) ? lpSel.filter(x => x !== i) : lpSel.concat(i); });
                return;
            }
            if (act === 'lp:sall') {
                keepScroll(() => { const ids = logList().map(x => x.id), all = ids.length && ids.every(x => lpSel.includes(x)); lpSel = all ? lpSel.filter(x => !ids.includes(x)) : [...new Set(lpSel.concat(ids))]; });
                return;
            }
            if (act === 'lp:del') {
                if (!lpSel.length) {
                    toast('請先選擇紀錄');
                    return;
                }
                sheet('是否確認刪除？', '<p class="hint" style="margin:0 0 4px">將刪除所選的 ' + lpSel.length + ' 筆學習進度紀錄。</p><button class="btn d" data-a="lp:delok">確認刪除</button><button class="btn" data-a="close">取消</button>', 1);
                return;
            }
            if (act === 'lp:delok') {
                S.lplog = (S.lplog || []).filter(x => !lpSel.includes(x.id));
                lpSel = [];
                lpEdit = false;
                save();
                closeSheet();
                render();
                return;
            }
        }
        if (A.dataset.a === 'lp:call') {
            const c = cur();
            sheet('喊他來', '<p class="hint" style="margin:0 0 10px;line-height:1.7">要把「' + esc(c ? c.name : '他') + '」叫來看看學習進度嗎？確認後，會依照學習進度設置的時間、機率，判定要不要變更學習進度狀態。</p><button class="btn s" data-a="lp:callok">確認</button><button class="btn" data-a="close">取消</button>', 1);
            return;
        }
        if (A.dataset.a === 'lp:callok') {
            closeSheet();
            if (window.LPE && LPE.call)
                LPE.call();
            return;
        }
        if (A.dataset.a === 'lp:sw') {
            const id = A.dataset.i, d = data(id);
            setRow(id, { on: !d.on });
            const v = document.querySelector('#v'), y = v ? v.scrollTop : 0;
            render();
            if (v)
                v.scrollTop = y;
            return;
        }
        LP.open = A.dataset.a === 'lp';
        if (LP.open) {
            lpTab = 'cur';
            lpEdit = false;
            lpSel = [];
        }
        render();
        const v = document.querySelector('#v');
        if (v)
            v.scrollTop = 0;
    }, true);
})();
/* 學習進度引擎：禮拜日 0 點後 → 等判定時間 → 依機率判定 → 逐欄修改熟練度；整個流程結束後，當天的每日留言才開始 */
(function () {
    /* 引擎狀態：S.lpst[聯絡人id]。處理哪位聯絡人由 LP.cid 決定；舊版共用的 S.lps 會在第一次用到時帶過來 */
    const LSt = () => { const cid = LP.cid; if (!S.lpst || typeof S.lpst !== 'object')
        S.lpst = {}; let L = S.lpst[cid]; if (!L) {
        const o = S.lps && typeof S.lps === 'object' ? S.lps : null;
        L = S.lpst[cid] = { ph: '', due: 0, week: o && o.week || '', from: o && o.from || '', cid, idx: 0, mid: '', list: [] };
        if (o && o.ph && o.cid === cid)
            Object.assign(L, o);
    } L.cid = cid; return L; };
    const dk = () => localDayKey(new Date());
    const nextSun = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7)); return localDayKey(d); };
    const sec = (k, def) => { const v = +S.set[k]; return (isFinite(v) && v >= 0 ? v : def) * 1000; };
    const rowName = id => { const r = LP.rows.find(x => x[0] === id); return r ? r[1] : id; };
    function notice(text, reuse, t) {
        const L = LSt(), c = S.contacts.find(x => x.id === L.cid);
        if (!c)
            return;
        const x = c.name + text, a = ms(c.id), tt = t || Date.now();
        if (reuse && L.mid) {
            const m = a.find(y => y.id === L.mid);
            if (m) {
                m.x = x;
                save();
                const el = document.getElementById('m-' + m.id);
                if (el)
                    el.textContent = x;
                return;
            }
        }
        const m = { id: uid(), f: 'sys', pat: 1, lp: 1, x, t: tt };
        a.push(m);
        L.mid = m.id;
        save();
        if (tab === 'chat' && S.cur === c.id && typeof paint === 'function')
            paint();
    }
    function dropNotice() { const L = LSt(), c = S.contacts.find(x => x.id === L.cid); if (!c || !L.mid)
        return; const a = ms(c.id), i = a.findIndex(y => y.id === L.mid); if (i >= 0) {
        a.splice(i, 1);
        save();
        if (tab === 'chat' && S.cur === c.id && typeof paint === 'function')
            paint();
    } L.mid = ''; }
    /* 時間一律以「排定的時間」為基準往下算，所以程式關閉期間錯過的步驟，重新打開後會依原本的時間表一口氣補上 */
    function rowDue(base) { return (base || Date.now()) + inspRand(S.set.lpRmin == null ? 3 : S.set.lpRmin, S.set.lpRmax == null ? 120 : S.set.lpRmax); }
    function showRow(base, prev) { const L = LSt(); notice((prev ? '已更改 ' + prev + '；' : '') + '正在修改學習進度熟練條，目前正在修改：' + rowName(L.list[L.idx]), L.idx > 0, base); }
    function startRows(now) {
        const L = LSt();
        L.list = LP.rows.map(r => r[0]).filter(id => LP.data(id).on);
        L.idx = 0;
        L.mid = '';
        L.last = '';
        if (!L.list.length) {
            L.ph = '';
            save();
            if (typeof dailyTick === 'function')
                setTimeout(dailyTick, 500);
            return;
        }
        L.ph = 'rows';
        showRow(now);
        L.due = rowDue(now);
        save();
    }
    function judge(n, now) {
        const L = LSt(), p = Math.max(0, Math.min(100, +S.set.lpProb || 0));
        if (rnd() * 100 < p) {
            startRows(now);
            return;
        }
        L.mid = '';
        if (n === 1) {
            L.ph = 'w2';
            L.due = now + sec('lpT2', 1800);
            notice('決定晚點再看看學習進度', false, now);
            save();
        }
        else {
            L.ph = '';
            notice('決定不改變學習進度', false, now);
            save();
            if (typeof dailyTick === 'function')
                setTimeout(dailyTick, 500);
        }
    }
    /* 每一欄的流程：修改熟練條（立刻顯示新數值）→ 10 秒後隨機選擇評價（最後一步，選好立刻顯示）→ 等隨機時間 → 下一欄 */
    function stepRow(now) {
        const L = LSt();
        while (L.idx < L.list.length && !LP.data(L.list[L.idx]).on) {
            L.idx++;
        }
        if (L.idx < L.list.length) {
            const id = L.list[L.idx], d = LP.data(id), delta = [-20, -10, 0, 10, 20][ri(5)], np = Math.max(0, Math.min(100, d.p + delta));
            LP.set(id, { p: np });
            L.rid = id;
            L.rp = [d.p, np];
            L.idx++;
            L.ph = 'rate';
            L.due = now + 10000;
            notice('已更改 ' + rowName(id) + ' 熟練度 ' + d.p + '%→' + np + '%，正在選擇評價', true, now);
            if (LP.open && S.cur === LP.cid)
                render();
            save();
            return;
        }
        afterRow(now);
    }
    function rateRow(now) {
        const L = LSt();
        let txt = '';
        if (L.rid && LP.data(L.rid).on !== false) {
            const r = ri(5);
            LP.set(L.rid, { r });
            const p = L.rp || [LP.data(L.rid).p, LP.data(L.rid).p];
            txt = rowName(L.rid) + ' 熟練度 ' + p[0] + '%→' + p[1] + '%，評價「' + LP.rate[r] + '」';
        }
        L.last = txt;
        L.rid = '';
        L.ph = 'rows';
        if (LP.open && S.cur === LP.cid)
            render();
        afterRow(now, txt);
    }
    function afterRow(now, txt) {
        const L = LSt();
        while (L.idx < L.list.length && !LP.data(L.list[L.idx]).on) {
            L.idx++;
        }
        if (L.idx >= L.list.length) {
            L.ph = '';
            L.list = [];
            if (txt)
                notice('已更改 ' + txt + '；學習進度更新完成', true, now);
            L.mid = '';
            try {
                LP.log(L.cid, now);
            }
            catch (e) { }
            save();
            if (typeof dailyTick === 'function')
                setTimeout(dailyTick, 500);
            return;
        }
        showRow(now, txt);
        L.due = rowDue(now);
        save();
    }
    function tick() {
        try {
            if (!S || !S.set || !S.contacts)
                return;
            (S.contacts || []).slice().forEach(c => { const prev = LP.cid; LP.cid = c.id; try {
                tickOne(c);
            }
            catch (e) { }
            finally {
                LP.cid = prev;
            } });
        }
        catch (e) { }
    }
    function tickOne(c) {
        {
            const L = LSt(), now = Date.now();
            if (!S.set.lpOn) {
                if (L.ph) {
                    if (L.ph === 'rows' || L.ph === 'rate')
                        dropNotice();
                    L.ph = '';
                    L.mid = '';
                    save();
                    if (typeof dailyTick === 'function')
                        setTimeout(dailyTick, 500);
                }
                return;
            }
            const tk = dk(), sun = new Date().getDay() === 0;
            if (!L.ph && sun && L.week !== tk && (!L.from || tk >= L.from)) {
                if (c && !c.dnd) {
                    const mid = new Date();
                    mid.setHours(0, 0, 0, 0);
                    const base = mid.getTime();
                    L.week = tk;
                    L.ph = 'w1';
                    L.cid = c.id;
                    L.idx = 0;
                    L.mid = '';
                    L.list = [];
                    L.due = base + sec('lpT1', 600);
                    notice('正在選擇要不要更改學習進度', false, base);
                    save();
                }
            }
            if (L.ph === 'dwait') {
                L.ph = '';
                save();
                return;
            } // 舊版殘留狀態
            /* 補跑：把已經到時間的步驟依序做完（程式關閉期間錯過的也一起補上），最多 400 步避免無限迴圈 */
            let g = 0;
            while (g++ < 400 && L.ph && now >= L.due) {
                const ph = L.ph, du = L.due;
                if (ph === 'w1')
                    judge(1, du);
                else if (ph === 'w2')
                    judge(2, du);
                else if (ph === 'rows')
                    stepRow(du);
                else if (ph === 'rate')
                    rateRow(du);
                else
                    break;
                if (L.ph === ph && L.due === du)
                    break;
            }
        }
    }
    /* 這位聯絡人今天是禮拜日、學習進度開著，且今天的流程還沒開始或還沒結束 → 他的每日留言先等（不帶聯絡人時：只要有任何一位在忙就算） */
    function busy(cid) {
        try {
            if (!S || !S.set || !S.set.lpOn || !S.contacts || !S.contacts.length)
                return false;
            if (!cid)
                return S.contacts.some(c => busy(c.id));
            const prev = LP.cid;
            LP.cid = cid;
            try {
                const L = LSt();
                if (L.ph && L.ph !== 'dwait')
                    return L.week === dk(); // 跨過午夜才結束的流程，不再擋隔天的每日留言
                const tk = dk();
                return new Date().getDay() === 0 && L.week !== tk && (!L.from || tk >= L.from);
            }
            finally {
                LP.cid = prev;
            }
        }
        catch (e) {
            return false;
        }
    }
    function callIn() {
        const c = cur();
        if (!S.set.lpOn) {
            toast('學習進度還沒開啟（設置→學習進度）');
            return;
        }
        if (!c)
            return;
        if (c.dnd) {
            toast(c.name + ' 免打擾中');
            return;
        }
        const prev = LP.cid;
        LP.cid = c.id;
        try {
            const L = LSt();
            if (L.ph) {
                toast('他正在處理學習進度了');
                return;
            }
            const now = Date.now();
            L.ph = 'w1';
            L.cid = c.id;
            L.idx = 0;
            L.mid = '';
            L.list = [];
            L.due = now + sec('lpT1', 600);
            notice('正在選擇要不要更改學習進度', false, now);
            save();
            toast('已喊 ' + c.name + ' 來看學習進度', 2200);
        }
        finally {
            LP.cid = prev;
        }
    }
    window.LPE = { call: callIn, tick, busy, toggled(on) { (S.contacts || []).forEach(c => { const prev = LP.cid; LP.cid = c.id; try {
        const L = LSt();
        if (L.ph === 'rows' || L.ph === 'rate')
            dropNotice();
        L.ph = '';
        L.mid = '';
        L.list = [];
        if (on)
            L.from = nextSun();
    }
    finally {
        LP.cid = prev;
    } }); save(); } };
    setInterval(tick, 3000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible')
        setTimeout(tick, 300); });
    setTimeout(tick, 2500);
})();
