/* ── 新增字卡：去編號、去重複 ── */
const NUMRE = /^\s*\d+\s*[.．、)）]\s*/;
function parseCardLines(t) { return String(t || '').split('\n').map(x => x.trim()).filter(Boolean).map(l => { const m = l.match(NUMRE); return m ? { text: l.slice(m[0].length).trim(), num: parseInt(m[0], 10) + '.', ni: parseInt(m[0], 10) } : { text: l, num: '' }; }).filter(o => o.text); }
function sortByNum(l) { return l.length > 1 && l.every(o => o.ni != null) ? l.map((o, i) => ({ o, i })).sort((x, y) => (x.o.ni - y.o.ni) || (x.i - y.i)).map(z => z.o) : l; }
let pendDup = null;
function addCommit(list, base) {
    const cache = {};
    let n = 0;
    list.forEach(e => { let id = e.cat; if (!id) {
        const k = e.newName;
        if (!cache[k]) {
            let g = S.cats.find(x => base && x.sc === base.sc && kc(x) === kc(base) && x.own === base.own && x.name === k);
            if (!g) {
                g = { id: uid(), sc: base.sc, kind: base.kind || 'card', name: k, on: 1, as: (base.as || []).slice(), own: base.own };
                if (base.big)
                    g.big = base.big;
                S.cats.push(g);
            }
            cache[k] = g.id;
        }
        id = cache[k];
    } S.cards.push({ id: uid(), cat: id, text: e.text, on: 1 }); n++; });
    save();
    closeSheet();
    render();
    toast(n ? '已添加 ' + n + ' 條' : '沒有新增（全部重複）');
}
function addEntries(ents, base) {
    const dups = [], seenNew = {};
    const scopeIds = b => new Set(S.cats.filter(x => x.sc === b.sc && kc(x) === kc(b) && x.own === b.own).map(x => x.id));
    ents.forEach(e => {
        const b = e.cat ? S.cats.find(x => x.id === e.cat) : base, sk = b ? (b.sc + '|' + kc(b) + '|' + (b.own || '')) : '?';
        if (!seenNew[sk])
            seenNew[sk] = new Map();
        const prev = seenNew[sk].get(e.text);
        if (prev) {
            dups.push({ orig: { label: prev.label, text: prev.text }, dup: e, oe: prev.e, internal: 1, del: 'n' });
            return;
        }
        seenNew[sk].set(e.text, { label: e.num || '', text: e.text, e });
        if (!b)
            return;
        const ids = scopeIds(b), hit = S.cards.filter(k => ids.has(k.cat) && k.text === e.text);
        if (hit.length) {
            const k0 = hit[0], g = S.cats.find(x => x.id === k0.cat), idx = S.cards.filter(k => k.cat === k0.cat).indexOf(k0) + 1;
            dups.push({ orig: { label: (g && g.id !== e.cat ? esc(g.name) + ' ' : '') + idx + '.', text: k0.text }, dup: e, oldIds: hit.map(k => k.id), del: 'o' });
        }
    });
    if (!dups.length) {
        addCommit(ents, base);
        return;
    }
    pendDup = { all: ents, base, dups };
    dupSheet();
}
/* 重複字卡通知框：每一組都能選要刪哪一個（點「舊」或「新」；再點一次取消，兩個都留） */
function dupSheet() {
    const d = pendDup;
    if (!d)
        return;
    const dups = d.dups, showNum = dups.some(x => x.dup.num), ln = (lab, t) => (showNum && lab ? lab + ' ' : '') + esc(t);
    const side = (i, w, lab, t, del) => '<button type="button" class="dup-s' + (del ? ' del' : '') + '" data-a="duptg" data-i="' + i + '|' + w + '"><span class="dup-k">' + (w === 'o' ? '舊' : '新') + '</span><span class="dup-t">' + ln(lab, t) + '</span><span class="dup-m">' + (del ? '刪除' : '保留') + '</span></button>';
    sheet('有 ' + dups.length + ' 組重複', '<p class="hint" style="margin:0 0 6px">點一下要刪除的那一個（紅色＝會被刪除）；再點一次取消。</p><div style="max-height:46vh;overflow-y:auto">' + dups.map((x, i) => '<div class="dup-g">' + side(i, 'o', x.orig.label, x.orig.text, x.del === 'o') + side(i, 'n', x.dup.num, x.dup.text, x.del === 'n') + '</div>').join('') + '</div><div style="display:flex;gap:8px;margin-top:8px"><button class="btn" data-a="dupkeep" style="flex:1;margin-top:0">全部保留</button><button class="btn s" data-a="dupdel" style="flex:1;margin-top:0">依選擇處理</button></div><button class="btn" data-a="dupcancel">取消新增</button>', 1);
}
function batchCats(c) { return !!(c && !['water', 'meal', 'sport', 'emoji'].includes(kc(c))); }
function addRow(c) {
    if (delMode)
        return multiBar();
    if (INS(kind))
        return '<div class="add card-add"><button class="btn s" data-a="insbat" style="width:100%">一鍵添加分類</button></div>';
    if (kind === 'emoji')
        return '<div class="add card-add"><button class="btn s" data-a="cimg" style="width:100%">上傳圖片</button></div>';
    return '<div class="add card-add"><input id="nc" placeholder="新增' + KN[kind] + '內容…"><button class="btn s" data-a="cadd" style="flex:none">新增</button><button class="btn" data-a="bat" style="flex:none">一鍵添加</button></div>';
}
const selAllHtml = (ctx, ids, sel) => { const all = ids.length && ids.every(x => sel.includes(x)); return '<button class="btn selall" data-a="sall" data-i="' + ctx + '" aria-label="全選"><span class="sq ' + (all ? 'on' : '') + '"></span>全選</button>'; };
function searchOn() { return !!cq.trim() && (kind === 'other' ? ['mood', 'heart', 'intent', 'status', 'ask'].includes(oPage) : kind !== 'emoji'); }
function cresList() { const q = cq.trim().toLowerCase(), ids = new Set((kind === 'other' && oPage ? ocats(oPage) : cats()).map(c => c.id)); return S.cards.filter(k => ids.has(k.cat) && (k.text || '').toLowerCase().includes(q)); }
function cardSelIds() { if (searchOn())
    return cresList().map(k => k.id); const c = S.cats.find(x => x.id === selCat); return c ? S.cards.filter(k => k.cat === c.id).map(k => k.id) : []; }
function multiBar() { const mv = !(kind === 'other' && (!oPage || ['water', 'meal', 'sport'].includes(oPage))); return '<div class="add card-add"><button class="btn d" data-a="mdel" style="flex:1">刪除' + (selC.length ? '（' + selC.length + '）' : '') + '</button>' + selAllHtml('c', cardSelIds(), selC) + (mv ? '<button class="btn" data-a="mmov" style="flex:1">移動</button>' : '') + '</div>'; }
function catConfirm(x) { const o = $('#sh2'); if (o)
    o.remove(); const d = document.createElement('div'); d.id = 'sh2'; d.setAttribute('data-a', 'cdlno'); d.style.cssText = 'position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:0 24px;background:#3c366a55'; d.innerHTML = '<div class="box" data-a="keep" style="border-radius:22px;border-bottom:1.5px var(--bs,dashed) var(--line);max-width:340px;padding:18px"><h2>是否確認刪除【' + esc(x.name) + '】？</h2><div class="confirm-btns"><button class="btn" data-a="cdlno">取消</button><button class="btn d" data-a="cdlok" data-i="' + x.id + '">確認刪除</button></div></div>'; document.body.appendChild(d); }
function catEditSheet() { const base = (kind === 'other' && oPage) ? ocats(oPage) : cats(), l = base.filter(x => !x.un); sheet('分類編輯', (l.length ? '<div class="catedit-list">' + l.map(x => '<div class="catedit-row" data-ce="' + x.id + '"><button class="ib mv cemv" data-a="cemv" aria-label="長按 0.5 秒後上下拖曳排序">⇅</button><span class="nm catedit-nm">' + esc(x.name) + '</span><button class="ib" data-a="cren" data-i="' + x.id + '" aria-label="修改分類名字">' + PENCIL + '</button>' + (kind === 'card' ? '<button class="ib" data-a="cmvb" data-i="' + x.id + '" aria-label="移到其他大分類" style="font-size:calc(12px*var(--fz,1))">移</button>' : '') + '<button class="ib" data-a="cdl" data-i="' + x.id + '" aria-label="刪除分類">' + TRASH + '</button></div>').join('') + '</div>' : '<div class="empty">還沒有手動添加的分類。</div>') + '<button class="btn catedit-done" data-a="close">完成</button>', 1); const bx = document.querySelector('#sh .box'); if (bx)
    bx.classList.add('catedit-box'); }
const insSeg = () => '<div class="seg">' + [['mem', '記憶字卡'], ['ext', '提取字卡']].map(([k, n]) => '<button class="' + (kind === k ? 'on' : '') + '" data-a="ikind" data-i="' + k + '">' + n + '<span class="sw ' + (scOff(k, 'e', S.cur) ? '' : 'on') + '" role="switch" aria-label="啟用或停用" data-a="isw" data-i="' + k + '"></span></button>').join('') + '</div>';
let recAllKeys = [];
const mailIds = () => { const all = S.letters || [], got = all.filter(x => x.from === 'ta'); return (mailTab === 'w' ? all.filter(x => x.from === 'me' && x.cid === S.cur) : mailTab === 'r' ? got : got.filter(x => x.star || mailKeep[x.id])).map(x => x.id); };
/* 常用：搜尋框（共用／專屬各搜自己的）。搜得到小分類名字或字卡內容；每筆兩行：
   小分類：大分類名字／小分類．小分類名字　字卡：大分類名字-小分類名字／字卡．字卡內容 */
function gres() {
    const q = gq.trim().toLowerCase();
    if (!q)
        return '';
    const has = t => String(t == null ? '' : t).toLowerCase().includes(q);
    const hl = t => { t = String(t == null ? '' : t); const lo = t.toLowerCase(); if (lo.length !== t.length)
        return esc(t); let r = '', p = 0, i = lo.indexOf(q); while (i >= 0) {
        r += esc(t.slice(p, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>';
        p = i + q.length;
        i = lo.indexOf(q, p);
    } return r + esc(t.slice(p)); };
    const MAX = 200, out = [];
    let total = 0;
    bigList().forEach(b => {
        S.cats.filter(x => x.sc === scope && kc(x) === 'card' && (scope !== 'e' || x.own === S.cur) && bigOf(x) === b.id).sort((x, y) => (y.un || 0) - (x.un || 0)).forEach(g => {
            const bn = esc(bigName(b));
            if (has(g.name)) {
                total++;
                if (out.length < MAX)
                    out.push('<div class="gr-i" data-a="gjump" data-i="' + g.id + '"><div class="gr-p">' + bn + '</div><div class="gr-t">小分類．' + hl(g.name) + '</div></div>');
            }
            S.cards.filter(k => k.cat === g.id && has(k.text)).forEach(k => {
                total++;
                if (out.length < MAX)
                    out.push('<div class="gr-i' + (k.on ? '' : ' off') + '" data-a="gjump" data-i="' + g.id + '|' + k.id + '"><div class="gr-p">' + bn + '-' + esc(g.name) + '</div><div class="gr-t">字卡．' + hl(k.text) + '</div></div>');
            });
        });
    });
    return out.length ? out.join('') + (total > MAX ? '<p class="hint" style="margin:8px 12px">只顯示前 ' + MAX + ' 筆，請輸入更多字縮小範圍。</p>' : '') : '<div class="empty">沒有符合的小分類或字卡。</div>';
}
function cres() {
    const l = cresList();
    const row = k => { const no = S.cards.filter(x => x.cat === k.cat).indexOf(k) + 1, inner = '<span class="cno">' + no + '</span><span class="grow">' + esc(k.text) + '<small>' + esc((S.cats.find(c => c.id === k.cat) || {}).name || '') + '</small></span>'; return delMode ? '<div class="ci" data-a="cs" data-i="' + k.id + '"><span class="ck ' + (selC.includes(k.id) ? 'on' : '') + '"></span>' + inner + '</div>' : '<div class="ci ' + (k.on ? '' : 'off') + '">' + inner + '<button class="ib" data-a="ce" data-i="' + k.id + '">' + PEN + '</button><button class="sw ' + (k.on ? 'on' : '') + '" data-a="ct" data-i="' + k.id + '"></button></div>'; };
    return l.length ? l.map(row).join('') + (delMode ? multiBar() : '') : '<div class="empty">沒有符合的字卡。</div>';
}
const vCards = () => {
    if (scope === 'e' && kind === 'ext' && S.cur && !S.cats.some(x => x.sv && x.own === S.cur))
        inspSavedCat(S.cur);
    if (kind !== 'other' && !S.cats.some(x => x.un && x.sc === scope && kc(x) === kind && (scope !== 'e' || x.own === S.cur))) {
        S.cats.push({ id: uid(), sc: scope, kind, name: '未分類', on: 1, as: [], own: scope === 'e' ? S.cur : undefined, un: 1 });
        save();
    }
    if (kind === 'card') {
        ensureBigUn();
        if (bigOpen && !bigList().some(b => b.id === bigOpen))
            bigOpen = null;
    }
    const title = '<h1>字卡</h1>';
    const tabs = '<div class="stabs">' + CTABS.map(([k, n]) => `<button class="stab ${tabOn(k) ? 'on' : ''}" data-a="kind" data-i="${k}">${n}</button>`).join('') + '</div>';
    if (kind === 'other')
        return oPage ? oPg() : '<div class="cards-top other-controls"><div class="cards-title">' + title + '</div>' + tabs + '</div>' + oList();
    const cs = cats();
    if (!cs.some(c => c.id === selCat)) {
        const f0 = cs.find(x => !x.un) || cs[0];
        selCat = f0 ? f0.id : null;
    }
    const c = cs.find(x => x.id === selCat), on = cq.trim();
    const SWI = sc => `<span class="sw ${scOff(kind, sc, S.cur) ? '' : 'on'}" role="switch" aria-label="啟用或停用" data-a="scsw" data-i="${sc}"></span>`;
    const seg = INS(kind) ? insSeg() : `<div class="seg"><button class="${scope === 's' ? 'on' : ''}" data-a="scope" data-i="s">共用${KN[kind]}${SWI('s')}</button><button class="${scope === 'e' ? 'on' : ''}" data-a="scope" data-i="e">專屬${KN[kind]}${SWI('e')}</button>${kind === 'pat' ? `<button class="${scope === 'm' ? 'on' : ''}" data-a="scope" data-i="m">我的拍一拍</button>` : ''}</div>`;
    const chips = catsOpen ? cs.map(x => `<button class="chip ${x.id === selCat ? 'on ' : ''}${x.on ? '' : 'off'}" data-a="cat" data-i="${x.id}">${esc(x.name)} ${S.cards.filter(k => k.cat === x.id).length}</button>`).join('') : '';
    const acts2 = c ? '<div class="acts2">' + '<button class="btn" data-a="cedit">分類編輯</button>' + '<button class="btn" data-a="dm">' + (delMode ? '完成選取' : '多選字卡') + '</button><button class="btn" data-a="ctog">' + (c.on ? '停用分類' : '啟用分類') + '</button></div>' : '';
    const sb = '<div class="sbrow' + (kind === 'emoji' ? ' end' : '') + '">' + (kind === 'emoji' ? '' : '<input id="cq" placeholder="搜尋' + KN[kind] + '" value="' + esc(cq) + '">') + acts2 + '</div>';
    const bar = `<div class="catwrap"><div class="chips"><button class="chip" data-a="ctgl">${catsOpen ? '▾' : '▸'}</button><button class="chip" data-a="cnew">＋ 新分類</button>${chips}</div></div>`;
    const offHint = (scope === 's' || scope === 'e') && scOff(kind, scope, S.cur) ? '<p class="hint" style="margin:-2px 2px 8px;color:#bf7181">已停用：「' + esc(cur().name) + '」不會抽取' + (INS(kind) ? '' : (scope === 's' ? '共用' : '專屬')) + KN[kind] + '。</p>' : '';
    if (kind === 'card') {
        const hint = '<p class="hint">每次抽取獨立、機會均等，可重複抽到同一張；不做保底、補償或排除。專屬字卡屬於目前的聯絡人，切換聯絡人會跟著切換。</p>', inner = b => '<div class="big-body">' + bar + '<div id="cres" style="' + (on ? '' : 'display:none') + '">' + (on ? cres() : '') + '</div><div id="cmain" style="' + (on ? 'display:none' : '') + '">' + (c ? cardList(c) + addRow(c) : '<div class="empty">這個大分類還沒有小分類，點上面的「＋ 新分類」新增。</div>') + hint + '</div>' + '</div>', rows = bigList().map((b, bi) => { const op = b.id === bigOpen, tn = b.un ? 'btu' : (bi % 2 ? 'bt2' : 'bt1'), sm = S.cats.filter(x => x.sc === scope && kc(x) === 'card' && (scope !== 'e' || x.own === S.cur) && bigOf(x) === b.id), allOff = sm.length > 0 && sm.every(x => !x.on), W = 124, row0 = '<div class="srow big-row' + (allOff ? ' bigoff' : '') + '" data-a="bigtog" data-i="' + b.id + '"><b class="big-nm">' + esc(bigName(b)) + '</b>' + (allOff ? '<span class="big-offtag">已停用</span>' : '') + (b.un ? '' : '<button class="ib big-pen" data-a="bigren" data-i="' + b.id + '" aria-label="編輯名稱">' + PEN + '</button>') + '<span class="grow"></span><span class="big-chev">' + (op ? '▾' : '▸') + '</span>' + (b.un ? '<span class="big-ph"></span>' : '<button class="ib mv bigmv" data-a="bigmv" aria-label="長按 0.5 秒後上下拖曳排序">⇅</button>') + '</div>', row = '<div class="big-swipe" style="--w:' + W + 'px" data-w="' + W + '">' + row0 + '<div class="big-acts"><button class="big-act off" data-a="bigoff" data-i="' + b.id + '">' + (allOff ? '啟用' : '停用') + '</button>' + (b.un ? '<button class="big-act del" data-a="bigclr" data-i="' + b.id + '">清空</button>' : '<button class="big-act del" data-a="bigdel" data-i="' + b.id + '">刪除</button>') + '</div></div>'; return '<div class="big-wrap ' + tn + (op ? ' open' : '') + '" data-b="' + b.id + '">' + (op ? '<div class="stickh big-stick"><div class="big-tintbox">' + row + sb + '</div></div>' + inner(b) : row) + '</div>'; }).join('');
        const gon = !!gq.trim();
        return '<div class="cards-top cards-unified big-top"><div class="cards-title">' + title + '</div>' + tabs + seg + offHint + '<div class="sbrow gq-row"><input id="gq" placeholder="搜尋' + (scope === 's' ? '共用' : '專屬') + '小分類、字卡" value="' + esc(gq) + '"></div></div><div id="gres" class="card gres" style="' + (gon ? '' : 'display:none') + '">' + (gon ? gres() : '') + '</div><div id="gmain" style="' + (gon ? 'display:none' : '') + '"><div class="card big-list" style="padding:0">' + rows + '</div><div class="big-newrow"><button class="btn" data-a="bigbat">一鍵添加</button><button class="btn s" data-a="bignew">＋ 新增大分類</button></div></div>';
    }
    return '<div class="cards-top cards-unified"><div class="cards-title">' + title + '</div>' + tabs + seg + offHint + sb + bar + '</div><div id="cres" style="' + (on ? '' : 'display:none') + '">' + (on ? cres() : '') + '</div><div id="cmain" style="' + (on ? 'display:none' : '') + '">' + (c ? (kind === 'emoji' ? egrid(c) : cardList(c)) : '<div class="empty">還沒有分類。</div>') + (c ? addRow(c) : '') + '<p class="hint">' + (INS(kind) ? '靈感拾取的內容屬於目前的聯絡人，各聯絡人之間不通用，切換聯絡人會跟著切換。' : '每次抽取獨立、機會均等，可重複抽到同一張；不做保底、補償或排除。專屬字卡屬於目前的聯絡人，切換聯絡人會跟著切換。') + '</p></div>';
};
let mailOpen = false, mailTab = 'w', mailRep = {}, pokeBusy = {};
let rQ = '', typingQ = {}, mailKeep = {}, keepSet = null, pendingChange = null, cpk = null, mailEdit = false, mailSel = [], mailReplyId = null, mailRepEdit = null, mailDraft = {}, mailDraftImgs = {}, recOpen = false, recEdit = false, recSel = [], recPage = null, recFav = 'h', recSeen = {}, qaTab = 'single', qaAdd = null, qaEditMode = false, qcSel = null, qd = { q: '', o: '', aq: '', ao: '', sv: '' }, qcSels = [], qaConfirm = null, qtDraft = null;
let gq = '', bigOpen = null, sTab = 0, sQ = '', sPage = null, delMode = false, cq = '', catsOpen = true, actsOpen = true, selC = [], oPage = null, addContact = false, moodEditMode = false, moodDraft = null;
const SETS = [
    ['一般', [['聊天室回覆設置', '被動回覆的時間、條數與各類型機率', 'r1'], ['聊天室其他設置', '通話與狀態設定', 'chatother'], ['靈感拾取', '記憶字卡與提取字卡的功能設置', 'inspset'], ['學習進度', '學習進度的判定時間、機率與熟練度變化', 'lpset'], ['朋友圈設置', '當前聯絡人發文、貼圖牆、貼圖回覆與留言設置', 'f'], ['信箱設置', '主動寫信與信件回覆的機率、信件內容', 'l'], ['每日留言與今日心情', '每日留言抽取與今日心情設定', 'daily'], ['通知設置', '聊天室通知的開關與提示音效', 'nt'], ['互動設置', '更多互動設定（之後增加）', 'r3']]],
    ['美化', [['主題', '', 'bgtheme'], ['統一更改', '', 'bgall'], ['主頁', '', 'bghome'], ['聯絡人介面', '', 'bgcontacts'], ['聊天室介面', '', 'bgchat'], ['字卡介面', '', 'bgcards'], ['設定介面', '', 'bgset']]],
    ['數據', [['備份與還原', '複製備份文字，或貼上還原', 'bk'], ['重設全部資料', '清除本機所有 Pearla 資料', 'rs']]],
    ['工具', [['問題診斷', '檢查環境、儲存、檔案載入與資料內容是否正常', 'diag'], ['常用網址', '收藏網址，也可以搜尋本站的程式檔', 'links']]],
    ['使用說明', CX_LIST],
    ['關於', [['聲明', '使用聲明（之後增加）', 'dc'], ['Nova 式回覆說明', '了解字卡如何排隊與回覆', 'nv'], ['系統抽取規則', '隨機系統遵守的規則', 'rl'], ['靈感提取說明與規則', '靈感拾取的說明與運作規則', 'insprule'], ['功能流程順序', '各功能判定與抽取的先後順序', 'flow']]]
];
const SICON = {
    links: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5"/><path d="M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>',
    diag: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M7 12h2.2l1.6-3 2.4 6 1.6-3H17"/>',
    lpset: '<path d="M5 5.5c2.5-1 5-1 7 .8 2-1.8 4.5-1.8 7-.8v13c-2.5-1-5-1-7 .8-2-1.8-4.5-1.8-7-.8z"/><path d="M12 6.3v13"/>',
    f: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8 8h8M8 11h6M8 15h3"/><circle cx="16.5" cy="15.5" r="1.5"/>',
    l: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="m4.5 7 7.5 6 7.5-6"/>',
    r1: '<path d="M4 5.5h15a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-4l-4 3v-3H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z"/><path d="M7 10h8m-2-2 2 2-2 2"/>', chatother: '<path d="M4 4.5h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z"/><path d="M18 10.5h1a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2v2l-3-2h-3"/>', daily: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M8 3.5v4M16 3.5v4M4 9.5h16M8 13h2M8 16.5h5"/><path d="m16 13 .7 1.7 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    r3: '<path d="m12 3 1.8 5.4L19 10.3l-5.2 1.8L12 17.5l-1.8-5.4L5 10.3l5.2-1.9z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    bgtheme: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.2-.5-1.3.2-2.6 1.6-2.6H17a4 4 0 0 0 4-4c0-5-4-9.200-9-9.200z"/><circle cx="7.500" cy="11" r="1.100"/><circle cx="10" cy="7" r="1.100"/><circle cx="14.500" cy="7.500" r="1.100"/>',
    bgall: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="var(--bg)"/><circle cx="15" cy="12" r="2" fill="var(--bg)"/><circle cx="8" cy="18" r="2" fill="var(--bg)"/>',
    bghome: '<path d="m3.5 10 8.5-7 8.5 7"/><path d="M5.5 9v11h13V9M9.5 20v-6h5v6"/>',
    bgcontacts: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19v-1.3a5.5 5.5 0 0 1 11 0V19z"/><path d="M16 5.5a3 3 0 0 1 0 5.8M17 14a4.5 4.5 0 0 1 3.5 4.4V19H17"/>',
    bgchat: '<path d="M4 5.5h16v11H11l-5.5 3v-3H4z"/><path d="M8 9h8M8 12.5h5"/>',
    bgcards: '<rect x="5" y="4" width="13" height="15" rx="2"/><path d="M8 8h7M8 11h7M8 14h4"/><path d="M18 7h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-1"/>',
    bgset: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V4a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2.9z"/>',
    nt: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    bk: '<path d="M4 8h16v11H4zM3 5h18v3H3z"/><path d="M9 12h6M12 10v5m-2-2 2 2 2-2"/>',
    rs: '<path d="M4.5 10A8 8 0 1 1 5 16"/><path d="M4.5 4v6h6"/><path d="M12 8v4l2.5 1.5"/>',
    dc: '<path d="M12 3 19 6v5c0 4.5-2.8 7.8-7 10-4.2-2.2-7-5.5-7-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-5"/>',
    nv: '<path d="M4 5h13v10H9l-5 3z"/><path d="M10 9h10v9l-3-2h-2"/><path d="M7 9h6M7 12h4"/>',
    rl: '<path d="M12 3v17M6 6h12M7 6l-3 6h6zM17 6l-3 6h6zM8 21h8"/><path d="M4 12a3 3 0 0 0 6 0M14 12a3 3 0 0 0 6 0"/>',
    tc: '<path d="M12 3C9 7 6 10 6 14a6 6 0 0 0 12 0c0-4-3-7-6-11z"/><path d="M9 15a3 3 0 0 0 3 3"/>'
};
const settingIcon = id => `<span class="si" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${SICON[id] || SICON.r3}</svg></span>`;
const PM_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>', PP_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>';
const prr = (k, n) => { const v = Math.round(+sget(k) || 0); return `<div class="sr"><span>${n}</span><b id="o-${k}">${v}%</b></div><div class="prr"><button type="button" class="pm" data-pk="${k}" data-d="-1" aria-label="減少">${PM_ICO}</button><input type="range" min="0" max="100" step="1" value="${v}" data-pk="${k}"><button type="button" class="pm" data-pk="${k}" data-d="1" aria-label="增加">${PP_ICO}</button></div>`; };
const sList = () => { const q = sQ.trim(); const rows = q ? SETS.flatMap(t => t[1]).filter(r => (r[0] + r[1]).includes(q)) : SETS[sTab][1]; return rows.length ? '<div class="card" style="padding:0">' + rows.map(r => (r[2].startsWith('bg') || r[2].startsWith('cx') || r[2] === 'diag' || r[2] === 'links') ? `<div class="srow" data-a="srow" data-i="${r[2]}">${settingIcon(r[2])}<b style="font-weight:400;font-size:calc(16px*var(--fz,1))">${r[0]}</b><span class="grow"></span><span style="color:var(--soft)">›</span></div>` : r[2] === 'tc' ? `<div class="srow">${settingIcon(r[2])}<b style="font-weight:400;font-size:calc(16px*var(--fz,1))">${r[0]}</b><span class="grow"></span><input type="color" class="color-input" id="tc" value="${S.ink || '#5f5b8d'}" style="width:48px;padding:2px"><button class="btn color-reset" data-a="tcx" style="padding:6px 12px;font-size:calc(12px*var(--fz,1))">還原</button></div>` : `<div class="srow" data-a="srow" data-i="${r[2]}">${settingIcon(r[2])}<b style="font-weight:400;font-size:calc(16px*var(--fz,1))">${r[0]}</b><span class="pill" data-a="shelp" data-i="${r[2]}">功能說明</span><span class="grow"></span><span style="color:var(--soft)">›</span></div>`).join('') + '</div>' : '<div class="empty">' + (q ? '沒有符合的設置項。' : '這裡還沒有項目，之後會增加。') + '</div>'; };
const RULES = '<div style="font-size:calc(14px*var(--fz,1));line-height:1.9"><p style="margin:0 0 8px"><b>Pearla 的隨機系統遵守以下規則：</b></p><p>① 每次字卡抽取都獨立進行。</p><p>② 所有符合條件的字卡，被抽中的機會完全相同。</p><p>③ 不排除重複結果，同一張字卡可以連續被抽到。</p><p>④ 不因連續抽到相同結果而調整機率。</p><p>⑤ 不設置保底或補償機制。</p><p>⑥ 不刻意平均分配結果。</p><p>⑦ 每一種互動的機率各自獨立判定。</p><p>⑧ 每項設定的數值只影響它所對應的那項互動。</p><p>⑨ 不根據你輸入的文字做語意分析。</p><p>⑩ 不根據之前的互動結果改變後續機率。</p><p>⑪ 被動回覆在發送訊息後先等 6 秒，6 秒過後才開始判定是否已讀不回；主動發送則在「最短時間」到「最長時間」之間隨機選一個時間，時間到了才判定發送取消機率；不論取消或發送，都要等到最長時間結束，才會開始下一次的隨機時間，所以最短到最長時間之間只會有一次主動發送流程。</p><p>⑫ 等待回覆期間不會預先選字卡，等待時間結束後才抽取並立即傳送；一旦抽出就一定會傳送，不會再做第二次「要不要傳」的判定。</p><p>⑬ 同一次回覆有多條時，所有字卡在同一時間抽好，但每隔 3 秒（暫定）才發送下一條。</p><p>⑭ 每條字卡的情緒、心意等判定各算各的，不受同一輪其他字卡影響。</p><p>⑮ emoji與顏文字：每選擇一條字卡後，會先等待設置的「選擇emoji時間」或「選擇顏文字時間」，時間結束才依各自的機率判定要不要加入。兩者的等待時間分開計算，先等emoji或先等顏文字完全隨機；抽中的emoji或顏文字會隨機出現在該條字卡的開頭或結尾，機率各一半。聊天室被動回覆、主動發送與聯絡人發布朋友圈都依照此規則。</p><p>⑯ 各類提醒、他的問題、他的吐槽都是額外發送的訊息，不佔用主動發送的字卡機率與次數。</p><p>⑰ 每日留言會在每日 0 點開始抽取；若抽取失敗，會在「最短抽取時間」～「最長抽取時間」之間隨機等待一段時間後再次抽取。若當時未開啟網頁，則於開啟網頁後立刻開始抽取；同一天重複開啟網頁不會重置或重新判定，必須等到已儲存的抽取時間結束。每天 0 點會重新建立當天的抽取時間段，不沿用前一天的時間段；抽取成功後，當天不再繼續抽取。</p><p>⑰-1 禮拜日例外：若學習進度開啟，禮拜日 0 點後先進行學習進度流程（判定、逐欄修改熟練條），整個流程結束後（含判定失敗或不變化），當天的每日留言才開始抽取；學習進度關閉、或不是禮拜日時，每日留言照常在 0 點開始。</p><p>⑱ 狀態會在程式開啟後開始計時，每到設定的抽取時間才判定一次是否更改狀態；重複開啟程式不會重置計時，必須等到設定時間結束後才會再次判定。若判定成功，會從狀態字卡中隨機抽取並顯示在聊天室名稱下方。</p><p>⑲ 所有計時以目前選定的聊天對象為單位，每個對象各自保存下一次狀態判定時間。</p><p>⑳ 引用消息：每一條回覆在選擇字卡之前，都會先依照設定的機率判定一次是否引用消息。判定成功時，會從你發出的最後 10 條訊息中隨機挑選一條來引用，掛在這一條回覆上。</p><p>㉑ 表情包：每一輪回覆都會依照設定的機率判定一次是否發送表情包；判定成功時，會從可抽取的表情包中隨機抽取一個，隨機插在本輪任一則回覆的前面或後面，所有可插入位置的機率完全相同（例如只有一則回覆時，插在它前面或後面的機率各一半）。</p><p>㉒ 拍一拍：每一輪回覆在「回覆最短時間」到「回覆最長時間」的等待結束後，才依照設定的機率判定一次是否拍一拍；判定成功時，會從可抽取的拍一拍（共用加上該聯絡人專屬）中隨機抽取一條，每一條被抽中的機會完全相同，並排在本輪所有回覆的最前面發出。拍一拍是額外發送的訊息，不佔用字卡的條數；若沒有可抽取的拍一拍，這一輪就不會拍。判定為已讀不回的那一輪不回覆，也不會拍一拍；主動發送同樣依拍一拍機率判定一次。</p><p>㉓ 聯絡人發布朋友圈：聯絡人會在「發布朋友圈時間」的最短與最長範圍內隨機選一個時間，時間到了才判定要不要發文。判定成功後，先依「選擇字卡時間」隨機等待一段時間，結束才開始抽取字卡；字卡抽取完畢，才依「選擇表情包時間」隨機等待，結束後依機率判定是否抽取表情包，判定成功才開始隨機抽取；表情包抽取完畢，再依「選擇貼紙時間」隨機等待，結束後依機率判定是否抽取貼紙，判定成功才開始隨機抽取，並在「放置貼紙時間」結束後，把貼紙放到貼圖牆上的隨機位置。全部選擇完成後才會一起發布到朋友圈。</p><p>㉔ 字卡、表情包、貼紙的數量不會事先決定，而是各自開始抽取時才決定，抽完才知道各有幾個。若聯絡人沒有任何表情包與貼紙可用，就不會發布貼圖牆。</p><p>㉕ 貼圖回覆：你在貼圖牆上貼了貼紙後，聯絡人會先等「判定是否回覆貼紙時間」，時間到再依機率判定要不要回覆；判定成功後，會在「選擇貼紙時間」的範圍內隨機等待一段時間才抽取貼紙；抽取完畢再等「放置貼紙時間」，貼紙會依序（每貼完一個隔 1 秒再貼下一個）出現在貼圖牆上的任意位置，也可能蓋在表情包或你的貼紙上。貼在聯絡人的貼文上，由該聯絡人回覆；貼在自己空間的貼圖牆上，由目前選定的聊天對象回覆。</p><p>㉖ 提取字卡與回覆的順序（被動回覆）：你發送訊息後，聯絡人先判定是否已讀不回。判定為已讀不回，就不會觸發提取字卡流程，也不會進入回覆流程；判定不是已讀不回，才開始整個提取字卡流程（等待判定時間 → 觸發機率判定 → 提取延遲 → 發送提取字卡），這個流程結束後（發送成功、判定失敗、沒有可提取的內容或功能關閉都算結束）才開始回覆字卡流程（等待輸入時間 → 發送字卡）。主動發送（含點聯絡人頭像的拍一拍）沒有已讀不回判定，維持第一則字卡訊息實際發出後才開始提取字卡流程；被動回覆與主動發送各有一份獨立的提取字卡設置。</p></div>';
const NOVA = '<div style="font-size:calc(14px*var(--fz,1));line-height:1.9"><p style="margin:0 0 10px"><b>Nova 式回覆</b>是「連著說的話併成一輪再回」的回覆方式，讓對方看起來像真的在讀你的話、想一想再回。</p><p>① 一輪只排一次隊：你連著發的幾句話併成同一輪，每位聯絡人各自只排一次隊。</p><p>② 骰子只擲一次：已讀不回、回幾條，在這一輪開始時擲定，之後補的句子不會重擲；拍一拍則在回覆等待時間結束後才判定一次；引用消息則在每一條回覆選擇字卡前各判定一次。</p><p>③ 到點時間：發送後先等 6 秒，沒有已讀不回，才從「回覆最短時間」到「回覆最長時間」之間隨機抽一個等待時間。</p><p>④ 補一句往後推：你每多補一句，到點時間往後推 1.5 秒，一輪最多替你多等 12 秒。</p><p>⑤ 各排各的：每位聯絡人各有自己的一輪，切去別的聯絡人發訊息，不會頂掉原本那一輪的計時。</p><p>⑥ 已讀不回：發送 6 秒後才開始判定；若擲到，小字當下就出現、這一輪不再回覆；沒擲到才開始抽等待時間與字卡。擲到已讀不回後會進入「已讀不回鎖定時間」（可在設置調整，默認 60 秒），這段時間內你發的訊息都會直接已讀不回。</p><p>⑦ 回覆內容：每一條都從字卡抽取，並在每條字卡抽取後，各自等待選擇時間再依 emoji、顏文字的機率決定要不要添加；表情包則是每一輪判定一次，成功就額外發送一個，並隨機插在任一則回覆的前面或後面；每次抽取獨立、機會均等。</p></div>';
function rulesHtml(q) { q = (q || '').trim(); if (!q)
    return RULES; const ps = RULES.match(/<p[^>]*>[\s\S]*?<\/p>/g) || [], ql = q.toLowerCase(), re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), hit = ps.filter(x => x.replace(/<[^>]+>/g, '').toLowerCase().includes(ql)); if (!hit.length)
    return '<div class="empty">沒有符合的內容。</div>'; return '<div style="font-size:calc(14px*var(--fz,1));line-height:1.9">' + hit.map(x => x.replace(/(<[^>]+>)|([^<]+)/g, (m, t, y) => t || y.replace(re, '<mark>$&</mark>'))).join('') + '</div>'; }
const rCard = q => '<div class="card set">' + rulesHtml(q) + '</div>';
const THEMES = Object.keys(THEME_DEFS).map(k => [k, THEME_DEFS[k].name, THEME_DEFS[k].swatch]);
function pickTheme(k, tone) { const nm = (THEMES.find(t => t[0] === k) || [])[1]; askChange('主題為「' + nm + '」' + (S.set.keepBg ? '' : '（背景會一併還原）'), 'all', () => { S.dmPrev = null; S.themeFonts = S.themeFonts || {}; S.themeFonts[curTheme()] = S.font || ''; if (!S.set.keepFont)
    S.font = S.themeFonts[k] || ''; S.theme = k; if (tone)
    S.jtone = tone;
else if (S.jtone === 'dark')
    S.jtone = (THEME_DEFS[k].tones || [['blue']])[0][0]; S.ink = ''; S.line = ''; S.shadow = ''; if (!S.set.keepBg) {
    S.bgColors = { all: '#f6f2ff' };
    S.bgs = {};
    S.bgAll = '';
    S.bg = '';
} applyTheme(); save(); render(); }); }
/* 深色模式種類：每個主題可在「主題」頁按月亮選擇；預設黑貓用「黑貓・深色」，其他主題用「手帳・黑灰」 */
function thmoonRefresh(th) { closeSheet(); toast('已設定', 1200); }
const DARKS = [['journal:dark', '手帳・黑灰', 'journal', 'dark'], ['cat:dark', '黑貓・深色', 'cat', 'dark'], ['moon', '月眠', 'moon', '']];
const darkKey = th => { const d = (S.darkPick || {})[th]; return d && DARKS.some(x => x[0] === d) ? d : (th === 'cat' ? 'cat:dark' : 'journal:dark'); };
const isDark = () => (['journal', 'cat'].includes(curTheme()) && S.jtone === 'dark') || (curTheme() === 'moon' && !!S.dmPrev);
/* 深色模式＝切到該主題設定的深色種類；再按一次回到原本的主題、配色、字色與背景（存在 S.dmPrev） */
function toggleDark() {
    if (isDark()) {
        const p = S.dmPrev;
        S.dmPrev = null;
        if (p && THEME_DEFS[p.theme]) {
            S.theme = p.theme;
            S.jtone = p.jtone || 'blue';
            S.ink = p.ink || '';
            S.line = p.line || '';
            S.shadow = p.shadow || '';
            if (p.bg) {
                S.bgColors = p.bg.bgColors;
                S.bgs = p.bg.bgs;
                S.bgAll = p.bg.bgAll;
                S.bg = p.bg.bg;
            }
        }
        else if (curTheme() === 'cat') {
            S.jtone = 'light';
            S.ink = '';
            S.line = '';
            S.shadow = '';
        }
        else {
            S.theme = 'journal';
            S.jtone = 'blue';
            S.ink = '';
            S.line = '';
            S.shadow = '';
        }
    }
    else {
        const dk = DARKS.find(x => x[0] === darkKey(curTheme())) || DARKS[0];
        S.dmPrev = { theme: curTheme(), jtone: S.jtone, ink: S.ink, line: S.line, shadow: S.shadow, bg: S.set.keepBg ? null : { bgColors: S.bgColors, bgs: S.bgs, bgAll: S.bgAll, bg: S.bg } };
        S.theme = dk[2];
        if (dk[3])
            S.jtone = dk[3];
        S.ink = '';
        S.line = '';
        S.shadow = '';
        if (!S.set.keepBg) {
            S.bgColors = { all: '#f6f2ff' };
            S.bgs = {};
            S.bgAll = '';
            S.bg = '';
        }
    }
    applyTheme();
    save();
    render();
}
const DM_ICON = { sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.2 5.8a9 9 0 0 1 0 12.4"/></svg>', mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6M21 9l-5 6"/></svg>', sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>', moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2z"/></svg>' };
function punctCard() {
    const l = ensurePunct(), tot = l.reduce((a, p) => a + (+p.w > 0 ? +p.w : 0), 0);
    return '<div class="card set"><h3>標點符號</h3><p class="hint" style="margin:0 0 8px">聊天室回覆裡，字卡與字卡之間會依權重隨機放一個標點（前一張已經有句尾標點就不再加）。權重越大越容易抽到，0 代表不抽；新加的標點預設權重 10。</p>' +
        (l.length ? l.map((p, i) => '<div class="sr" style="align-items:center"><span class="pun-t">' + esc(p.t) + '<small>' + (tot && +p.w > 0 ? Math.round(+p.w / tot * 100) + '%' : '0%') + '</small></span><span style="display:flex;gap:6px;align-items:center"><input type="number" inputmode="decimal" min="0" data-pw="' + i + '" value="' + (+p.w) + '" style="width:64px;text-align:right;padding:6px 8px"><button class="btn" style="width:auto;margin:0;padding:6px 10px" data-a="pundel" data-i="' + i + '" aria-label="刪除標點">×</button></span></div>').join('') : '<div class="empty" style="padding:8px 0">目前沒有標點，會固定用「。」。</div>') +
        '<div class="sr" style="align-items:center;margin-top:10px;gap:8px"><input id="punt" maxlength="6" placeholder="新增標點，例如 ～" style="flex:1;min-width:0"><input id="punw" type="number" inputmode="decimal" min="0" value="10" style="width:64px;text-align:right"><button class="btn s" style="width:auto;margin:0;flex:none" data-a="punadd">新增</button></div></div>';
}
const toneRow = (th, cur) => { const T = THEME_DEFS[th].tones, act = T.some(x => x[0] === S.jtone) ? S.jtone : T[0][0]; return '<div class="tone-row' + (cur === th ? '' : ' dim') + '"><span>配色</span>' + T.map(c => '<button type="button" class="tone-sw' + (cur === th && act === c[0] ? ' on' : '') + '" data-a="' + (th === 'journal' ? 'tone' : 'ctone') + '" data-i="' + c[0] + '" style="background:' + c[2] + '" aria-label="' + c[1] + '"></button>').join('') + '</div>'; };
const themeFontName = id => { const fid = id === curTheme() ? S.font : ((S.themeFonts || {})[id] || ''), F = fontOf(fid); return F ? F.name : (id === 'glass' ? '霞鶩文楷' : id === 'pixel' ? '像素字體' : '系統字體'); };
function themeCard() { const cur = curTheme(); return '<div class="card set"><div class="sr" style="align-items:center"><span>更改主題時保留背景</span><button class="sw ' + (S.set.keepBg ? 'on' : '') + '" data-a="sw" data-i="keepBg" aria-label="更改主題時保留背景"></button></div><div class="sr" style="align-items:center;margin-top:10px"><span>更改主題時保留當前字體</span><button class="sw ' + (S.set.keepFont ? 'on' : '') + '" data-a="sw" data-i="keepFont" aria-label="更改主題時保留當前字體"></button></div></div><div class="card set"><h3>主題</h3>' + THEMES.map(t => '<button type="button" class="theme-opt' + (t[0] === cur ? ' on' : '') + '" data-a="theme" data-i="' + t[0] + '"><span class="th-sw" style="background:' + t[2] + '"></span><span class="th-tx"><b>' + t[1] + '</b></span><span class="th-font" data-a="thfont" data-i="' + t[0] + '" role="button">' + esc(themeFontName(t[0])) + ' ›</span><span class="th-moon" data-a="thmoon" data-i="' + t[0] + '" role="button" aria-label="設定深色模式">' + DM_ICON.moon + '</span><span class="th-ck">' + (t[0] === cur ? '✓' : '') + '</span></button>' + (THEME_DEFS[t[0]].tones ? toneRow(t[0], cur) : '')).join('') + '<p class="hint">主題只改變顏色、質感與背景，功能與版面都不變。切換時會一併還原字體與外框顏色；開啟「更改主題時保留背景」後，已選的背景顏色與照片會保留，關閉則會一併還原為主題預設的背景。</p><p class="hint">每個主題右方是它目前的字體，點一下可以只換字體、不換主題。更換主題後會紀錄當前主題的字體，下一次更換主題，字體會一起換。</p></div>'; }
const GI_SVG = { "靈感拾取": "<path d=\"M16 5a7 7 0 0 0-4 12.7V21h8v-3.3A7 7 0 0 0 16 5z\"/><path d=\"M13 25h6M14 28h4\"/>", "數據": "<path d=\"M5 26h22\"/><rect x=\"8\" y=\"16\" width=\"4\" height=\"10\"/><rect x=\"14\" y=\"10\" width=\"4\" height=\"16\"/><rect x=\"20\" y=\"6\" width=\"4\" height=\"20\"/>", "朋友圈": "<circle cx=\"12\" cy=\"12\" r=\"3.5\"/><path d=\"M5 26c0-4.2 3-7.5 7-7.5s7 3.3 7 7.5\"/><circle cx=\"22\" cy=\"13\" r=\"3\"/><path d=\"M21.5 19c3.6 0 5.5 2.6 5.5 6\"/>", "群聊": "<path d=\"M5 6h13a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-6l-4 3.5V17H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z\"/><path d=\"M23 12h4a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1v3.5L22 22h-6a2 2 0 0 1-2-2v-1\"/>", "信箱": "<rect x=\"4\" y=\"8\" width=\"24\" height=\"16\" rx=\"2.5\"/><path d=\"m5 10 11 8 11-8\"/>", "紀念日": "<rect x=\"5\" y=\"7\" width=\"22\" height=\"19\" rx=\"3\"/><path d=\"M5 12h22M11 5v4M21 5v4\"/><path d=\"M16 23s-4-2.6-4-5.2a2.2 2.2 0 0 1 4-1 2.2 2.2 0 0 1 4 1c0 2.6-4 5.2-4 5.2z\"/>", "紀錄": "<rect x=\"7\" y=\"5\" width=\"18\" height=\"22\" rx=\"2.5\"/><path d=\"M11 11h10M11 16h10M11 21h6\"/>", "學習進度": "<path d=\"M16 9c-3-2-7-2.5-11-1v16c4-1.500 8-1 11 1z\"/><path d=\"M16 9c3-2 7-2.5 11-1v16c-4-1.500-8-1-11 1z\"/>", "檔案": "<path d=\"M4 9a2 2 0 0 1 2-2h6l3 3h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z\"/>", "番茄鐘": "<circle cx=\"16\" cy=\"18\" r=\"9\"/><path d=\"M12 9.5c1.500-1 3-.5 4 .5 1-1 2.500-1.500 4-.5M16 10V6\"/><path d=\"M16 14v4l3 2\"/>", "梅花易數": "<circle cx=\"16\" cy=\"9.500\" r=\"3.600\"/><circle cx=\"22.200\" cy=\"14\" r=\"3.600\"/><circle cx=\"19.800\" cy=\"21.300\" r=\"3.600\"/><circle cx=\"12.200\" cy=\"21.300\" r=\"3.600\"/><circle cx=\"9.800\" cy=\"14\" r=\"3.600\"/><circle cx=\"16\" cy=\"16\" r=\"1\"/>", "答案之書": "<rect x=\"7\" y=\"4\" width=\"18\" height=\"24\" rx=\"2.5\"/><path d=\"M11 4v24\"/><path d=\"M16 12a2.800 2.800 0 1 1 3.400 2.700c-.8.3-1.400.9-1.400 1.800\"/><path d=\"M18.500 21h.01\"/>", "小廚房": "<path d=\"M6 14h20v8a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z\"/><path d=\"M3 14h3M26 14h3M12 10c0-2 2-2 2-4M18 10c0-2 2-2 2-4\"/>", "塗鴉": "<path d=\"M6 22l1.500-5.500L20 4.500a2.100 2.100 0 0 1 3 0l1.500 1.500a2.100 2.100 0 0 1 0 3L12 21.500z\"/><path d=\"M17.500 7l4.500 4.500\"/><path d=\"M5 28c3-2 5 1 8-1s5 1 8-1 4 0 6-1\"/>", "尋蹤": "<path d=\"M16 28s-8-7-8-13a8 8 0 0 1 16 0c0 6-8 13-8 13z\"/><circle cx=\"16\" cy=\"15\" r=\"3\"/>", "商城": "<path d=\"M6 11h20l-1.500 15a2 2 0 0 1-2 1.800H9.500a2 2 0 0 1-2-1.800z\"/><path d=\"M11 14V9a5 5 0 0 1 10 0v5\"/>", "禮物櫃": "<rect x=\"5\" y=\"12\" width=\"22\" height=\"6\" rx=\"1.500\"/><path d=\"M7 18v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8M16 12v16\"/><path d=\"M16 12c-3 0-6-1-6-3.500S13 5 16 12zM16 12c3 0 6-1 6-3.500S19 5 16 12z\"/>" };
const GI = n => isG() && !curDef().img && GI_SVG[n] ? '<span class="gi"><svg viewBox="0 0 32 32" aria-hidden="true">' + GI_SVG[n] + '</svg></span>' : '';
/* 霧海：備忘錄、經期的半透明卡片（文字位置沿用原本設定） */
function GM(k) {
    if (!isG() || (curDef().img && (k === 'per' || k === 'memo')))
        return '';
    const sv = p => '<svg viewBox="0 0 32 32" aria-hidden="true">' + p + '</svg>';
    if (k === 'memo')
        return '<div class="gm"><div class="gm-t">' + sv(GI_SVG['塗鴉']) + '<span>備忘錄</span></div>' + memoM().lines.filter((y, i) => i >= (memoM().skip || 0)).map(y => '<i style="top:' + y + '%"></i>').join('') + '</div>';
    return '<div class="gm gp"><div class="gm-t">' + sv('<path d="M16 4s8 8.500 8 14a8 8 0 0 1-16 0c0-5.500 8-14 8-14z"/>') + '<span>經期</span></div></div>';
}
/* 霧海：每日留言、音樂播放器、日曆、底部導覽列也改成簡筆畫＋半透明 */
const GDM = () => '<span class="gdm"><b>每日留言</b></span>';
const CALART = {
    lav: { c: [16.8, 29.4, 41.7, 54, 66.3, 78.5, 90.2], r: [41.8, 50.5, 59.2, 67.7, 76.2, 84.9], t: [[53.6, 19.7, 'ym']] },
    moon: { c: [12.25, 25, 37.5, 50.1, 62.6, 75.25, 87.9], r: [41.8, 52, 62.1, 72.4, 82.6, 92.6], t: [[36.6, 25.7, 'y'], [59.4, 25.7, 'm']] }
};
function CALIMG() {
    const A = CALART[curTheme()], img = '<img src="' + AS('calendar') + '" alt="日曆">';
    if (!A)
        return img;
    const n = new Date(), y = n.getFullYear(), m = n.getMonth(), first = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate(), td = n.getDate();
    let h = '<span class="cal-art ' + curTheme() + '">' + img;
    A.t.forEach(([x, yy, k]) => { h += '<span class="ca t" style="left:' + x + '%;top:' + yy + '%">' + (k === 'ym' ? y + ' 年 ' + (m + 1) + ' 月' : k === 'y' ? y : (m + 1)) + '</span>'; });
    for (let d = 1; d <= dim; d++) {
        const i = first + d - 1, c = i % 7, r = Math.floor(i / 7);
        if (r > 5)
            break;
        h += '<span class="ca' + (d === td ? ' today' : '') + '" style="left:' + A.c[c] + '%;top:' + A.r[r] + '%">' + d + '</span>';
    }
    return h + '</span>';
}
const GCAL = () => {
    const d = new Date(), y = d.getFullYear(), m = d.getMonth(), first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate(), pn = new Date(y, m, 0).getDate(), MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    let cells = '';
    for (let i = 0; i < 42; i++) {
        const day = i - first + 1;
        cells += day >= 1 && day <= n ? '<span' + (day === d.getDate() ? ' class="today"' : '') + '>' + day + '</span>' : '<span class="o">' + (day < 1 ? pn + day : day - n) + '</span>';
    }
    return '<div class="gcard gcal"><i class="ring r1"></i><i class="ring r2"></i><div class="gcal-dots"></div><div class="gcal-cap">THE LITTLE DAYS</div><div class="gcal-h">' + MN[m] + '<small>' + y + '</small></div><div class="gcal-ym">' + y + ' / ' + String(m + 1).padStart(2, '0') + '</div><div class="gcal-w">' + ['日', '一', '二', '三', '四', '五', '六'].map(x => '<span>' + x + '</span>').join('') + '</div><div class="gcal-g">' + cells + '</div><div class="gcal-ft"><span>' + y + '年' + (m + 1) + '月' + d.getDate() + '日</span><em>a little day, a lovely memory.</em></div></div>';
};
const GTAB = { home: '<path d="M5 15 16 5l11 10M8 13v13h16V13"/><path d="M13 26v-7h6v7"/>', contacts: '<rect x="6" y="5" width="20" height="22" rx="3"/><circle cx="16" cy="13" r="3.500"/><path d="M9.500 23c.8-3.500 3.200-5 6.500-5s5.700 1.500 6.500 5"/>', chat: GI_SVG['群聊'], cards: '<rect x="8" y="7" width="16" height="20" rx="2.500"/><path d="M12 3.500h10.500a2 2 0 0 1 2 2V22"/><path d="M16 21s-4-2.600-4-5.200a2.200 2.200 0 0 1 4-1 2.200 2.200 0 0 1 4 1c0 2.600-4 5.200-4 5.200z"/>', set: '<circle cx="16" cy="16" r="7.500"/><circle cx="16" cy="16" r="2.800"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.500 7.500l2.100 2.100M22.400 22.400l2.100 2.100M24.500 7.500l-2.100 2.100M9.600 22.400l-2.100 2.100"/>' };
function sPg() { const r = SETS.flatMap(t => t[1]).find(x => x[2] === sPage); return '<div class="ph2"><button class="ib" data-a="sback">‹</button><h1>' + (r ? r[0] : '') + '</h1>' + (sPage === 'r1' ? '<button class="ib hp" data-a="help">?</button>' : '') + '</div>' + ((['nt', 'imgc', 'lpset', 'bgtheme', 'bk', 'rs', 'diag', 'links'].includes(sPage) || /^cx/.test(sPage)) ? '' : '<p class="hint cset-note">這一頁是「' + esc(cur().name) + '」的專屬設置，每位聯絡人各自獨立；沒改過的項目沿用共用預設。切換聯絡人後，這裡會顯示對方自己的設置。</p>') + sBody(sPage); }
function sBody(id) {
    if (id && /^cx/.test(id))
        return cxPage(id);
    if (id === 'links')
        return window.PLinks ? PLinks.page() : '';
    if (id === 'diag')
        return window.PDiag ? PDiag.page() : '<p class="hint">診斷模組沒有載入，請完全關閉 App 後重開。</p>';
    const N3 = (k, l) => { const t = Math.round(sget(k) || 0), a = [Math.floor(t / 3600), Math.floor(t % 3600 / 60), t % 60], I = (q, v) => `<input type="number" inputmode="numeric" data-t3="${k}" data-p="${q}" value="${v}" style="width:42px;text-align:right;padding:6px 4px">`; return `<div class="sr" style="align-items:center"><span>${l}</span><span>${I('h', a[0])} 時 ${I('m', a[1])} 分 ${I('s', a[2])} 秒</span></div>`; };
    const N = (k, l, u) => u === '%' ? prr(k, l) : `<div class="sr" style="align-items:center"><span>${l}</span><span><input type="number" inputmode="decimal" data-n2="${k}" data-u="${u}" value="${sget(k)}" style="width:${u === '秒' ? '54px' : '84px'};text-align:right;padding:${u === '秒' ? '6px 4px' : '6px 10px'}"> ${u}</span></div>`;
    const C = h => '<div class="card set">' + h + '</div>';
    const IV = (k, mk) => { const v = sget(k), t = Math.round(ivOf(v, +sget(mk) || 0)), a = [Math.floor(t / 3600), Math.floor(t % 3600 / 60), t % 60], I = (q, x) => `<input type="number" inputmode="numeric" data-t3="${k}" data-p="${q}" value="${x}" style="width:42px;text-align:right;padding:6px 4px">`; return `<div class="sr" style="align-items:center"><span>判定成功後的間隔時間</span><span>${I('h', a[0])} 時 ${I('m', a[1])} 分 ${I('s', a[2])} 秒</span></div>`; };
    const M2 = (k, l) => { const t = Math.round(sget(k) || 0), a = [Math.floor(t / 60), t % 60], I = (q, v) => `<input type="number" inputmode="numeric" data-t3="${k}" data-p="${q}" value="${v}" style="width:42px;text-align:right;padding:6px 4px">`; return `<div class="sr" style="align-items:center"><span>${l}</span><span>${I('m', a[0])} 分 ${I('s', a[1])} 秒</span></div>`; };
    if (id === 'r1') {
        const TM = (p, k, l) => p === 'a' ? N3(k, l) : N(k, l, '秒');
        const B = (t, p, w) => { const ck = p === 'a' ? 'acancel' : 'ghost', cn = p === 'a' ? '發送取消機率' : '已讀不回機率'; return C('<h3>' + t + '</h3>' + (p === 'a' ? `<div class="sr" style="align-items:center"><span>開啟主動發送</span><button class="sw ${S.set.aon ? 'on' : ''}" data-a="sw" data-i="aon"></button></div>` : '') + TM(p, p + 'rmin', w + '最短時間') + TM(p, p + 'rmax', w + '最長時間') + (p === 'a' ? IV('ariv', 'armin') : '') + N(p + 'cmin', w + '條數最少', '條') + N(p + 'cmax', w + '條數最多', '條') + N(p + 'fmin', '一條回覆裡最少字卡', '條') + N(p + 'fmax', p === 'a' ? '一條訊息裡最多字卡' : '一條回覆裡最多字卡', '條') + N(ck, cn, '%') + (p === '' ? M2('ghostLock', '已讀不回鎖定時間') : '') + N(p + 'pat', '拍一拍機率', '%') + N(p + 'emoji', '表情包機率', '%') + N(p + 'emj', 'emoji機率', '%') + N(p + 'emjT', 'emoji選擇時間', '秒') + N(p + 'kao', '顏文字機率', '%') + N(p + 'kaoT', '顏文字選擇時間', '秒')); };
        return B('被動回覆', '', '回覆') + B('主動發送', 'a', '發送') + C('<h3>點擊頭像發送消息</h3>' + N('avatarSend', '點擊後發送消息時間', '秒') + '<p class="hint">點擊頭像發送消息除了時間設置，其他設置皆與主動發送設置一致。</p>') + C('<h3>標籤設置</h3>' + N('mood', '情緒出現機率', '%') + N('heart', '心意出現機率', '%') + N('intent', '交流意圖出現機率', '%') + N('tagMin', '標籤抽取時間最短', '秒') + N('tagMax', '標籤抽取時間最長', '秒') + '<p class="hint">情緒、心意、交流意圖標籤判定成功後，會在設置時間內隨機一段時間抽出標籤；抽出標籤後，聯絡人的回覆才會一起發出來。</p>') + punctCard() + C('<h3>引用消息</h3><div class="sr" style="align-items:center"><span>使用引用消息</span><button class="sw ' + (S.set.qmOn ? 'on' : '') + '" data-a="sw" data-i="qmOn"></button></div>' + N('qmProb', '引用消息機率', '%')) + C('<h3>提醒設置</h3>' + N('rwater', '喝水提醒機率', '%') + N3('rwaterT', '喝水提醒時間') + N('rmeal', '吃飯提醒機率', '%') + N3('rmealT', '吃飯提醒時間') + N('rsport', '運動提醒機率', '%') + N3('rsportT', '運動提醒時間') + '<p class="hint">每到設定時間就判定一次要不要發送提醒，成功就從該提醒的字卡抽一張；喝水、吃飯、運動各自計時、互不影響。</p>') + C('<h3>標記</h3><div class="sr"><span>重要訊息標記圖形</span></div><div class="mkp">' + Object.keys(MK).map(k => `<button class="mkb ${(S.set.mk || 'star') === k ? 'on' : ''}" data-a="mk" data-i="${k}">${MK[k]}<small>${MKN[k]}</small></button>`).join('') + '</div><div class="sr" style="align-items:center"><span>重要訊息標記顏色</span><span class="color-field"><input type="color" class="color-input" id="markColor" value="' + (S.set.starColor || S.ink || '#5f5b8d') + '"><button class="btn color-reset" data-a="markColorReset">還原</button></span></div>' + N('star', '重要訊息標記機率', '%')) + '<p class="hint">機率皆為 0% 到 100%。標題旁的 ? 有說明。</p>';
    }
    if (id === 'r2')
        return C(N('star', '重要訊息標記機率', '%') + N('mood', '情緒出現機率', '%') + N('heart', '心意出現機率', '%') + N('intent', '交流意圖出現機率', '%'));
    if (id === 'chatother')
        return C('<h3>錄音</h3><div class="sr" style="align-items:center"><span>收入聲音</span><button class="sw ' + (S.set.recSound ? 'on' : '') + '" data-a="sw" data-i="recSound"></button></div><p class="hint" style="margin:4px 0 10px">關閉時點擊錄音不會真的錄音，只會單純計算秒數並發送「語音」訊息。</p><button class="btn" data-a="mictest" style="margin:0 0 10px">測試麥克風（實際取得並偵測聲音）</button><div class="sr" style="align-items:center"><span>錄音觸發回覆</span><button class="sw ' + (S.set.recReply ? 'on' : '') + '" data-a="sw" data-i="recReply"></button></div><p class="hint" style="margin:4px 0 0">關閉後發送錄音不會觸發聯絡人回覆。</p>') + C('<h3>狀態</h3><div class="sr" style="align-items:center"><span>狀態開關</span><button class="sw ' + (S.set.statusOn ? 'on' : '') + '" data-a="sw" data-i="statusOn"></button></div>' + N3('statusWindow', '抽取狀態時間') + N('statusProb', '抽取成功機率', '%')) + C('<h3>收藏</h3>' + N('favProb', '消息被收藏機率', '%') + '<p class="hint" style="margin:8px 0 0">聯絡人不會收藏他自己的消息</p>');
    if (id === 'daily') {
        const D2 = (k, l) => { const t = Math.round(S.set[k] || 0), a = [Math.floor(t / 60), t % 60], I = (q, v) => `<input type="number" inputmode="numeric" data-t3="${k}" data-p="${q}" value="${v}" style="width:42px;text-align:right;padding:6px 4px">`; return `<div class="sr" style="align-items:center"><span>${l}</span><span>${I('m', a[0])} 分 ${I('s', a[1])} 秒</span></div>`; };
        const D3 = (k, l) => { const t = Math.round(S.set[k] || 0), a = [Math.floor(t / 3600), Math.floor(t % 3600 / 60), t % 60], I = (q, v) => `<input type="number" inputmode="numeric" data-t3="${k}" data-p="${q}" value="${v}" style="width:42px;text-align:right;padding:6px 4px">`; return `<div class="sr" style="align-items:center"><span>${l}</span><span>${I('h', a[0])} 時 ${I('m', a[1])} 分 ${I('s', a[2])} 秒</span></div>`; };
        return C('<h3>每日留言</h3><div class="sr" style="align-items:center"><span>每日留言開關</span><button class="sw ' + (S.set.dailyOn ? 'on' : '') + '" data-a="sw" data-i="dailyOn"></button></div><div class="sr" style="align-items:center"><span>新留言通知</span><button class="sw ' + (S.set.dailyNotify ? 'on' : '') + '" data-a="sw" data-i="dailyNotify"></button></div>' + N('dailyProb', '是否留言抽取機率', '%') + D2('dailyWmin', '最短抽取時間') + D3('dailyWmax', '最長抽取時間') + N('dailyMin', '留言內容字卡數量最少', '條') + N('dailyMax', '留言內容字卡數量最多', '條') + N('dailyKao', '顏文字機率', '%') + N('dailyEmoji', 'emoji機率', '%')) + C('<h3>今日心情</h3><div class="sr" style="align-items:center"><span>今日心情開關</span><button class="sw ' + (S.set.dailyMoodOn ? 'on' : '') + '" data-a="sw" data-i="dailyMoodOn"></button></div>' + D2('moodSel', '今日心情選擇時間') + '<p class="hint" style="margin-top:8px">當每日留言成功抽取字卡才會一起抽取今日心情；抽取字卡後，會再等「今日心情選擇時間」才顯示。</p>');
    }
    if (id === 'nt') {
        const SW = (k, l, h) => '<div class="sr" style="align-items:center"><span>' + l + '</span><button class="sw ' + (S.set[k] ? 'on' : '') + '" data-a="sw" data-i="' + k + '"></button></div>' + (h ? '<p class="hint" style="margin:4px 0 6px">' + h + '</p>' : ''), SS = (k, none) => '<div class="sr" style="align-items:center;gap:8px;margin:8px 0 0"><span>音效</span><span style="display:flex;gap:6px;align-items:center"><select class="mh-in" data-snd="' + k + '" style="width:auto;min-width:104px;padding:6px 8px">' + (none ? '<option value="none"' + (S.set[k] === 'none' ? ' selected' : '') + '>無聲</option>' : '') + SND.map(([v, n]) => '<option value="' + v + '"' + (S.set[k] === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><button class="btn" style="width:auto;padding:6px 10px;margin:0" data-a="sndtest" data-i="' + k + '" aria-label="試聽">▶</button></span></div>', G = h => '<div style="padding:12px 0;border-top:1.5px var(--bs,dashed) var(--line)">' + h + '</div>';
        return C('<h3>聊天室通知</h3>' + G(SW('ntMeOn', '使用者發送訊息音效') + SS('ntMeSnd')).replace('border-top:1.5px var(--bs,dashed) var(--line)', 'border-top:0') + G(SW('ntTaOn', '聯絡人發送訊息音效') + SS('ntTaSnd')) + G(SW('ntCurOn', '當前聯絡人消息通知', '開啟後在聊天室以外的頁面收到消息時會跳出通知') + SS('ntCurSnd', 1)) + G(SW('ntOthOn', '非當前聯絡人消息通知', '開啟後，在聊天室以外的頁面、非當前聯絡人聊天室也能收到通知') + SS('ntOthSnd', 1)) + G(SW('ntStarOn', '☆重要聯絡人消息通知', '開啟後，非當前聯絡人消息通知關閉也可收到重要聯絡人消息通知') + SS('ntStarSnd', 1))) + '<p class="hint">音效由手機即時合成；若沒有聲音，請確認手機未開靜音，並先點一下畫面。</p>' + C('<h3>月曆通知</h3><div class="sr" style="align-items:center"><span>晚點提醒時間</span><span><input type="number" inputmode="decimal" data-n2="calLaterH" data-u="時" value="' + (S.set.calLaterH == null ? 5 : S.set.calLaterH) + '" style="width:54px;text-align:right;padding:6px 4px"> 時 <input type="number" inputmode="decimal" data-n2="calLaterM" data-u="分" value="' + (S.set.calLaterM == null ? 0 : S.set.calLaterM) + '" style="width:54px;text-align:right;padding:6px 4px"> 分</span></div><p class="hint" style="margin:4px 0 0">月曆提醒框按「晚點提醒」後，隔這段時間會再跳出提醒；「明日提醒」則是明天再提醒。預設 5 小時。</p>');
    }
    if (id === 'r3')
        return '<div class="empty">互動設置之後會加入更多項目。</div>';
    if (id === 'f') {
        const c = cur(), m = cmo(c), MCM = p => N(p + 'Prob', p === 'cr' ? '留言回覆機率' : '主動留言機率', '%') + N(p + 'Tmin', '留言最短時間', '秒') + N(p + 'Tmax', '留言最長時間', '秒') + N(p + 'Nmin', '留言條數最少', '條') + N(p + 'Nmax', '留言條數最多', '條') + N(p + 'Fmin', '一條留言裡最少字卡', '條') + N(p + 'Fmax', '一條留言裡最多字卡', '條') + N(p + 'Ep', '表情包機率', '%') + N(p + 'Emj', 'emoji機率', '%') + N(p + 'EmjT', 'emoji選擇時間', '秒') + N(p + 'Kao', '顏文字機率', '%') + N(p + 'KaoT', '顏文字選擇時間', '秒'), SW = (i, l, h) => '<div class="sr" style="align-items:center"><span>' + l + '</span><button class="sw ' + (m[i] ? 'on' : '') + '" data-a="cmsw" data-i="' + i + '"></button></div>' + (h ? '<p class="hint" style="margin:4px 0 6px">' + h + '</p>' : ''), SWG = (k, l) => '<div class="sr" style="align-items:center"><span>' + l + '</span><button class="sw ' + (S.set[k] ? 'on' : '') + '" data-a="sw" data-i="' + k + '"></button></div>';
        return C('<h3>當前聯絡人發布朋友圈設置</h3><p class="hint" style="margin:-4px 0 8px">目前設置的是「' + esc(c.name) + '」；在聊天室切換聯絡人後，這裡會顯示該聯絡人自己的設置。</p>' + SW('on', '發文') + N('cm.prob', '發文機率', '%') + SW('wall', '發布貼圖牆', '當聯絡人沒有選擇任何表情包和貼紙就不會發布貼圖牆') + N3('cm.tmin', '發布朋友圈時間最短') + N3('cm.tmax', '發布朋友圈時間最長') + IV('cm.iv', 'cm.tmin') + '<p class=\"hint\">使用說明：選擇發布後，等「判定成功後的間隔時間」（沒設定就是最短時間）結束就可以開始下一次發布流程。取消發布後，等最長時間結束後才會開始發布流程。</p>') + C('<h3>聯絡人發文設置</h3>' + N('mpcmin', '選擇字卡時間最短', '秒') + N('mpcmax', '選擇字卡時間最長', '秒') + N('mpnmin', '內容字卡數最少', '條') + N('mpnmax', '內容字卡數最多', '條') + N('mpemj', 'emoji機率', '%') + N('mpemjT', '選擇emoji時間', '秒') + N('mpkao', '顏文字機率', '%') + N('mpkaoT', '選擇顏文字時間', '秒') + '<p class="hint">每選擇一條字卡後，會先等待選擇時間，時間結束才判定要不要加入emoji或顏文字；兩者的等待時間分開計算，先後順序隨機。</p>') + C('<h3>聯絡人發布貼圖牆內容</h3>' + N('mwEp', '貼圖牆表情包機率', '%') + M2('mwEmin', '選擇表情包最短時間') + M2('mwEmax', '選擇表情包最長時間') + N('mwNmin', '貼圖牆內表情包最少張數', '張') + N('mwNmax', '貼圖牆內表情包最多張數', '張') + N('mwSp', '貼圖牆貼紙使用機率', '%') + M2('mwSmin', '選擇貼紙時間最短時間') + M2('mwSmax', '選擇貼紙時間最長時間') + N('mwKmin', '貼圖牆貼紙最少', '張') + N('mwKmax', '貼圖牆貼紙最多', '張') + N('mwPlace', '放置貼紙時間', '秒')) + C('<h3>朋友圈通知</h3>' + SWG('momNotify', '聯絡人發布、留言、回覆時通知') + '<p class="hint" style="margin:4px 0 0">聯絡人發布朋友圈、留言或回覆時，在螢幕上方顯示浮窗，並在該聯絡人的聊天室留下通知；點擊通知會跳到「朋友圈 → 聯絡人貼文」。</p>') + C('<h3>貼圖回覆</h3>' + SWG('srOn', '貼圖回覆') + N('srJudge', '判定是否回覆貼紙時間', '秒') + N('srProb', '回覆貼紙機率', '%') + N('srMin', '選擇貼紙最短時間', '秒') + M2('srMax', '選擇貼紙最長時間') + N('srNmin', '回覆貼紙最少', '張') + N('srNmax', '回覆貼紙最多', '張') + N('srPlace', '放置貼紙時間', '秒')) + C('<h3>聯絡人主動留言與貼紙</h3>' + SWG('cmOn', '留言其他聯絡人朋友圈內容') + MCM('cm') + N('cmSkP', '回覆貼紙機率', '%') + N('cmSkMin', '貼紙選擇最短時間', '秒') + M2('cmSkMax', '貼紙選擇最長時間') + N('cmSkNmin', '回覆貼紙最少', '張') + N('cmSkNmax', '回覆貼紙最多', '張') + '<p class="hint">主動留言全部送出後，等 3 秒才依「回覆貼紙機率」判定要不要在這則貼文的貼圖牆上貼貼紙（貼文沒有貼圖牆就不貼）；判定成功後，再等 0.5 秒，在「貼紙選擇最短～最長時間」內隨機選一段時間，時間到再等 0.5 秒決定張數，之後每選一張貼紙、每選一次位置都間隔 0.5 秒。</p><p class="hint">聯絡人發布朋友圈後，其他聯絡人各自判定是否留言；判定成功後，會在最短～最長時間內隨機一段時間才送出留言。留言條數、每條留言的字卡數、emoji／顏文字的選擇方式與聊天室相同；表情包機率每輪只判定一次，抽中會用一張表情包當作一條留言。</p>') + C('<h3>回覆留言</h3>' + SWG('crOn', '回覆其他聯絡人留言') + SWG('crSame', '其他設置皆與主動留言相同') + '<p class="hint" style="margin:4px 0 6px">聯絡人也會回覆你的留言：點聯絡人的留言可以回覆，被回覆的聯絡人依下方機率判定是否回覆你，你再回覆就再判定一次，判定失敗或你不再回覆就停止。</p>' + (S.set.crSame ? '<p class="hint" style="margin:4px 0 0">回覆留言的機率、時間、條數與字卡設置，都使用上方「聯絡人主動留言」的設置。</p>' : MCM('cr')));
    }
    if (id === 'l') {
        const SW = (k, l) => `<div class="sr" style="align-items:center"><span>${l}</span><button class="sw ${S.set[k] ? 'on' : ''}" data-a="sw" data-i="${k}"></button></div>`;
        return C('<h3>信件通知</h3><div class="sr" style="align-items:center"><span>收到信件時收到通知</span><button class="sw ' + (S.set.letterNotify ? 'on' : '') + '" data-a="sw" data-i="letterNotify"></button></div><p class="hint" style="margin:4px 0 10px">收到信件（或回信）時，在螢幕上方顯示 6 秒的浮窗，並在該聯絡人的聊天室留下通知；點擊通知會跳到信箱。</p><div class="sr" style="align-items:center"><span>主頁信件圖標通知</span><button class="sw ' + (S.set.letterBadge ? 'on' : '') + '" data-a="sw" data-i="letterBadge"></button></div><p class="hint" style="margin:4px 0 0">開啟後，主頁信箱圖示右上角會顯示收到的信件數，超過 9 封顯示 9+。</p>') + C('<h3>效果</h3><div class="sr" style="align-items:center"><span>寫信音效</span><button class="sw ' + (S.set.penSnd ? 'on' : '') + '" data-a="sw" data-i="penSnd"></button></div><div class="sr" style="align-items:center"><span>音量大小</span><span style="display:flex;align-items:center;gap:8px"><input type="range" min="0" max="100" step="1" data-pvol value="' + (S.set.penVol == null ? 50 : Math.round(+S.set.penVol || 0)) + '" style="width:130px;accent-color:var(--lav);padding:0"><b id="pvl" style="font-weight:500;min-width:38px;text-align:right">' + (S.set.penVol == null ? 50 : Math.round(+S.set.penVol || 0)) + '%</b></span></div>') + C('<h3>信件內容</h3>' + N('lcmin', '最少字卡條數', '條') + N('lcmax', '最多字卡條數', '條') + N('lemo', '使用表情包機率', '%') + N('lemomax', '表情包限制最多', '張') + N('lemj', '使用emoji機率', '%') + N('lkao', '使用顏文字機率', '%') + '<p class="hint">每一個字卡都會各判定一次是否加上 emoji、顏文字，抽中會放在字卡前面或後面（各 50%）。表情包是圖片，一封信最多放設定的張數。</p>') + C('<h3>主動寫信</h3>' + N('lwrite', '主動寫信機率', '%') + N('lday', '每天最多寫信', '封') + N3('lwmin', '最短寫信時間') + N3('lwmax', '最長寫信時間') + IV('lwiv', 'lwmax') + '<p class="hint">在最短～最長時間內隨機選一個時間寫信；判定成功就等「判定成功後的間隔時間」（沒設定就是最長時間）結束，才開始下一輪；判定失敗則要等最長時間結束。</p>') + C('<h3>聯絡人信件回覆</h3>' + N('lreply', '回覆寫信機率', '%') + N3('lrmin', '最短回信時間') + N3('lrmax', '最長回信時間')) + '<p class="hint">信件在主頁的「信箱」查看。</p>';
    }
    if (id === 'imgc')
        return C('<div class="sr" style="align-items:center"><span>圖片自動壓縮</span><button class="sw ' + (S.set.imgc ? 'on' : '') + '" data-a="sw" data-i="imgc"></button></div><p class="hint" style="margin:8px 0 0">開啟後，之後上傳的圖片（背景、表情包）會用較小的尺寸與較低的畫質儲存，省空間。已經上傳的圖片，請到主頁「數據」使用「壓縮現有圖片」。</p>');
    if (id === 'lpset') {
        const D1 = (k, l) => { const t = Math.round(S.set[k] || 0); return `<div class="sr" style="align-items:center"><span>${l}</span><span><input type="number" inputmode="numeric" data-t3="${k}" data-p="m" value="${Math.floor(t / 60)}" style="width:54px;text-align:right;padding:6px 4px"> 分</span></div>`; };
        return C('<h3>學習進度</h3><div class="sr" style="align-items:center"><span>學習進度</span><button class="sw ' + (S.set.lpOn ? 'on' : '') + '" data-a="sw" data-i="lpOn" aria-label="學習進度"></button></div><p class="hint" style="margin:4px 0 10px">關閉後會停用整個學習進度功能，進度停在上一次、不再變化；主頁的學習進度入口仍可進入查看。關閉後再開啟，要等到下一個禮拜日才會開始。</p>' + M2('lpT1', '判定變化時間') + D1('lpT2', '第一次判定失敗後再次判定時間') + N('lpProb', '成功變化機率', '%') + '<p class="hint">每個禮拜日 0 點一過，先進行學習進度流程（每日留言會等學習進度整個流程結束後才開始），每經過設定的判定時間，就會依成功機率判定要不要開始變化學習進度條；判定失敗會再等第二次判定時間，第二次再失敗，這個禮拜的學習進度就不會變化。若禮拜日 0 點程式沒有開著，則在當天打開程式後才開始計算判定時間。</p>') + C('<h3>熟練度變化</h3>' + N('lpRmin', '每欄熟練度變化時間最短', '秒') + N('lpRmax', '每欄熟練度變化時間最長', '秒') + '<p class="hint">變化成功後，每一欄會從 -20%、-10%、+0%、+10%、+20% 五個結果中完全隨機選一個，增加或減少進度條。每一欄會在最短～最長時間之間隨機等待一段時間，才決定變化結果；一欄完成後才輪到下一欄。</p>');
    }
    if (id === 'inspset') {
        const EXB = (P, ti, hn) => C('<h3>' + ti + '</h3><div class="sr" style="align-items:center"><span>提取字卡功能開關</span><button class="sw ' + (S.set[P + 'On'] ? 'on' : '') + '" data-a="sw" data-i="' + P + 'On"></button></div><p class="hint" style="margin:0 0 8px">' + hn + '</p>' + N(P + 'Wmin', '提取判定最短等待時間', '秒') + N(P + 'Wmax', '提取判定最長等待時間', '秒') + N(P + 'Prob', '提取觸發機率', '%') + N(P + 'Delay', '判定成功後的提取延遲', '秒') + '<p class="hint" style="margin:-4px 0 8px">三種內容用權重抽取：數字越大，被選到的機率越大；數字相同，機率相同；權重 0 表示不會被選到。</p>' + N(P + 'Word', '單字權重', '') + '<p class="hint" style="margin:-4px 0 8px">具有獨立意義的完整詞語</p>' + N(P + 'Phrase', '連續詞組權重', '') + '<p class="hint" style="margin:-4px 0 8px">原始訊息中連續出現的詞語組合</p>' + N(P + 'Sent', '完整句子權重', '') + '<p class="hint" style="margin:-4px 0 8px">原始訊息中的完整句子</p>' + N(P + 'Save', '提取字卡發送後保存機率', '%'));
        return C('<h3>功能開關</h3><div class="sr" style="align-items:center"><span>靈感拾取功能</span><button class="sw ' + (S.set.inspOn ? 'on' : '') + '" data-a="sw" data-i="inspOn" aria-label="靈感拾取功能"></button></div><p class="hint" style="margin:4px 0 0">關閉時靈感拾取將無法使用</p>') + C('<h3>記憶字卡</h3><div class="sr" style="align-items:center"><span>記憶字卡功能開關</span><button class="sw ' + (S.set.memOn ? 'on' : '') + '" data-a="sw" data-i="memOn"></button></div>' + N3('memJmin', '每條回覆記憶判定最短時間') + N3('memJmax', '每條回覆記憶判定最長時間') + N('memProb', '每條使用者訊息記憶判定成功機率', '%') + N('memPmin', '判定成功後選取詞語最短時間', '秒') + N('memPmax', '判定成功後選取詞語最長時間', '秒') + N('memWord', '單字判定成功機率', '%') + '<p class="hint" style="margin:-4px 0 8px">具有獨立意義的完整詞語</p>' + N('memPhrase', '連續詞組判定成功機率', '%') + '<p class="hint" style="margin:-4px 0 8px">原始訊息中連續出現的詞語組合</p>' + N('memSent', '完整句子判定成功機率', '%') + '<p class="hint" style="margin:-4px 0 8px">原始訊息中的完整句子</p>') + EXB('ext', '被動回覆提取字卡', '聊天室被動回覆：你發送訊息後，聯絡人先判定是否已讀不回。已讀不回就不會觸發提取字卡，也不會回覆；沒有已讀不回，會先走完整個提取字卡流程（等待判定 → 觸發機率 → 提取延遲 → 發送提取字卡），流程結束後才開始回覆字卡。') + EXB('aext', '主動發送提取字卡', '聊天室主動發送（含點聯絡人頭像的拍一拍）：第一則字卡訊息實際發出後，才開始提取字卡流程。與被動回覆的設置各自獨立。');
    }
    if (id === 'insprule')
        return INSPRULE;
    if (id === 'dc')
        return '<div class="empty">聲明內容之後再加入。</div>';
    if (id === 'flow')
        return FLOWPAGE();
    if (id === 'rl')
        return '<input id="rq" placeholder="搜索本頁內容" autocomplete="off" value="' + esc(rQ) + '" style="margin-bottom:12px"><div id="rbody">' + rCard(rQ) + '</div>';
    if (id === 'bgtheme')
        return themeCard();
    if (id && id.startsWith('bg')) {
        const key = id.slice(2), bc = (S.bgColors && S.bgColors[key]) || '#f6f2ff', ttl = key === 'all' ? '統一更改' : (PN[key] || key) + '背景', CB = (c, t) => '<button type="button" class="clr-btn" data-a="pickc" data-i="' + t + '" style="background:' + c + '" aria-label="選擇顏色"></button>', ROW = (l, ctl) => '<div class="brow"><span>' + l + '</span><span class="bctl">' + ctl + '</span></div>';
        return C('<h3>' + ttl + '</h3>' + (key === 'all' ? ROW('字體', '<button class="btn" data-a="fontopen">' + esc((fontOf(S.font) || { name: '主題預設' + (curTheme() === 'glass' ? '（霞鶩文楷）' : '') }).name) + ' ›</button>') + ROW('字體、字體陰影自動跟隨背景', '<button type="button" class="sw ' + (autoInkOn() ? 'on' : '') + '" data-a="autoink" aria-label="自動跟隨背景"></button>') + ROW('字體顏色', CB(S.ink || themeInk(), 'tc') + '<button class="btn" data-a="tcx">還原</button>') + ROW('字體陰影顏色', CB(S.shadow || themeShadow(), 'sc') + '<button class="btn" data-a="scx">還原</button>') + ROW('外框顏色', CB(S.line || themeLine(), 'lc') + '<button class="btn" data-a="lcx">還原</button>') : '') + ROW('背景顏色', CB(bc, 'bgc:' + key) + '<button class="btn" data-a="bgcx" data-i="' + key + '">還原</button>') + ROW('背景圖片', '<button class="btn s" data-a="bgp" data-i="' + key + '">選擇照片</button><button class="btn" data-a="bgx" data-i="' + key + '">還原</button>') + '<p class="hint">選好顏色或照片並按下確認後，才會套用。</p>');
    }
    if (id === 'bk')
        return C('<p class="hint" style="margin:0 0 8px">備份：按「複製備份」把文字貼到備忘錄，或按「下載備份檔」存成檔案；圖片多時建議用檔案。</p><button class="btn s" data-a="copy" style="width:100%;margin-top:8px">複製備份</button><button class="btn" data-a="dl" style="width:100%;margin-top:8px">下載備份檔</button><p class="hint">還原：貼上先前的備份，會覆蓋目前資料。</p><textarea id="im" rows="4" placeholder="貼上備份內容…"></textarea><button class="btn d" data-a="imp" style="width:100%;margin-top:8px">匯入並覆蓋</button><button class="btn" data-a="fimp" style="width:100%;margin-top:8px">從檔案匯入</button>');
    if (id === 'rs')
        return C('<p class="hint" style="margin:0 0 8px">這會清除本機所有 Pearla 資料。</p><button class="btn d" data-a="reset" style="width:100%">重設全部資料</button>');
    return C(NOVA);
}
const vSet = () => (sPage || (cxQ = ''), sPage) ? sPg() : `<h1>設置</h1><input id="sq" placeholder="搜索設置項（如 背景 / 備份 / 機率）" value="${esc(sQ)}"><div class="stabs">${SETS.map((t, n) => `<button class="stab ${n === sTab ? 'on' : ''}" data-a="stab" data-i="${n}">${t[0]}</button>`).join('')}</div><div id="sl">${sList()}</div>`;
/* 字體、字體陰影自動跟隨背景：淺色背景→黑字＋白陰影；深色背景→白字＋深陰影（只套用在頁面內容區，不動浮窗）
   有手動指定字體顏色時不套用；只在黏土、霧海、月眠這幾個主題啟用。 */
const autoInkOn = () => S && S.set && S.set.autoInk !== 0;
const lumCache = {};
function colLum(c) { c = String(c || '').trim(); let m = c.match(/^#([0-9a-f]{3})$/i); if (m)
    c = '#' + m[1].split('').map(x => x + x).join(''); m = c.match(/^#([0-9a-f]{6})/i); if (!m)
    return null; const n = parseInt(m[1], 16), f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(n >> 16 & 255) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); }
function imgLum(u, cb) { const k = u.length + ':' + u.slice(-48); if (lumCache[k] != null) {
    cb(lumCache[k]);
    return;
} const im = new Image(); im.onload = () => { try {
    const c = document.createElement('canvas');
    c.width = c.height = 24;
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0, 24, 24);
    const d = x.getImageData(0, 0, 24, 24).data;
    let s = 0;
    const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
    for (let i = 0; i < d.length; i += 4)
        s += .2126 * f(d[i]) + .7152 * f(d[i + 1]) + .0722 * f(d[i + 2]);
    lumCache[k] = s / (d.length / 4);
    cb(lumCache[k]);
}
catch (e) { } }; im.src = u; }
function applyAutoInk() {
    const v = $('#v');
    if (!v)
        return;
    const clr = () => ['--ink', '--soft', '--tsh', '--card', '--bub'].forEach(k => v.style.removeProperty(k));
    if (!autoInkOn() || S.ink || !['lav', 'glass', 'moon'].includes(curTheme())) {
        clr();
        return;
    }
    const bi = safeImageUrl((S.bgs && S.bgs[tab]) || S.bgAll || ''), col = bgCol();
    if (!bi && !col) {
        clr();
        return;
    }
    const apply = l => {
        if (l == null) {
            clr();
            return;
        }
        const dark = l < .35;
        if (dark) {
            v.style.setProperty('--ink', '#ffffff');
            v.style.setProperty('--soft', '#ffffffb8');
            v.style.setProperty('--tsh', '#000000b3');
            if (curTheme() === 'lav') {
                v.style.setProperty('--card', '#2b2b33f2');
                v.style.setProperty('--bub', '#35353e');
            }
        }
        else {
            v.style.setProperty('--ink', '#26262b');
            v.style.setProperty('--soft', '#6d6d75');
            v.style.setProperty('--tsh', '#ffffffcc');
            v.style.removeProperty('--card');
            v.style.removeProperty('--bub');
        }
    };
    const t0 = tab;
    if (bi) {
        imgLum(bi, l => { if (tab === t0)
            apply(l); });
    }
    else
        apply(colLum(col));
}
/* 背景顏色：霧海主題下，預設的淡紫色視為「未設定」，讓海天背景顯示出來 */
function bgCol() { const c = (S.bgColors && ((S.bgColors[tab]) || S.bgColors.all)) || ''; return (isG() || curTheme() === 'lav') && c.toLowerCase() === '#f6f2ff' ? '' : c; }
function render() {
    if (window.__drag)
        return;
    if (tab === 'chat')
        S.un[S.cur] = 0;
    badge();
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    const v = $('#v');
    v.className = (tab === 'chat' || (tab === 'home' && grpRoom)) ? 'chat' : tab === 'cards' ? 'cards-view' : '';
    {
        const bi = safeImageUrl((S.bgs && S.bgs[tab]) || S.bgAll || ''), bg = bi ? 'url("' + bi + '")' : '';
        if (bi)
            document.documentElement.style.setProperty('--tbi', 'url("' + bi + '")');
        else
            document.documentElement.style.removeProperty('--tbi');
        v.style.backgroundImage = '';
        v.style.backgroundColor = (bi && tab !== 'cards') ? '' : bgCol();
        v.style.backgroundSize = '';
        const app = $('#app');
        /* 霧海預設背景：主頁左右滑動時，背景跟著同方向慢慢移動（有自訂背景圖或其他主題就不套用） */
        document.documentElement.classList.toggle('bgpar', !bi && isG() && !curDef().skin);
        app.style.backgroundImage = bg;
        app.style.backgroundColor = bgCol();
        app.style.backgroundSize = 'cover';
        app.style.backgroundPosition = 'center';
    }
    try {
        v.innerHTML = ({ home: vHome, contacts: vContacts, chat: vChat, cards: vCards, set: vSet })[tab]();
    }
    catch (err) {
        /* 畫面畫不出來時，把原因直接顯示出來（不要停在上一頁或一片空白） */
        v.innerHTML = '<div class="card" style="user-select:text;-webkit-user-select:text"><b>這個頁面載入失敗</b><p class="hint">資料沒有被刪除。請把這整段截圖回報。</p><pre style="white-space:pre-wrap;word-break:break-all;font-size:11px">' + esc(tab + '\n' + (err && err.name) + ': ' + (err && err.message) + '\n' + String((err && err.stack) || '').slice(0, 900)) + '</pre></div>';
        setTimeout(() => { throw err; }, 0); /* 讓「問題診斷」也記得到 */
    }
    const lb = $('#lockBtn');
    if (lb) {
        lb.classList.toggle('show', tab === 'set' && sTab === 0 && !!sPage);
        lb.classList.toggle('on', !!S.locked);
        lb.setAttribute('aria-label', S.locked ? '已鎖定設定' : '設定未鎖定');
        lb.title = S.locked ? '設定已鎖定' : '設定未鎖定';
    }
    ;
    lastRenderedTab = tab;
    {
        const dt = $('#dots');
        if (dt) {
            const sh = tab === 'home' && !!v.querySelector('.pager');
            dt.hidden = !sh;
            if (sh)
                dt.innerHTML = '<i class="on"></i><i></i><i></i>';
        }
    }
    syncApp();
    if (tab === 'home' && homeSnap) {
        const pg = v.querySelector('.pager');
        if (!pg)
            homeSnap.sub = 1;
        else if (homeSnap.sub) {
            const h = homeSnap;
            homeSnap = null;
            pg.style.scrollBehavior = 'auto';
            pg.scrollLeft = h.l;
            v.scrollTop = h.t;
            setTimeout(() => { pg.style.scrollBehavior = ''; }, 60);
        }
    }
    if (tab === 'chat')
        paint();
    if (tab === 'home' && grpRoom)
        paintG();
    if (tab === 'home' && dataOpen)
        dQuota();
}
