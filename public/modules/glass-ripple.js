/* 霧海主題：滑動水波（WebGL 折射）
   - 只在「純霧海」啟用：<html data-theme=glass> 且沒有 data-skin（手帳／像素／月眠／黑貓都不會有）
   - 水波折射的圖跟畫面上的背景是同一張：預設是海天背景；使用者在設置裡設了自訂背景圖
     （app 會把它寫在 #app 的行內 background-image，每個分頁可以不同）就改折射那一張，換分頁時跟著換
   - 設了純色背景（美化→背景顏色，且沒有背景圖）時：不啟動水波（純色沒有細節可折射），並加上 html.glass-solid，
     讓 #app 的海天背景換成同一個顏色（導覽列那一條底、黏頂標題列的遮底都跟著變），見 glass.css 最後一段
   - 自訂圖載入失敗（例如圖片損毀）時，這張圖不再嘗試水波，畫面維持原本的靜態背景
   - 水波畫在 #app 裡專用的一層 #glass-water（assets/glass/bg-sea.webp），不去動 #app 本身的背景樣式
     （app 每次切分頁都會重寫 #app 的行內背景；主頁還有左右滑動的背景視差），背景對位由這裡自己算
   - 卡片的毛玻璃會把水波一起模糊；黏頂標題列在水波啟用時改成毛玻璃（html.glass-rip，見 glass.css 最後一段）
   - 開場動畫還在播的時候先不啟動（開場動畫自己有一個 WebGL），結束後才建立
   - 閒置（沒有水波）時引擎不再逐幀渲染，不耗電
   - 瀏覽器不支援 WebGL／浮點材質、或使用者開了「減少動態效果」：什麼都不做，維持原本的靜態背景 */
(function () {
    'use strict';
    var BG = 'assets/glass/bg-sea.webp';
    var de = document.documentElement;
    var rip = null, layer = null, timer = 0;
    var curSrc = '';      /* 引擎目前載入的背景圖 */
    var failedSrc = '';   /* 載入失敗過的圖：同一張不再重試 */
    var reduce = matchMedia('(prefers-reduced-motion: reduce)');

    function app() { return document.getElementById('app'); }
    /* 目前背景圖：app 設了自訂背景就是那張（行內 background-image: url("…")），否則是海天背景 */
    function bgSrc() {
        var a = app(), v = a ? a.style.backgroundImage : '';
        var m = v && v !== 'none' && /^url\((["']?)([\s\S]*)\1\)$/.exec(v);
        return m ? m[2] : BG;
    }
    /* 純色背景：#app 有行內 background-color、沒有行內背景圖（app 的 bgCol()；預設的淡紫色視為沒設，不會出現在這裡） */
    function solidColor() {
        var d = de.dataset, a = app();
        if (d.theme !== 'glass' || d.skin || !a || !a.style.backgroundColor) return '';
        var bi = a.style.backgroundImage;
        return (bi && bi !== 'none') ? '' : a.style.backgroundColor;
    }
    function syncSolid() {
        var c = solidColor();
        de.classList.toggle('glass-solid', !!c);
        if (c) de.style.setProperty('--glass-solid', c); else de.style.removeProperty('--glass-solid');
        return !!c;
    }
    function wanted() {
        var d = de.dataset;
        return d.theme === 'glass' && !d.skin && !solidColor() && !reduce.matches && window.Ripples && Ripples.supported && bgSrc() !== failedSrc;
    }
    /* 圖還沒準備好（剛建立或剛換圖）時先把水波層藏起來：底下 #app 的 CSS 背景就是同一張新圖，畫面不會閃黑或閃舊圖 */
    function ready() { if (layer) layer.style.visibility = ''; }
    function failed() {
        failedSrc = curSrc;
        remove();
    }
    function splashGone() {
        var s = document.getElementById('splash');
        return !s || s.style.display === 'none' || s.classList.contains('out') || getComputedStyle(s).display === 'none';
    }
    /* 背景圖在 #glass-water 內的位置與大小：與 glass.css 裡 #app 的背景一致
       一般：cover、置中　主頁（html.bgpar）：寬 max(140%, 100dvh×.5627)，水平位置跟著 --bgp（0～1）移動 */
    function mapping(w, h, iw, ih) {
        var W, H, x, y;
        if (de.classList.contains('bgpar')) {
            var p = parseFloat(getComputedStyle(app()).getPropertyValue('--bgp')) || 0;
            W = Math.max(w * 1.4, innerHeight * 0.5627);
            H = W * ih / iw;
            x = (w - W) * p;
            y = (h - H) * 0.5;
        } else {
            var k = Math.max(w / iw, h / ih);
            W = iw * k; H = ih * k;
            x = (w - W) / 2; y = (h - H) / 2;
        }
        return { x: x, y: y, width: W, height: H };
    }
    function create() {
        var a = app();
        if (!a || rip) return;
        layer = document.createElement('div');
        layer.id = 'glass-water';
        layer.style.visibility = 'hidden';
        a.insertBefore(layer, a.firstChild);
        curSrc = bgSrc();
        de.classList.add('glass-rip');   /* 先加：#app 要先變成定位／獨立堆疊層，專用層才量得到正確尺寸 */
        try {
            var r = new Ripples(layer, {
                imageUrl: curSrc,
                resolution: 256,
                perturbance: 0.03,
                interactive: true,
                tap: false,
                crossOrigin: '',
                maxRadius: 65,
                mapping: mapping,
                onImageReady: ready,
                onImageError: failed
            });
            if (r.inited) {
                rip = r;   /* glass-rip 同時讓黏頂標題列改成毛玻璃，水波才透得出來 */
                r.canvas.addEventListener('webglcontextlost', function () { de.classList.remove('glass-rip'); });
                return;
            }
        } catch (e) { }
        /* 沒有 WebGL：引擎已自行收拾，移除這一層，保留靜態背景 */
        layer.remove(); layer = null; rip = null; de.classList.remove('glass-rip');
    }
    function remove() {
        if (rip) { try { rip.dispose(); } catch (e) { } rip = null; }
        if (layer) { layer.remove(); layer = null; }
        de.classList.remove('glass-rip');
    }
    function sync() {
        clearInterval(timer); timer = 0;
        syncSolid();
        if (!wanted()) { remove(); return; }
        if (rip) {
            if (rip.canvas.style.display === 'none') remove();
            else {
                var src = bgSrc();             /* 換分頁／換背景：折射新的那張 */
                if (src !== curSrc) { curSrc = src; layer.style.visibility = 'hidden'; rip.set('imageUrl', src); }
                return;
            }
        }
        if (splashGone()) { create(); return; }
        var n = 0;
        timer = setInterval(function () {      /* 等開場動畫結束（最多約 15 秒） */
            if (splashGone() || ++n > 50) { clearInterval(timer); timer = 0; if (wanted()) create(); }
        }, 300);
    }
    /* 背景位置（--bgp）、bgpar、尺寸有變時，要讓引擎重畫一幀（閒置時它不會自己重畫） */
    function dirty() { if (rip) rip.idleDrawn = false; }

    /* 換主題後，失敗紀錄不用保留 */
    new MutationObserver(function () { failedSrc = ''; sync(); }).observe(de, { attributes: true, attributeFilter: ['data-theme', 'data-skin'] });
    new MutationObserver(dirty).observe(de, { attributes: true, attributeFilter: ['class'] });
    function watchApp() {
        var a = app();
        if (!a) return false;
        new MutationObserver(function () { dirty(); sync(); }).observe(a, { attributes: true, attributeFilter: ['style'] });
        return true;
    }
    if (!watchApp()) addEventListener('DOMContentLoaded', watchApp);
    if (reduce.addEventListener) reduce.addEventListener('change', sync);
    addEventListener('resize', dirty);
    sync();
    window.PearlaGlassRipple = { sync: sync, get instance() { return rip; } };
})();
