/* ── 視圖 ── */
/* ── 小廚房：固定冰箱、固定食譜、成品與食譜解鎖 ── */
const KITCHEN_INGREDIENTS = [
    ['egg', '雞蛋', '🥚'], ['toast', '吐司', '🍞'], ['rice', '白飯', '🍚'], ['noodles', '麵條', '🍜'], ['flour', '麵粉', '🌾'], ['milk', '牛奶', '🥛'],
    ['chicken', '雞肉', '🍗'], ['pork', '豬肉', '🥩'], ['beef', '牛肉', '🥩'], ['ham', '火腿', '🥓'], ['shrimp', '蝦仁', '🍤'], ['tofu', '豆腐', '◻️'],
    ['potato', '馬鈴薯', '🥔'], ['carrot', '紅蘿蔔', '🥕'], ['tomato', '番茄', '🍅'], ['cabbage', '高麗菜', '🥬'], ['mushroom', '香菇', '🍄'], ['corn', '玉米', '🌽'],
    ['cheese', '起司', '🧀'], ['broth', '高湯', '🥣'], ['fish', '魚片', '🐟'], ['salmon', '鮭魚', '🍣'], ['squid', '花枝', '🦑'], ['clam', '蛤蜊', '🦪'], ['oyster', '牡蠣', '🦪']
];
const KITCHEN_RECIPES = [
    { id: 'egg-fried', name: '煎蛋', ing: ['egg'] }, { id: 'egg-scramble', name: '炒蛋', ing: ['egg'] }, { id: 'egg-sunny', name: '荷包蛋', ing: ['egg'] }, { id: 'egg-boiled', name: '水煮蛋', ing: ['egg'] },
    { id: 'tomato-egg', name: '番茄炒蛋', ing: ['egg', 'tomato'] }, { id: 'egg-rice', name: '蛋炒飯', ing: ['egg', 'rice'] }, { id: 'egg-toast', name: '蛋吐司', ing: ['egg', 'toast'] },
    { id: 'potato-egg', name: '馬鈴薯蛋餅', ing: ['egg', 'potato'] }, { id: 'ham-cheese-omelet', name: '火腿起司蛋卷', ing: ['egg', 'ham', 'cheese'] },
    { id: 'tomato-tofu-egg', name: '番茄豆腐蛋湯', ing: ['egg', 'tomato', 'tofu'] }, { id: 'tomato-egg-noodle', name: '番茄蛋麵', ing: ['egg', 'tomato', 'noodles'] },
    { id: 'shrimp-egg-rice', name: '蝦仁蛋炒飯', ing: ['egg', 'shrimp', 'rice'] }, { id: 'chicken-carrot-rice', name: '雞肉紅蘿蔔飯', ing: ['rice', 'chicken', 'carrot'] },
    { id: 'pork-cabbage-rice', name: '高麗菜豬肉飯', ing: ['rice', 'pork', 'cabbage'] }, { id: 'tomato-beef-rice', name: '番茄牛肉飯', ing: ['rice', 'beef', 'tomato'] },
    { id: 'mushroom-tofu-rice', name: '香菇豆腐飯', ing: ['rice', 'tofu', 'mushroom'] }, { id: 'chicken-corn-congee', name: '雞肉玉米粥', ing: ['rice', 'chicken', 'corn', 'broth'] },
    { id: 'chicken-noodle-soup', name: '雞湯麵', ing: ['noodles', 'chicken', 'broth'] }, { id: 'beef-carrot-noodle', name: '紅蘿蔔牛肉湯麵', ing: ['noodles', 'beef', 'broth', 'carrot'] },
    { id: 'mushroom-tofu-noodle', name: '香菇豆腐湯麵', ing: ['noodles', 'tofu', 'mushroom', 'broth'] }, { id: 'chicken-veg-soup', name: '雞肉蔬菜湯', ing: ['potato', 'carrot', 'chicken', 'broth'] },
    { id: 'beef-stew', name: '牛肉燉菜', ing: ['potato', 'carrot', 'beef', 'broth'] }, { id: 'ham-cheese-potato', name: '火腿起司薯餅', ing: ['potato', 'ham', 'cheese'] },
    { id: 'mushroom-pork-cabbage', name: '香菇高麗菜炒豬肉', ing: ['cabbage', 'pork', 'mushroom'] }, { id: 'shrimp-tofu-soup', name: '蝦仁豆腐湯', ing: ['shrimp', 'tofu', 'broth'] },
    { id: 'chicken-mushroom-soup', name: '雞肉香菇湯', ing: ['chicken', 'carrot', 'mushroom', 'broth'] }, { id: 'creamy-chicken', name: '奶香雞肉濃湯', ing: ['chicken', 'potato', 'mushroom', 'milk', 'broth'] },
    { id: 'ham-cheese-toast', name: '火腿起司吐司', ing: ['toast', 'ham', 'cheese'] }, { id: 'ham-cheese-pancake', name: '火腿起司鹹煎餅', ing: ['flour', 'egg', 'milk', 'ham', 'cheese'] },
    { id: 'tomato-shrimp-egg', name: '番茄蝦仁炒蛋', ing: ['shrimp', 'tomato', 'egg'] }, { id: 'shrimp-noodle', name: '蝦仁湯麵', ing: ['shrimp', 'noodles', 'broth'] },
    { id: 'shrimp-veg-noodle', name: '蝦仁蔬菜炒麵', ing: ['shrimp', 'cabbage', 'carrot', 'noodles'] }, { id: 'shrimp-corn-tofu', name: '蝦仁玉米豆腐湯', ing: ['shrimp', 'corn', 'tofu', 'broth'] },
    { id: 'fish-egg-rice', name: '魚片蛋炒飯', ing: ['fish', 'rice', 'egg'] }, { id: 'tomato-fish-soup', name: '番茄魚湯', ing: ['fish', 'tomato', 'broth'] },
    { id: 'fish-veg-stew', name: '魚片蔬菜燉湯', ing: ['fish', 'potato', 'carrot', 'broth'] }, { id: 'salmon-egg-rice', name: '鮭魚蛋炒飯', ing: ['salmon', 'rice', 'egg'] },
    { id: 'creamy-salmon', name: '奶香鮭魚濃湯', ing: ['salmon', 'potato', 'milk', 'broth'] }, { id: 'salmon-toast', name: '鮭魚起司吐司', ing: ['salmon', 'toast', 'cheese'] },
    { id: 'squid-egg-rice', name: '花枝蛋炒飯', ing: ['squid', 'rice', 'egg'] }, { id: 'tomato-squid-noodle', name: '番茄花枝麵', ing: ['squid', 'tomato', 'noodles'] },
    { id: 'squid-cabbage', name: '花枝炒高麗菜', ing: ['squid', 'cabbage', 'carrot'] }, { id: 'clam-noodle', name: '蛤蜊湯麵', ing: ['clam', 'noodles', 'broth'] },
    { id: 'clam-tofu-soup', name: '蛤蜊香菇豆腐湯', ing: ['clam', 'tofu', 'mushroom', 'broth'] }, { id: 'clam-corn-soup', name: '奶香蛤蜊玉米湯', ing: ['clam', 'corn', 'milk', 'broth'] },
    { id: 'oyster-egg-rice', name: '牡蠣蛋炒飯', ing: ['oyster', 'rice', 'egg'] }, { id: 'oyster-tofu-soup', name: '牡蠣豆腐湯', ing: ['oyster', 'tofu', 'broth'] },
    { id: 'oyster-cabbage-noodle', name: '牡蠣高麗菜湯麵', ing: ['oyster', 'cabbage', 'noodles', 'broth'] }, { id: 'seafood-tofu-soup', name: '海鮮豆腐湯', ing: ['shrimp', 'fish', 'tofu', 'broth'] },
    { id: 'corn-cheese-egg', name: '玉米起司蛋', ing: ['egg', 'corn', 'cheese'] }, { id: 'ham-cheese-rice', name: '火腿起司蛋炒飯', ing: ['egg', 'rice', 'ham', 'cheese'] },
    { id: 'ham-cheese-egg-toast', name: '火腿起司蛋吐司', ing: ['egg', 'toast', 'ham', 'cheese'] }, { id: 'creamy-ham-noodle', name: '奶香火腿起司麵', ing: ['noodles', 'ham', 'cheese', 'milk'] },
    { id: 'tomato-tofu-egg-soup', name: '番茄豆腐蛋湯', ing: ['egg', 'tomato', 'tofu', 'broth'] }, { id: 'chicken-corn-potato', name: '雞肉玉米馬鈴薯湯', ing: ['chicken', 'potato', 'corn', 'broth'] },
    { id: 'tomato-beef-stew', name: '番茄牛肉燉菜', ing: ['beef', 'carrot', 'tomato', 'broth'] }, { id: 'tomato-beef-noodle', name: '番茄牛肉湯麵', ing: ['beef', 'noodles', 'tomato', 'broth'] },
    { id: 'mushroom-pork-rice', name: '香菇豬肉飯', ing: ['pork', 'rice', 'mushroom', 'carrot'] }, { id: 'pork-veg-soup', name: '豬肉蔬菜燉湯', ing: ['pork', 'potato', 'carrot', 'broth'] },
    { id: 'tomato-mushroom-tofu', name: '番茄香菇豆腐湯', ing: ['tofu', 'tomato', 'mushroom', 'broth'] }, { id: 'cabbage-tofu-soup', name: '高麗菜豆腐湯', ing: ['cabbage', 'tofu', 'carrot', 'broth'] }
];
const KITCHEN_TASTES = [
    { text: '吃不壞肚子就好…', rating: '一言難盡' },
    { text: '看起來亂七八糟的但味道還行吧', rating: '普通' },
    { text: '嗯 普通的樣子 普通的口味', rating: '還行' },
    { text: '味道還可以嘛', rating: '不錯' },
    { text: '人間美味！', rating: '好吃' },
    { text: '好吃到想當場起立致敬', rating: '極為好吃' }
];
const KITCHEN_FAILURES = ['但垃圾桶覺得美味', '趕快銷毀證據'];
let kitchenOpen = false, kitchenSelected = [], kitchenTab = 'kitchen';
const kitchenKey = ids => ids.slice().sort().join('|');
const kitchenIngredientName = id => (KITCHEN_INGREDIENTS.find(x => x[0] === id) || [id, id])[1];
const kitchenSuccessRate = n => Math.min(90, 35 + Math.max(0, +n || 0) * 1.4);
function kitchenTaste(n) { const t = Math.min(1, Math.max(0, +n || 0) / 40), start = [28, 29, 23, 12, 7, 1], end = [17, 17, 18, 16, 17, 15], w = start.map((x, i) => x + (end[i] - x) * t); let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) {
    r -= w[i];
    if (r < 0)
        return KITCHEN_TASTES[i];
} return KITCHEN_TASTES[0]; }
function vKitchen() {
    const k = S.kitchen, selected = new Set(kitchenSelected), success = Math.round(kitchenSuccessRate(k.attempts));
    const products = k.products || [], unlocked = KITCHEN_RECIPES.filter(r => k.unlocked.includes(r.id));
    const tabs = '<div class="stabs kitchen-tabs">' + [['kitchen', '廚房'], ['products', '完成品'], ['recipes', '食譜本']].map(([id, label]) => '<button class="stab ' + (kitchenTab === id ? 'on' : '') + '" type="button" data-a="ktab" data-i="' + id + '">' + label + '</button>').join('') + '</div>';
    let body = '';
    if (kitchenTab === 'kitchen') {
        body = `<div class="kitchen-card kitchen-intro"><div class="kitchen-emoji">🍳</div><div><b>料理熟練度</b><div class="kitchen-stat">累計製作 ${k.attempts} 次 · 目前成功率約 ${success}%</div><small>食材不限量；同種食材放幾份都算一種。每次最多選 5 種不同食材。</small></div></div>
      <div class="kitchen-card kitchen-selected"><div class="kitchen-section-title"><b>料理區</b><small>${selected.size}/5 種已選</small></div><div>${selected.size ? [...selected].map(id => `<span class="kitchen-chip">${KITCHEN_INGREDIENTS.find(x => x[0] === id)?.[2] || ''} ${kitchenIngredientName(id)}</span>`).join('') : '<small>還沒有放入食材</small>'}</div></div>
      <div class="kitchen-actions kitchen-actions-fixed"><button type="button" class="btn" data-a="kclear"${selected.size ? '' : ' disabled'}>清空</button><button type="button" class="btn s" data-a="kcook"${selected.size ? '' : ' disabled'}>開始製作</button></div>
      <section class="kitchen-card"><div class="kitchen-section-title"><b>冰箱</b><small>點選食材放入料理區</small></div><p class="kitchen-hint">食材不會消耗；向下滑動查看清單。</p><div class="kitchen-ingredients">${KITCHEN_INGREDIENTS.map(([id, name, emoji]) => `<button type="button" class="kitchen-ingredient${selected.has(id) ? ' on' : ''}" data-a="kpick" data-i="${id}" aria-pressed="${selected.has(id)}"><span>${emoji}</span><b>${name}</b>${selected.has(id) ? '<i>已放入</i>' : ''}</button>`).join('')}</div></section>`;
    }
    else if (kitchenTab === 'products') {
        body = `<section class="kitchen-card"><div class="kitchen-section-title"><b>完成品</b><small>${products.length} 份</small></div>${products.length ? products.map(p => `<div class="kitchen-product"><div class="kitchen-food-icon">${p.name === '未知食物' ? '❔' : '🍽️'}</div><div class="kitchen-food-copy"><b>${esc(p.name)}</b><small>口味：${esc(p.rating || '普通')}${p.ingredients && p.ingredients.length ? ' · ' + esc(p.ingredients.join('、')) : ''}</small></div><button type="button" class="btn stray-btn" data-a="kstray" data-i="${esc(p.id)}" title="餵給小流浪並移除此成品">餵給小流浪</button></div>`).join('') : '<div class="empty kitchen-empty">還沒有做好的食物。<br>成功製作的料理會放在這裡。</div>'}</section>`;
    }
    else {
        body = `<section class="kitchen-card"><div class="kitchen-section-title"><b>食譜本</b><small>已解鎖 ${unlocked.length} 道</small></div>${unlocked.length ? '<div class="kitchen-recipes">' + unlocked.map(r => `<div class="kitchen-recipe"><b>${esc(r.name)}</b><small>${r.ing.map(kitchenIngredientName).join('＋')}</small></div>`).join('') + '</div>' : '<div class="empty kitchen-empty">目前還沒有解鎖的食譜。<br>成功做出料理後，才能查看它的食譜。</div>'}</section>`;
    }
    return `<div class="kitchen-page"><div class="kitchen-head"><button class="ib" type="button" data-a="kback" aria-label="返回">‹</button><div><h1>小廚房</h1></div></div>${tabs}${body}</div>`;
}
function kitchenPopup(success, taste) {
    if (success)
        sheet('', `<div class="kitchen-result"><b>✨製作成功✨</b><div>${esc(taste.text)}</div><small>點擊外側即可關閉</small></div>`, 1);
    else
        sheet('', `<div class="kitchen-result failed"><b>製作失敗……</b><div>${esc(KITCHEN_FAILURES[ri(KITCHEN_FAILURES.length)])}</div><small>點擊外側即可關閉</small></div>`, 1);
}
function cookKitchen() {
    const ids = [...new Set(kitchenSelected)];
    if (!ids.length) {
        toast('先從冰箱選幾樣食材');
        return;
    }
    if (ids.length > 5) {
        toast('一次最多放 5 種不同食材');
        return;
    }
    const k = S.kitchen, n = Math.max(0, +k.attempts || 0), chance = kitchenSuccessRate(n), success = rnd() * 100 < chance;
    k.attempts = n + 1;
    kitchenSelected = [];
    if (!success) {
        save();
        render();
        kitchenPopup(false);
        return;
    }
    const key = kitchenKey(ids), matches = KITCHEN_RECIPES.filter(r => kitchenKey(r.ing) === key), recipe = matches.length ? matches[ri(matches.length)] : null, taste = kitchenTaste(n);
    const product = { id: uid(), name: recipe ? recipe.name : '未知食物', rating: taste.rating, taste: taste.text, ingredients: ids.map(kitchenIngredientName), recipeId: recipe ? recipe.id : null, createdAt: Date.now() };
    k.products = k.products || [];
    k.products.unshift(product);
    if (recipe && !k.unlocked.includes(recipe.id))
        k.unlocked.push(recipe.id);
    save();
    render();
    kitchenPopup(true, taste);
}
function feedSheet() {
    const products = (S.kitchen && S.kitchen.products) || [];
    const body = products.length ? products.map(p => `<button type="button" class="pop-row kitchen-feed-row" data-a="feedselect" data-i="${esc(p.id)}"><span style="display:inline-flex;align-items:center;gap:6px"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v6a2 2 0 0 0 4 0V3M9 3v18"/><path d="M17 21V3c-2.2 1.2-3.5 3.8-3.5 7 0 1.6.9 2.5 3.5 2.5"/></svg>${esc(p.name)}</span><small>${esc(p.rating || '普通')}</small></button>`).join('') : '<div class="empty">目前沒有完成品可以餵食。<br>去小廚房做一道料理吧。</div><button type="button" class="btn s kitchen-go" data-a="kitchenFromChat">前往小廚房</button>';
    chatSheet('<div class="chat-pop-cats"><button class="on" type="button">餵給 ' + esc(cur().name) + '</button></div>' + body);
}
function feedKitchenFood(id) {
    const k = S.kitchen, p = (k.products || []).find(x => x.id === id);
    if (!p) {
        toast('這份食物已經不在完成品清單');
        feedSheet();
        return;
    }
    const text = '🍽️ 給你做了「' + p.name + '」｜口味：' + (p.rating || '普通');
    k.products = k.products.filter(x => x.id !== id);
    myMsg({ id: uid(), f: 'me', x: text, t: Date.now(), food: { id: p.id, name: p.name, rating: p.rating || '普通' } });
    schedule(S.cur, text);
    save();
    closeSheet();
    paint();
}
/* 主頁上的小區塊（紅點、備忘錄）讀到壞資料時，只讓那一塊空著，不讓整個主頁消失 */
const homePart = f => { try {
    return f();
}
catch (err) {
    setTimeout(() => { throw err; }, 0);
    return '';
} };
const vHome = () => {
    if (window.PF && PF.open)
        return PF.view();
    if (window.AN && AN.open)
        return AN.view();
    if (window.DD && DD.open)
        return DD.view();
    if (window.LP && LP.open)
        return LP.view();
    if (kitchenOpen)
        return vKitchen();
    if (calOpen)
        return vCal();
    if (inspOpen)
        return vInspHome();
    if (dataOpen)
        return vData();
    if (grpRoom)
        return vGrpRoom();
    if (grpOpen)
        return vGrpList();
    if (momOpen)
        return vMom();
    if (pomoOpen)
        return vPomo();
    if (perOpen)
        return vPer();
    if (abOpen)
        return vAb();
    if (mhOpen)
        return vMh();
    if (mailOpen)
        return vMail();
    if (recOpen)
        return vRec();
    const c = cur();
    return `<div class="home-top"><div class="brand">✦ PEARLA ✦</div><button type="button" class="dm-toggle mute-toggle" data-a="mute" aria-pressed="${isMuted()}" aria-label="${isMuted() ? '打開所有聲音' : '關閉所有聲音'}">${isMuted() ? DM_ICON.mute : DM_ICON.sound}</button><button type="button" class="dm-toggle" data-a="dark" aria-pressed="${isDark()}" aria-label="${isDark() ? '關閉深色模式' : '開啟深色模式'}">${isDark() ? DM_ICON.moon : DM_ICON.sun}</button>
<div class="card couple"><div class="p">${avh(c, 'big')}<span class="en" contenteditable="true" spellcheck="false" data-n="c">${esc(c.name)}</span></div><span class="couple-heart" style="color:var(--pk)"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12 20.6C5.5 16.6 2.2 13.2 2.2 9.3 2.2 6.6 4.2 4.6 6.7 4.6c1.9 0 3.5 1 5.3 3 1.8-2 3.4-3 5.3-3 2.5 0 4.5 2 4.5 4.700 0 3.900-3.300 7.300-9.800 11.300Z"/></svg></span><div class="p">${avh({ av: S.meAv, name: S.me }, 'big')}<span class="en" contenteditable="true" spellcheck="false" data-n="m">${esc(S.me)}</span></div></div></div><div class="pager"><section class="pgp">

<div class="dm-row"><button class="daily-message-trigger" type="button" aria-label="每日留言" onclick="openDaily();return false">${isG() && (!curDef().img || curDef().cssCal) ? GDM() : `<img class="daily-message-label" src="${AS('daily')}" alt="每日留言">`}</button><button class="tile" data-a="mail">${homePart(mailBadge)}<img class="ti" src="${AS('mailbox')}" alt="信箱">${GI("信箱")}<span class="tile-label">信箱</span></button><button class="tile" data-a="pf"><img class="ti" src="${AS('files')}" alt="檔案">${GI("檔案")}<span class="tile-label">檔案</span></button></div>
<div class="grid"><button class="tile" data-a="insphome"><img class="ti" src="${AS('inspiration')}" alt="靈感拾取">${GI("靈感拾取")}<span class="tile-label">靈感拾取</span></button><button class="tile" data-a="grp">${homePart(grpBadge)}<img class="ti" src="${AS('group-chat')}" alt="群聊">${GI("群聊")}<span class="tile-label">群聊</span></button><button class="tile" data-a="mom">${homePart(momBadge)}<img class="ti" src="${AS('friends')}" alt="朋友圈">${GI("朋友圈")}<span class="tile-label">朋友圈</span></button><button class="tile" data-a="rec"><img class="ti" src="${AS('records')}" alt="紀錄">${GI("紀錄")}<span class="tile-label">紀錄</span></button></div>
<button class="memo-card" type="button" data-a="memo" aria-label="備忘錄"><img src="${AS('memo-card')}" alt="備忘錄">${homePart(() => GM("memo"))}<div class="memo-txt">${homePart(memoSlots)}</div></button>
</section><section class="pgp"><div class="grid"><button class="tile" data-a="an"><img class="ti" src="${AS('anniversary')}" alt="紀念日">${GI("紀念日")}<span class="tile-label">紀念日</span></button><button class="tile" data-a="lp"><img class="ti" src="${AS('study-progress')}" alt="學習進度">${GI("學習進度")}<span class="tile-label">學習進度</span></button><button class="tile" data-a="data"><img class="ti" src="${AS('data')}" alt="數據">${GI("數據")}<span class="tile-label">數據</span></button><button class="tile" data-a="pomo"><img class="ti" src="${AS('tomato-timer')}" alt="番茄鐘">${GI("番茄鐘")}<span class="tile-label">番茄鐘</span></button><button class="tile" data-a="mh"><img class="ti" src="${AS('plum-divination')}" alt="梅花易數">${GI("梅花易數")}<span class="tile-label">梅花易數</span></button><button class="tile" data-a="ab"><img class="ti" src="${AS('answer-book')}" alt="答案之書">${GI("答案之書")}<span class="tile-label">答案之書</span></button><button class="tile" data-a="kitchen"><img class="ti" src="${AS('kitchen')}" alt="小廚房">${GI("小廚房")}<span class="tile-label">小廚房</span></button><button class="tile" data-a="dd"><img class="ti" src="${AS('doodle')}" alt="塗鴉">${GI("塗鴉")}<span class="tile-label">塗鴉</span></button><button class="tile" data-a="soon"><img class="ti" src="${AS('tracking')}" alt="尋蹤">${GI("尋蹤")}<span class="tile-label">尋蹤</span></button><button class="tile" data-a="soon"><img class="ti" src="${AS('mall')}" alt="商城">${GI("商城")}<span class="tile-label">商城</span></button><button class="tile art" data-a="per"><img src="${AS('period')}" alt="經期">${GM("per")}<div class="per-txt">${homePart(perCardTxt)}</div></button><button class="tile" data-a="soon"><img class="ti" src="${AS('gift-cabinet')}" alt="禮物櫃">${GI("禮物櫃")}<span class="tile-label">禮物櫃</span></button></div> </section><section class="pgp"><button class="cal-big" type="button" data-a="calopen" aria-label="日曆">${isG() && (!curDef().img || curDef().cssCal) ? GCAL() : CALIMG()}</button></section></div>`;
};
const CI_DND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5"/><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="m2 2 20 20"/></svg>', CI_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2"/><path d="M5.8 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/></svg>';
const vContacts = () => `<h1>聯絡人</h1>` + S.contacts.map(c => { const W = 124; return `<div class="big-swipe con-wrap" style="--w:${W}px" data-w="${W}" data-c="${c.id}"><div class="row big-row ${c.id === S.cur ? 'on' : ''}${c.dnd ? ' dnd' : ''}" data-c="${c.id}"><button class="cstar${c.star ? ' on' : ''}" data-a="cstar" data-i="${c.id}" aria-label="標記為重要聯絡人">${c.star ? '★' : '☆'}</button>${c.id !== S.cur && S.un[c.id] ? `<b class="cb">${S.un[c.id]}</b>` : ''}${avh(c, '')}<div class="grow"><span class="nm" data-a="ren" data-n="r" contenteditable="true" spellcheck="false">${esc(c.name)}</span><small>${ms(c.id).length} 則訊息${c.id === S.cur ? ' · 目前聯絡人' : ''}</small></div>${c.dnd ? `<span class="con-dnd" aria-label="免打擾中" title="免打擾中">${CI_DND}</span>` : ''}<button class="ib mv" data-a="mv" aria-label="長按 0.5 秒後上下拖曳排序">⇅</button><button class="ib cinfo" data-a="cinfo" data-i="${c.id}" aria-label="聯絡人資料">${CI_INFO}</button></div><div class="big-acts"><button class="big-act off" data-a="cdnd" data-i="${c.id}">${c.dnd ? '取消免打擾' : '免打擾'}</button><button class="big-act del" data-a="del" data-i="${c.id}">刪除</button></div></div>`; }).join('') + (`<button class="btn s" style="width:100%" data-a="addc">＋ 新增聯絡人</button>`) + `<p class="hint">點卡片切換目前聯絡人，點名稱可改名；向左滑可設定免打擾或刪除；各聯絡人的資料與聊天紀錄互相獨立。</p>`;
/* 聊天室搜尋：浮窗在搜尋鍵下方，內容會一直保留，離開聊天室才重置 */
let chS = { open: 0, d: '', k: '' }, pokeArm = 0, chImgs = [], chImgsCid = null;
const CH_SEND = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 20 4l-4 16-4.5-6.5z"/><path d="m11.5 13.5 4.5-5.5"/></svg>', CH_IMG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4.5 18 5-5 3.5 3.5 2.5-2.5 4 4"/></svg>';
function chPvHtml() { if (chImgsCid !== S.cur) {
    chImgs = [];
    chImgsCid = S.cur;
} return chImgs.map((u, n) => '<div class="cpv-i"><img src="' + imgSrc(u) + '" alt=""><b data-a="chpicx" data-i="' + n + '" aria-label="移除">×</b></div>').join(''); }
function chPvRefresh() { const e = $('#cpv'); if (e)
    e.innerHTML = chPvHtml(); }
/* 搜尋結果：chS.r＝符合的訊息 id（由舊到新），chS.n＝目前看的第幾個（預設最後一個＝最近的） */
const chsNavInner = () => { const r = chS.r; if (!r || !r.length)
    return ''; const n = Math.min(Math.max(chS.n == null ? r.length - 1 : chS.n, 0), r.length - 1); return '<button class="btn" data-a="sprev"' + (n <= 0 ? ' disabled' : '') + '>↑ 上一個</button><span class="chs-cnt">第 ' + (n + 1) + ' / ' + r.length + ' 則</span><button class="btn" data-a="snext"' + (n >= r.length - 1 ? ' disabled' : '') + '>下一個 ↓</button>'; };
function chsNavRefresh() { const e = $('#chsn'); if (e)
    e.innerHTML = chsNavInner(); }
const chSrchHtml = () => chS.open ? '<div class="chs-pop"><div class="chs-date' + (chS.d ? '' : ' empty') + '"><span class="chs-datehint">選擇日期（可留空）</span><input type="date" id="sd" value="' + esc(chS.d) + '" aria-label="日期"></div><input id="sk" placeholder="關鍵字（可留空）" value="' + esc(chS.k) + '"><div class="chs-b"><button class="btn s" data-a="sgo">搜尋</button><button class="btn" data-a="srch">收起</button></div><div class="chs-nav" id="chsn">' + chsNavInner() + '</div><p class="hint">先顯示最近的一則；有多筆時，用「上一個」往更早看、「下一個」往較新看。</p></div>' : '';
document.addEventListener('input', e => { const t = e.target; if (t.id === 'sd') {
    chS.d = t.value;
    if (t.parentNode)
        t.parentNode.classList.toggle('empty', !t.value);
    chS.r = null;
    chsNavRefresh();
}
else if (t.id === 'sk') {
    chS.k = t.value;
    chS.r = null;
    chsNavRefresh();
} });
document.addEventListener('change', e => { const t = e.target; if (t.id === 'sd') {
    chS.d = t.value;
    if (t.parentNode)
        t.parentNode.classList.toggle('empty', !t.value);
    chS.r = null;
    chsNavRefresh();
} });
const vChat = () => { const c = cur(); if (lastRenderedTab !== 'chat')
    chWin = { cid: null, n: CH_WIN }; if (xp && (xp.cid !== S.cur || lastRenderedTab !== 'chat'))
    xp = null; const xm = !!xp, hd = () => `<div class="chh"><b class="av ${c.av ? 'ph' : 'pl'}" data-a="avcard" data-i="${c.id}" ${c.av ? `style="background-image:${imgCss(c.av)}"` : ''}>${c.av ? '' : '+'}</b><div class="grow"><b style="font-weight:500">${esc(c.name)}</b><small class="chat-status">${esc(c.status || '尚未抽取狀態')}</small></div><button class="ib${chS.open ? ' rec-on' : ''}" data-a="srch" aria-label="搜尋聊天記錄"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg></button><button class="ib${recMode ? ' rec-on' : ''}" data-a="vrec" aria-label="錄音"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></button><button class="ib" data-a="pokebtn" aria-label="連點兩次讓對方發訊息"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-6.5L8 20.5v-3H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"/><path d="M8.5 11h7"/></svg></button>${chSrchHtml()}</div>`, fm = () => `<form id="f"><button type="button" class="ib" data-a="more">⋯</button><button type="button" class="ib" data-a="emo"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="9.5" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="9.5" r="1" fill="currentColor" stroke="none"/><path d="M8 14.5c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4"/></svg></button>${recMode ? recBox() : '<input id="in" placeholder="說點什麼…" autocomplete="off">'}<button type="button" class="ib" data-a="chpic" aria-label="傳送圖片">${CH_IMG}</button><button class="ib send-ib" aria-label="送出">${CH_SEND}</button></form>`; return `<div class="ch${xm ? ' xmode' : ''}">${xm ? xHead() : hd()}<div class="clw"><div id="cl" class="cl"></div><button id="tobot" class="tobot" type="button" data-a="tobot" aria-label="回到最新消息"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg></button></div><div id="qtb" class="qtb"></div><div id="cpv" class="cpv">${chPvHtml()}</div>${xm ? xBar() : fm()}</div>`; };
const tqOn = v => !!v && (v === 1 || v > Date.now());
const isTyping = cid => !!((S.rounds[cid] && S.rounds[cid].ph === 2) || pokeBusy[cid] || tqOn(typingQ[cid]));
const isRd = m => m.f === 'me' ? (m.rt != null ? m.rt <= Date.now() : Date.now() - m.t > 5000) : (m.f === 'ta' && !!m.rd);
const rdHtml = m => isRd(m) ? '<span class="rdt">已讀</span>' : '';
const dtKey = t => { const d = new Date(t); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
const dtLabel = t => { const d = new Date(t), md = (d.getMonth() + 1) + '/' + d.getDate(); return d.getFullYear() === new Date().getFullYear() ? md : d.getFullYear() + '/' + md; };
const dtHtml = (p, m) => (m.t && (!p || !p.t || dtKey(p.t) !== dtKey(m.t))) ? '<div class="sys dt">' + dtLabel(m.t) + '</div>' : '';
/* 聊天室只畫最近的訊息：預設 80 則，往上滑到頂或按「載入更早的訊息」每次多 80 則。匯出選取模式、跳到舊訊息時會自動展開 */
const CH_WIN = 80;
let chWin = { cid: null, n: CH_WIN }, chAnc = null, chMoreAt = 0;
const chTotal = () => { const a = ms(S.cur); return S.hideNote ? a.filter(m => !(m.f === 'sys' && (m.go || m.lp))).length : a.length; };
function chMore() {
    const l = $('#cl');
    if (!l || chWin.cid !== S.cur || chWin.n >= chTotal())
        return;
    chWin.n += CH_WIN;
    chAnc = { h: l.scrollHeight, t: l.scrollTop };
    paint();
}
/* 把某則訊息顯示出來（例如點引用跳回很久以前的訊息）；回傳是否有重畫 */
function chReveal(id) {
    const a = ms(S.cur), vis = S.hideNote ? a.filter(m => !(m.f === 'sys' && (m.go || m.lp))) : a, i = vis.findIndex(m => m.id === id);
    if (i < 0 || $('#m-' + id))
        return false;
    jump = id;
    paint();
    return true;
}
function paint() {
    const l = $('#cl');
    if (!l)
        return;
    qtBar();
    const xm = xOn();
    let keep = null;
    if (xm) {
        keep = xp.st != null ? xp.st : l.scrollTop;
        xp.st = null;
        l._stick = false;
    }
    else if (xKeep != null) {
        keep = xKeep;
        xKeep = null;
    }
    const c = cur(), a = ms(S.cur), vis = S.hideNote ? a.filter(m => !(m.f === 'sys' && (m.go || m.lp))) : a;
    if (tab === 'chat' && !document.hidden) {
        let ch = 0;
        a.forEach(m => { if (m.f === 'ta' && !m.rd) {
            m.rd = 1;
            ch = 1;
        } });
        if (ch)
            save();
    }
    if (chWin.cid !== S.cur)
        chWin = { cid: S.cur, n: CH_WIN };
    let from = xm ? 0 : Math.max(0, vis.length - chWin.n);
    if (jump) {
        const ji = vis.findIndex(m => m.id === jump);
        if (ji >= 0 && ji < from) {
            chWin.n = vis.length - ji + 20;
            from = Math.max(0, vis.length - chWin.n);
        }
    }
    const moreHtml = from > 0 ? '<div class="sys chmore" data-a="chmore" role="button">↑ 載入更早的訊息（還有 ' + from + ' 則）</div>' : '';
    l.innerHTML = vis.length ? moreHtml + vis.map((m, mi) => mi < from ? '' : dtHtml(vis[mi - 1], m) + (m.f === 'sys' ? (xm ? (m.pat ? `<div class="xrow${xCls(m.id)}" id="m-${m.id}" data-xid="${m.id}">${xCirc(m.id)}<div class="sys pat">${esc(m.x)}</div></div>` : `<div class="sys${m.go ? ' go' : ''} xdim" id="m-${m.id}">${esc(m.x)}</div>`) : `<div class="sys${m.pat ? ' pat' : ''}${m.go ? ' go' : ''}${m.sn ? ' seen' : ''}" id="m-${m.id}"${m.go ? ` data-a="gonotice" data-i="${m.go}" role="button"` : ''}>${esc(m.x)}</div>`) : `<div class="m ${m.f}${m.id === jump ? ' hl' : ''}${xm ? xCls(m.id) : ''}" id="m-${m.id}"${xm ? ` data-xid="${m.id}"` : ''}>${xm ? xCirc(m.id) : ''}${m.f === 'me' ? avh({ id: 'me', av: S.meAv, name: S.me }, 'msgav') : avh(c, 'msgav').replace('class="av', 'data-a="avcard" data-i="' + c.id + '" class="av')}<div class="b${m.img ? ' media-b' : ''}${m.pic ? ' pic' : ''}${m.audio ? ' vm-b' : ''}${m.qa ? ' qa-b' : ''}">${m.qa ? qaBox(m, c) : qtHtml(m) + (m.img ? '<img src="' + imgSrc(m.img) + '">' : '') + (m.audio ? vmHtml(m) : '') + esc(m.x)}${(m.star || (m.tags && m.tags.length)) ? '<div class="msg-tags">' + (m.star ? '<span class="mk" style="--mark:' + esc(S.set.starColor || S.ink || '#5f5b8d') + '">' + MK[S.set.mk || 'star'] + '</span>' : '') + (m.tags || []).map(t => `<span class="tg">${esc(t)}</span>`).join('') + '</div>' : ''}</div><div class="mt">${m.qa ? '' : `<button class="${m.fav ? 'f' : ''}" data-a="fv" data-i="${m.id}">${m.fav ? '★' : '☆'}</button>`}<div class="mtl">${m.qa ? (m.qa.done ? '<span class="rdt">已回答</span>' : '') : rdHtml(m)}<span class="mtt">${tm(m.t)}</span></div></div></div>`)).join('') : '<div class="empty">還沒有訊息。<br>說點什麼，對方會依字卡隨機回覆。</div>';
    if (isTyping(S.cur))
        l.insertAdjacentHTML('beforeend', '<div class="sys typing" id="typing"><span>' + esc(c.name) + '正在輸入</span><span class="td">⋯</span></div>');
    else if (isExtracting(S.cur))
        l.insertAdjacentHTML('beforeend', '<div class="sys typing" id="typing"><span>' + esc(c.name) + '正在提取字卡</span><span class="td">⋯</span></div>');
    if (chAnc) {
        keep = l.scrollHeight - chAnc.h + chAnc.t;
        chAnc = null;
    }
    const j = jump && $('#m-' + jump);
    if (j) {
        j.scrollIntoView({ block: 'start' });
        jump = null;
    }
    else if (keep != null) {
        l.scrollTop = keep;
        requestAnimationFrame(() => { l.scrollTop = keep; });
        setTimeout(() => { if ($('#cl') === l && (xOn() || !xp))
            l.scrollTop = keep; }, 120);
    }
    else {
        const bot = () => { l.scrollTop = l.scrollHeight; };
        bot();
        requestAnimationFrame(bot);
        l._stick = true;
        [120, 400, 900].forEach(d => setTimeout(() => { if (tab === 'chat' && $('#cl') === l && !jump && l._stick !== false)
            bot(); }, d));
        l.querySelectorAll('img').forEach(im => { if (!im.complete)
            im.addEventListener('load', bot, { once: true }); });
    }
}
const cats = () => kind === 'other' ? ['mood', 'heart', 'intent'].map(k => S.cats.find(c => kc(c) === k)).filter(Boolean) : S.cats.filter(c => c.sc === scope && kc(c) === kind && (scope !== 'e' || c.own === S.cur)).filter(c => kind !== 'card' || !bigOpen || bigOf(c) === bigOpen).sort((a, b) => (b.un || 0) - (a.un || 0));
/* 常用大分類：只用在「常用」分頁；小分類就是原本的字卡分類（c.big 指向大分類） */
const bigsAll = () => (S.bigs = Array.isArray(S.bigs) ? S.bigs : []);
const bigList = () => { const l = bigsAll().filter(b => b.sc === scope && (scope !== 'e' || b.own === S.cur)); return l.filter(b => !b.un).concat(l.filter(b => b.un)); };
const bigName = b => b.un ? '未分類' : ((b.name || '').trim() || '無分類名');
const bigOf = c => { const l = bigList(), u = l.find(b => b.un); return c.big && l.some(b => b.id === c.big) ? c.big : (u && u.id); };
function ensureBigUn() { if (!bigList().some(b => b.un)) {
    bigsAll().push({ id: uid(), sc: scope, own: scope === 'e' ? S.cur : undefined, name: '未分類', un: 1 });
    save();
} }
let bigDelAll = true;
function bigDelSheet(id) { const b = bigsAll().find(x => x.id === id); if (!b)
    return; sheet('刪除大分類', '<p style="margin:0 0 12px;line-height:1.7">刪除「' + esc(bigName(b)) + '」</p><div class="big-delrow"><span>此大分類內所有小分類、字卡一同刪除</span><button class="sw ' + (bigDelAll ? 'on' : '') + '" data-a="bigdsw" data-i="' + id + '" role="switch" aria-label="一同刪除"></button></div><p class="hint" style="margin:8px 0 12px">' + (bigDelAll ? '小分類與字卡都會被刪除，無法復原。' : '關閉：小分類與字卡將保留並移至未分類。') + '</p><div class="confirm-btns"><button class="btn" data-a="close">取消</button><button class="btn d" data-a="bigdelok" data-i="' + id + '">刪除</button></div>', 1); }
function bigBatch(text) {
    const own = scope === 'e' ? S.cur : undefined, smalls = () => S.cats.filter(c => c.sc === scope && kc(c) === 'card' && (scope !== 'e' || c.own === S.cur)), unBig = () => { ensureBigUn(); return bigList().find(b => b.un); };
    const mkSmall = (name, big) => { const g = { id: uid(), sc: scope, kind: 'card', name, on: 1, as: [], own }; if (big && !big.un)
        g.big = big.id; S.cats.push(g); return g; };
    const getBig = name => { if (!name || name === '未分類')
        return unBig(); let b = bigList().find(x => !x.un && bigName(x) === name); if (!b) {
        b = { id: uid(), sc: scope, own, name };
        bigsAll().push(b);
    } return b; };
    const getSmall = (bn, sn) => {
        sn = sn || '未分類';
        if (bn != null) {
            const b = getBig(bn);
            let g = smalls().find(c => bigOf(c) === b.id && c.name === sn);
            if (!g && b.un && sn === '未分類')
                g = smalls().find(c => c.un);
            return g || mkSmall(sn, b);
        }
        let g = smalls().find(c => c.name === sn);
        return g || mkSmall(sn, unBig());
    };
    /* 先切成區塊（每個【…】一塊）；分類或字卡都有編號時，依編號排序後再加入 */
    const dn = s => { const m = String(s).match(NUMRE); return m ? { n: parseInt(m[0], 10), s: String(s).slice(m[0].length).trim() } : { n: null, s: String(s).trim() }; };
    const blocks = [{ h: null, L: [] }];
    String(text).split('\n').forEach(raw => {
        const l = raw.trim();
        if (!l)
            return;
        const m = l.match(/^【(.*)】$/);
        if (m) {
            const parts = m[1].split(/[\/／]/).map(x => x.trim()).map(dn);
            blocks.push({ h: parts, L: [] });
            return;
        }
        const mm = l.match(NUMRE), tx = (mm ? l.slice(mm[0].length) : l).trim();
        if (!tx)
            return;
        blocks[blocks.length - 1].L.push({ tx, n: mm ? parseInt(mm[0], 10) : null });
    });
    /* 大分類（【大/小】的「大」）不會因為一鍵添加而改變位置；只有小分類和字卡會依編號排序 */
    let n = 0, dup = 0;
    const cache = {};
    blocks.forEach(b => {
        let cur;
        if (!b.h)
            cur = getSmall('未分類', '未分類');
        else if (b.h.length >= 2)
            cur = getSmall(b.h[0].s, b.h.slice(1).map(x => x.s).join('/'));
        else
            cur = getSmall(null, b.h[0].s);
        const L = b.L.slice();
        if (L.length > 1 && L.every(o => o.n != null))
            L.sort((x, y) => x.n - y.n);
        L.forEach(o => {
            const tx = o.tx, set = cache[cur.id] || (cache[cur.id] = new Set(S.cards.filter(k => k.cat === cur.id).map(k => k.text)));
            if (set.has(tx)) {
                dup++;
                return;
            }
            set.add(tx);
            S.cards.push({ id: uid(), cat: cur.id, text: tx, on: 1 });
            n++;
        });
    });
    return { n, dup };
}
const OK = [['emj', 'emoji'], ['mood', '情緒標籤'], ['heart', '心意標籤'], ['intent', '交流意圖標籤'], ['status', '狀態'], ['today', '今日心情'], ['water', '喝水提醒'], ['meal', '吃飯提醒'], ['sport', '運動提醒'], ['ask', '他的問題']];
const GAP = 3000, PRE = 6000;
const PEN = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19l1-4 9.5-9.5a1.8 1.8 0 0 1 2.5 0 1.8 1.8 0 0 1 0 2.5L8.5 17.5 5 19Z"/><path d="M14 7l3 3"/></svg>';
const IMG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.4"/><path d="m5 17 5-5 4 4 2-2 3 3"/></svg>';
const OICON = {
    emj: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="9" cy="10" r=".8"/><circle cx="15" cy="10" r=".8"/><path d="M8.5 14c1.8 1.7 5.2 1.7 7 0"/></svg>',
    mood: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M8.5 14.5c2 1.5 5 1.5 7 0M9 10h.1M15 10h.1"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19S4 14.5 4 9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 9c0 5.5-7 10-7 10Z"/></svg>',
    intent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6h14v10H9l-4 3V6Z"/><path d="M8 10h8M8 13h5"/></svg>',
    status: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 17c3-6 5-6 8-2s5 4 8-4"/><circle cx="4" cy="17" r="1"/><circle cx="20" cy="11" r="1"/></svg>',
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
    water: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4s5 5.2 5 9a5 5 0 0 1-10 0c0-3.8 5-9 5-9Z"/></svg>',
    meal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 4v16M9 4v7M12 4v7M9 11V4M17 4v16M17 10c-2 0-3-1-3-3s1-3 3-3"/></svg>',
    sport: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10v4M6 7.5v9M18 7.5v9M21 10v4M6 12h12"/></svg>',
    ask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6h14v10H9l-4 3V6Z"/><path d="M10 10a2 2 0 1 1 3.5 1.3c-.8.8-1.5.9-1.5 2"/><path d="M12 16h.1"/></svg>'
};
function ocat(k) { let g = S.cats.find(c => kc(c) === k && (!c.own || c.own === S.cur)); const simple = ['water', 'meal', 'sport'].includes(k); if (!g) {
    g = simple ? { id: uid(), sc: 's', kind: k, name: OK.find(x => x[0] === k)?.[1] || k, on: 1, as: [] } : { id: uid(), sc: 's', kind: k, name: '未分類', on: 1, as: [], un: 1 };
    S.cats.push(g);
    save();
}
else if (!simple && !S.cats.some(c => kc(c) === k && c.un && !c.own)) {
    S.cats.push({ id: uid(), sc: 's', kind: k, name: '未分類', on: 1, as: [], un: 1 });
    save();
} return g; }
const ocats = k => S.cats.filter(c => kc(c) === k && (!c.own || c.own === S.cur)).sort((a, b) => (b.un || 0) - (a.un || 0));
const oList = () => '<div class="card" style="padding:0">' + OK.map(([k, n]) => `<div class="srow" data-a="orow" data-i="${k}"><i class="si other-si">${OICON[k] || ''}</i><b style="font-weight:400;font-size:calc(16px*var(--fz,1))">${n}</b><span class="grow"></span><button class="sw ${S.kon[k] === 0 ? '' : 'on'}" data-a="osw" data-i="${k}"></button></div>`).join('') + '</div>';
function localDayKey(d) { const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0'); return y + '-' + m + '-' + day; }
const TODAY_MOOD_DEFAULTS = [['🥰', '幸福'], ['❤️', '心動'], ['😊', '開心'], ['😌', '安心'], ['✨', '期待'], ['🥺', '想念'], ['🎉', '興奮'], ['😴', '疲憊'], ['😔', '低落'], ['🌿', '平靜'], ['🫩', '忙碌'], ['🥱', '無聊'], ['😫', '煩躁'], ['😷', '不舒服'], ['😮‍💨', '無奈'], ['🫥', '想靜靜'], ['😔', '害怕'], ['🤔', '疑惑'], ['💪', '專注']];
const TODAY_MOOD_EMOJIS = ['🥰', '❤️', '😊', '😌', '✨', '🥺', '🎉', '😴', '😔', '🌿', '😍', '💛', '🌈', '☀️', '💤', '🤗', '🫩', '🥱', '😫', '😷', '😮‍💨', '🫥', '🤔', '💪'];
function ensureTodayMoods() { if (!Array.isArray(S.todayMoods)) {
    S.todayMoods = TODAY_MOOD_DEFAULTS.map(([emoji, text]) => ({ id: uid(), emoji, text, on: 1 }));
    save();
} if (!S.moodAdd1) {
    [['🫩', '忙碌'], ['🥱', '無聊'], ['😫', '煩躁'], ['😷', '不舒服'], ['😓', '無奈'], ['🫥', '想靜靜']].forEach(([emoji, text]) => { if (!S.todayMoods.some(m => m.text === text))
        S.todayMoods.push({ id: uid(), emoji, text, on: 1 }); });
    S.moodAdd1 = 1;
    save();
} if (!S.moodAdd2) {
    S.todayMoods.forEach(m => { if (m.text === '無奈' && m.emoji === '😓')
        m.emoji = '😮‍💨'; });
    [['😔', '害怕'], ['🤔', '疑惑'], ['💪', '專注']].forEach(([emoji, text]) => { if (!S.todayMoods.some(m => m.text === text))
        S.todayMoods.push({ id: uid(), emoji, text, on: 1 }); });
    S.moodAdd2 = 1;
    save();
} S.todayMoods.forEach(m => { if (!m.id)
    m.id = uid(); if (!m.emoji)
    m.emoji = '😊'; if (typeof m.text !== 'string')
    m.text = ''; m.on = m.on === 0 ? 0 : 1; }); return S.todayMoods; }
function pickTodayMood(day, cid) { cid = cid || S.cur; const active = ensureTodayMoods().filter(m => m.on !== 0), chosen = active.length ? pk(active) : null; S.todayMoodBy = S.todayMoodBy || {}; S.todayMoodBy[cid] = { day, id: chosen ? chosen.id : '' }; return chosen; }
function todayMood(cid) { cid = cid || S.cur; const day = localDayKey(new Date()); if (!S.set || S.set.dailyMoodOn === 0 || S.set.dailyMoodOn === false)
    return null; const D = dly(cid); if (D.day !== day || !D.done || !Array.isArray(D.items) || !D.items.length)
    return null; if (D.moodAt && Date.now() < D.moodAt)
    return null; const active = ensureTodayMoods().filter(m => m.on !== 0); if (!active.length)
    return null; S.todayMoodBy = S.todayMoodBy || {}; let t = S.todayMoodBy[cid]; if (!t || t.day !== day || !active.some(m => m.id === t.id)) {
    pickTodayMood(day, cid);
    save();
    t = S.todayMoodBy[cid];
} return active.find(m => m.id === t.id) || null; }
function todayMoodEditor() { const d = moodDraft || { id: null, emoji: '', text: '' }; return '<p class="hint" style="margin:0 0 8px">先選一個表情符號，再輸入說明。</p><div class="mood-emoji-picker">' + TODAY_MOOD_EMOJIS.map(e => '<button type="button" class="mood-emoji-choice ' + (e === d.emoji ? 'on' : '') + '" data-a="today-mood-emoji" data-i="' + esc(e) + '">' + esc(e) + '</button>').join('') + '</div><label class="mood-desc-label" for="today-mood-text">心情說明</label><input id="today-mood-text" type="text" maxlength="24" placeholder="選好表情符號後輸入說明" value="' + esc(d.text || '') + '" ' + (d.emoji ? '' : 'disabled') + '><button class="btn s" data-a="today-mood-save">' + (d.id ? '儲存修改' : '新增心情') + '</button><button class="btn" data-a="' + (d.fromList ? 'calmoodlist' : 'close') + '">取消</button>'; }
function todayMoodPage() { const tabs = '<div class="stabs">' + CTABS.map(([k, n]) => '<button class="stab ' + (tabOn(k) ? 'on' : '') + '" data-a="kind" data-i="' + k + '">' + n + '</button>').join('') + '</div>'; const moods = ensureTodayMoods(); const rows = moods.length ? moods.map(m => '<article class="today-mood-card ' + (m.on ? '' : 'off') + '"><div class="today-mood-value"><span class="today-mood-emoji">' + esc(m.emoji) + '</span><span class="today-mood-label">' + esc(m.text) + '</span></div><div class="today-mood-actions">' + (moodEditMode ? '<button class="btn" data-a="today-mood-edit" data-i="' + m.id + '">修改</button>' : '') + '<button class="sw ' + (m.on ? 'on' : '') + '" data-a="today-mood-toggle" data-i="' + m.id + '" aria-label="' + (m.on ? '停用' : '啟用') + esc(m.emoji + m.text) + '"></button></div></article>').join('') : '<div class="empty">還沒有心情，點下方新增一個。</div>'; return '<div class="cards-top other-controls"><div class="cards-title"><h1>字卡</h1></div>' + tabs + '</div><div class="today-mood-panel"><div class="today-mood-header"><h2>今日心情</h2><button class="btn" data-a="today-mood-mode">' + (moodEditMode ? '完成' : '編輯') + '</button></div><p class="hint">每行兩個；開啟的心情會作為今日心情抽選內容。</p><div class="today-mood-grid">' + rows + '</div>' + (moodEditMode ? '<button class="btn s today-mood-add" data-a="today-mood-add">＋ 手動添加心情</button>' : '') + '</div>'; }
function oPg() {
    if (oPage === 'today')
        return todayMoodPage();
    const o = OK.find(x => x[0] === oPage), simple = ['water', 'meal', 'sport'].includes(oPage), keepEdit = simple, g = ocat(oPage), groups = ocats(oPage);
    if (simple)
        selCat = g.id;
    else if (!groups.some(c => c.id === selCat))
        selCat = groups[0]?.id;
    const active = groups.find(c => c.id === selCat) || g;
    const chips = catsOpen ? groups.map(c => `<button class="chip ${c.id === active.id ? 'on ' : ''}${c.on ? '' : 'off'}" data-a="ocat" data-i="${c.id}">${esc(c.name)} ${S.cards.filter(k => k.cat === c.id).length}</button>`).join('') : '';
    const hasSearch = ['mood', 'heart', 'intent', 'status', 'ask'].includes(oPage);
    const sb = simple ? '' : '<div class="sbrow">' + (hasSearch ? '<input id="cq" placeholder="搜尋' + esc(o ? o[1] : '') + '" value="' + esc(cq) + '">' : '') + '<div class="acts2">' + '<button class="btn" data-a="cedit">分類編輯</button>' + '<button class="btn" data-a="dm">' + (delMode ? '完成選取' : '多選字卡') + '</button><button class="btn" data-a="ctog">' + (active.on ? '停用分類' : '啟用分類') + '</button></div></div>';
    const bar = simple ? '' : '<div class="catwrap"><div class="chips"><button class="chip" data-a="ocgl">' + (catsOpen ? '▾' : '▸') + '</button><button class="chip" data-a="cnew">＋ 新分類</button>' + chips + '</div></div>';
    const edit = keepEdit ? '<div style="text-align:right;margin-bottom:7px"><button class="btn" data-a="dm">' + (delMode ? '完成編輯' : '編輯') + '</button></div>' : '';
    const tabs = '<div class="stabs">' + CTABS.map(([k, n]) => `<button class="stab ${tabOn(k) ? 'on' : ''}" data-a="kind" data-i="${k}">${n}</button>`).join('') + '</div>';
    const body = (oPage === 'ask' || oPage === 'today') ? '<div class="empty">今日心情功能之後再詳細設計。</div>' : (oPage === 'emj' ? emojiCardList(active) : cardList(active)) + addRow(active);
    return '<div class="cards-top other-controls"><div class="cards-title"><h1>字卡</h1></div>' + tabs + '<div class="o-title">' + esc(o ? o[1] : '') + '</div>' + sb + bar + edit + '</div><div id="cres" style="' + (cq.trim() && hasSearch ? '' : 'display:none') + '">' + (cq.trim() && hasSearch ? cres() : '') + '</div><div id="cmain" style="' + (cq.trim() && hasSearch ? 'display:none' : '') + '">' + body + '</div>';
}
function emojiCardList(c) { const l = S.cards.filter(k => k.cat === c.id); if (!l.length)
    return '<div class="empty">這個分類還沒有 emoji。</div>'; return '<div class="emj-grid">' + l.map(k => { const f = '<div class="emoji-face">' + (k.img ? '<img src="' + imgSrc(k.img) + '">' : esc(k.text || '😊')) + '</div>'; return delMode ? `<div class="emj-item ${k.on ? '' : 'off'}" data-a="cs" data-i="${k.id}">${f}<span class="ck ${selC.includes(k.id) ? 'on' : ''}"></span></div>` : `<div class="emj-item ${k.on ? '' : 'off'}">${f}<button class="sw ${k.on ? 'on' : ''}" data-a="ct" data-i="${k.id}"></button></div>`; }).join('') + '</div>'; }
function cardList(c) {
    const l = S.cards.filter(k => k.cat === c.id);
    if (!l.length)
        return '<div class="empty">這個分類還沒有字卡。</div>';
    return l.map((k, n) => delMode ? `<div class="ci" data-a="cs" data-i="${k.id}"><span class="ck ${selC.includes(k.id) ? 'on' : ''}"></span><span class="cno">${n + 1}</span><span class="grow">${esc(k.text)}</span></div>` : `<div class="ci ${k.on ? '' : 'off'}"><span class="cno">${n + 1}</span><span class="grow">${esc(k.text)}</span><button class="ib" data-a="ce" data-i="${k.id}">${PEN}</button><button class="sw ${k.on ? 'on' : ''}" data-a="ct" data-i="${k.id}"></button></div>`).join('');
}
