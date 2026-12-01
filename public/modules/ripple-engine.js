/**
 * ripple-engine.js —— 滑动水波引擎（WebGL 折射渲染 + 逐个水波环）
 *
 * 渲染沿用 jQuery Ripples（MIT, @author sirxemic）：把高度场的梯度当法线，折射背景并叠高光，
 * 所以水波仍然会「扭曲背景」，不是一圈描边。
 * 与原库不同的只有「水波怎么产生、怎么扩散」：
 *   原库：在高度场里落一个点，交给波动方程自由传播（半径与寿命不可控，会来回反射）。
 *   现在：每个水波是一个独立对象，每帧直接把它画成环形高度写入高度场：
 *     1. 手指/鼠标移动时，沿路径每隔 spacing px 生成一个水波；
 *     2. 水波以生成位置为圆心向外扩散（半径 ease-out）；
 *     3. 半径封顶 maxRadius，不会无限扩大；
 *     4. 振幅随寿命衰减，lifetime 毫秒后消失；
 *     5. 滑得越快，spacing 越小（maxSpacing → minSpacing），水波越密；
 *     6. 停止移动不再新增，已有水波继续扩散、消散。
 *
 * 其余沿用的修复（均为必要修复，行为不变）：去 jQuery；translateBackgroundPosition 双值写法；
 * computeTextureBoundaries 补 width/height 并改读 getComputedStyle；画布尺寸逐帧同步。
 */
/**
 * jQuery Ripples plugin v0.0.1 / https://github.com/sirxemic/jquery.ripples
 * MIT License
 * @author sirxemic / https://sirxemic.com/
 */

(function (global, factory) {
	typeof exports === 'object' && typeof module !== 'undefined' ? factory() :
	typeof define === 'function' && define.amd ? define(factory) :
	(factory());
}(this, (function () { 'use strict';

var gl;

function isPercentage(str) {
	return str[str.length - 1] == '%';
}

/**
 *  Load a configuration of GL settings which the browser supports.
 *  For example:
 *  - not all browsers support WebGL
 *  - not all browsers support floating point textures
 *  - not all browsers support linear filtering for floating point textures
 *  - not all browsers support rendering to floating point textures
 *  - some browsers *do* support rendering to half-floating point textures instead.
 */
function loadConfig() {
	var canvas = document.createElement('canvas');
	gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

	if (!gl) {
		// Browser does not support WebGL.
		return null;
	}

	// Load extensions
	var extensions = {};
	[
		'OES_texture_float',
		'OES_texture_half_float',
		'OES_texture_float_linear',
		'OES_texture_half_float_linear'
	].forEach(function(name) {
		var extension = gl.getExtension(name);
		if (extension) {
			extensions[name] = extension;
		}
	});

	// If no floating point extensions are supported we can bail out early.
	if (!extensions.OES_texture_float) {
		return null;
	}

	var configs = [];

	function createConfig(type, glType, arrayType) {
		var name = 'OES_texture_' + type,
				nameLinear = name + '_linear',
				linearSupport = nameLinear in extensions,
				configExtensions = [name];

		if (linearSupport) {
			configExtensions.push(nameLinear);
		}

		return {
			type: glType,
			arrayType: arrayType,
			linearSupport: linearSupport,
			extensions: configExtensions
		};
	}

	configs.push(
		createConfig('float', gl.FLOAT, Float32Array)
	);

	if (extensions.OES_texture_half_float) {
		configs.push(
			// Array type should be Uint16Array, but at least on iOS that breaks. In that case we
			// just initialize the textures with data=null, instead of data=new Uint16Array(...).
			// This makes initialization a tad slower, but it's still negligible.
			createConfig('half_float', extensions.OES_texture_half_float.HALF_FLOAT_OES, null)
		);
	}

	// Setup the texture and framebuffer
	var texture = gl.createTexture();
	var framebuffer = gl.createFramebuffer();

	gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

	// Check for each supported texture type if rendering to it is supported
	var config = null;

	for (var i = 0; i < configs.length; i++) {
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 32, 32, 0, gl.RGBA, configs[i].type, null);

		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
		if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
			config = configs[i];
			break;
		}
	}

	return config;
}

function createImageData(width, height) {
	try {
		return new ImageData(width, height);
	}
	catch (e) {
		// Fallback for IE
		var canvas = document.createElement('canvas');
		return canvas.getContext('2d').createImageData(width, height);
	}
}

function translateBackgroundPosition(value) {
	var parts = value.split(' ');

	if (parts.length === 1) {
		switch (value) {
			case 'center':
				return ['50%', '50%'];
			case 'top':
				return ['50%', '0'];
			case 'bottom':
				return ['50%', '100%'];
			case 'left':
				return ['0', '50%'];
			case 'right':
				return ['100%', '50%'];
			default:
				return [value, '50%'];
		}
	}
	else {
		return parts.map(function(part) {
			// 原库这里写的是 switch (value)，导致 'center center' 这类写法无法转成百分比，
			// 后续 parseFloat('center') 得到 NaN。已改为 switch (part)。
			switch (part) {
				case 'center':
					return '50%';
				case 'top':
				case 'left':
					return '0';
				case 'right':
				case 'bottom':
					return '100%';
				default:
					return part;
			}
		});
	}
}

function createProgram(vertexSource, fragmentSource, uniformValues) {
	function compileSource(type, source) {
		var shader = gl.createShader(type);
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
			throw new Error('compile error: ' + gl.getShaderInfoLog(shader));
		}
		return shader;
	}

	var program = {};

	program.id = gl.createProgram();
	gl.attachShader(program.id, compileSource(gl.VERTEX_SHADER, vertexSource));
	gl.attachShader(program.id, compileSource(gl.FRAGMENT_SHADER, fragmentSource));
	gl.linkProgram(program.id);
	if (!gl.getProgramParameter(program.id, gl.LINK_STATUS)) {
		throw new Error('link error: ' + gl.getProgramInfoLog(program.id));
	}

	// Fetch the uniform and attribute locations
	program.uniforms = {};
	program.locations = {};
	gl.useProgram(program.id);
	gl.enableVertexAttribArray(0);
	var match, name, regex = /uniform (\w+) (\w+)/g, shaderCode = vertexSource + fragmentSource;
	while ((match = regex.exec(shaderCode)) != null) {
		name = match[2];
		program.locations[name] = gl.getUniformLocation(program.id, name);
	}

	return program;
}

function bindTexture(texture, unit) {
	gl.activeTexture(gl.TEXTURE0 + (unit || 0));
	gl.bindTexture(gl.TEXTURE_2D, texture);
}

function extractUrl(value) {
	var urlMatch = /url\(["']?([^"']*)["']?\)/.exec(value);
	if (urlMatch == null) {
		return null;
	}

	return urlMatch[1];
}

function isDataUri(url) {
	return url.match(/^data:/);
}

var config = loadConfig();
var transparentPixels = createImageData(32, 32);

// Extend the css
var style = document.createElement('style');
style.innerHTML = ".webgl-ripples { position: relative; z-index: 0; }";
document.querySelector('head').append(style);

// RIPPLES CLASS DEFINITION
// =========================

var Ripples = function (el, options) {
	var that = this;

	this.element = typeof el == "string" ? document.querySelector(el) : el;

	// Init properties from options
	this.interactive = options.interactive;
	this.resolution = options.resolution;
	this.textureDelta = new Float32Array([1 / this.resolution, 1 / this.resolution]);

	this.perturbance = options.perturbance;
	this.dropRadius = options.dropRadius;

	// 滑动水波参数（px / ms）
	var sw = {
		maxRadius: 65,     // 水波最大半径
		lifetime: 1100,    // 单个水波存活毫秒
		ringWidth: 20,     // 环的厚度（决定折射带宽）
		strength: 0.012,   // 初始振幅（折射强度）
		maxSpacing: 34,    // 慢滑时相邻水波间距
		minSpacing: 5,     // 快滑时相邻水波间距（越小越密）
		fastSpeed: 2.2,    // 达到最密所需速度
		maxRipples: 160
	};
	this.onImageReady = options.onImageReady || null;   // 背景圖貼圖上傳完成（可開始顯示）
	this.onImageError = options.onImageError || null;   // 背景圖載入失敗
	this.mapping = options.mapping || null;   // function(w, h, imgW, imgH) -> {x, y, width, height}，見 computeTextureBoundaries
	this.tap = !!options.tap;      // 點一下也生成一個水波（預設關，滑動才生成）
	this.idleDrawn = false;        // 水波全部消失並已畫過最後一幀後，暫停渲染以省電
	for (var k in sw) { if (options[k] != null) sw[k] = options[k]; }
	this.swipe = sw;
	this.ripples = [];
	this.lastPoint = null;
	this.carry = 0;
	this.speed = 0;

	this.crossOrigin = options.crossOrigin;
	this.imageUrl = options.imageUrl;

	// Init WebGL canvas
	var canvas = document.createElement('canvas');

    var rect = this.element.getBoundingClientRect();

	canvas.width = rect.width;
	canvas.height = rect.height;
	this.canvas = canvas;

	this.canvas.setAttribute("style", "position: absolute; top: 0; left: 0; right: 0; bottom: 0; z-index: -1;");

	this.element.classList.add("webgl-ripples");
	this.element.append(this.canvas);

	this.context = gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
	var selfRef = this;
	canvas.addEventListener('webglcontextlost', function (e) {
		e.preventDefault();
		selfRef.visible = false;
		selfRef.canvas.style.display = 'none';
		selfRef.restoreCssBackground();
	});

	// 没有 WebGL 时原实现会在下面的 gl.getExtension 处抛 TypeError，整段脚本静默失败，
	// 页面只剩一张静态背景 —— 看起来就是「涟漪坏了」。这里显式报错并留下标记，
	// 页面可用 html[data-ripples="unsupported"] 展示提示。
	if (!gl || !config) {
		console.error('[ripples] 无法创建 WebGL 上下文：浏览器未启用硬件加速，或被显卡黑名单/企业策略禁用，涟漪无法渲染。');
		document.documentElement.setAttribute('data-ripples', 'unsupported');
		this.canvas.remove();
		this.inited = false;
		return;
	}

	// Load extensions
	config.extensions.forEach(function(name) {
		gl.getExtension(name);
	});

	// Auto-resize when window size changes.
	this.updateSize = this.updateSize.bind(this);
	window.addEventListener('resize', this.updateSize);

	// Init rendertargets for ripple data.
	this.textures = [];
	this.framebuffers = [];
	this.bufferWriteIndex = 0;
	this.bufferReadIndex = 1;

	var arrayType = config.arrayType;
	var textureData = arrayType ? new arrayType(this.resolution * this.resolution * 4) : null;

	for (var i = 0; i < 2; i++) {
		var texture = gl.createTexture();
		var framebuffer = gl.createFramebuffer();

		gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);

		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, config.linearSupport ? gl.LINEAR : gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, config.linearSupport ? gl.LINEAR : gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.resolution, this.resolution, 0, gl.RGBA, config.type, textureData);

		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);

		this.textures.push(texture);
		this.framebuffers.push(framebuffer);
	}

	// Init GL stuff
	this.quad = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
		-1, -1,
		+1, -1,
		+1, +1,
		-1, +1
	]), gl.STATIC_DRAW);

	this.initShaders();
	this.initTexture();
	this.setTransparentTexture();

	// Load the image either from the options or CSS rules
	this.loadImage();

	// Set correct clear color and blend mode (regular alpha blending)
	gl.clearColor(0, 0, 0, 0);
	gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

	// Plugin is successfully initialized!
	this.visible = true;
	this.running = true;
	this.inited = true;
	this.destroyed = false;

	this.setupPointerEvents();

	// Init animation
	function step() {
		if (!that.destroyed) {
			that.step();

			requestAnimationFrame(step);
		}
	}

	requestAnimationFrame(step);
};

Ripples.DEFAULTS = {
	imageUrl: null,
	resolution: 256,
	dropRadius: 20,
	perturbance: 0.03,
	interactive: true,
	crossOrigin: ''
};

Ripples.prototype = {

	// 指標事件：沿滑動路徑補點生成水波。
	// 滑鼠/手寫筆用 pointermove；手指用 touch 事件 —— 頁面可以捲動時，瀏覽器接手捲動後
	// 會對 pointer 事件送 pointercancel，水波就斷了；touchmove 在捲動中仍會持續送出。
	setupPointerEvents: function() {
		var that = this;
		function end() { that.lastPoint = null; that.carry = 0; that.speed = 0; }
		function ok() { return that.visible && that.running && that.interactive && !that.destroyed; }
		function pmove(e) {
			if (!ok() || e.pointerType === 'touch') return;
			var evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
			if (!evs.length) evs = [e];
			for (var i = 0; i < evs.length; i++) {
				that.addPoint(evs[i].clientX, evs[i].clientY, evs[i].timeStamp || performance.now());
			}
		}
		function pdown(e) {
			if (!ok() || e.pointerType === 'touch' || !that.tap) return;
			that.spawn(e.clientX, e.clientY, 0);
		}
		function tstart(e) {
			if (!ok()) return;
			end();
			if (e.touches.length > 1) return;
			var t = e.changedTouches[0];
			if (that.tap) that.spawn(t.clientX, t.clientY, 0);
		}
		function tmove(e) {
			if (!ok() || e.touches.length > 1) return;
			var t = e.changedTouches[0];
			that.addPoint(t.clientX, t.clientY, e.timeStamp || performance.now());
		}
		var o = { passive: true };
		var h = this._h = [
			[window, 'pointermove', pmove], [window, 'pointerdown', pdown],
			[window, 'pointerup', end], [window, 'pointercancel', end],
			[window, 'touchstart', tstart], [window, 'touchmove', tmove],
			[window, 'touchend', end], [window, 'touchcancel', end],
			[document, 'mouseleave', end]
		];
		for (var i = 0; i < h.length; i++) h[i][0].addEventListener(h[i][1], h[i][2], o);
	},

	addPoint: function(x, y, t) {
		var s = this.swipe, last = this.lastPoint;
		// 停顿超过 120ms 视为新一笔，避免从旧位置补一条长线
		if (!last || t - last.t > 120) {
			this.lastPoint = { x: x, y: y, t: t }; this.carry = 0; this.speed = 0; return;
		}
		var dx = x - last.x, dy = y - last.y;
		var dist = Math.sqrt(dx * dx + dy * dy);
		if (dist < 0.5) return;
		var dt = Math.max(t - last.t, 1);
		this.speed += (dist / dt - this.speed) * 0.35;          // 平滑速度
		var k = Math.min(this.speed / s.fastSpeed, 1);
		var spacing = s.maxSpacing + (s.minSpacing - s.maxSpacing) * Math.sqrt(k);

		var d = spacing - this.carry;
		while (d <= dist) {
			var f = d / dist;
			this.spawn(last.x + dx * f, last.y + dy * f, k);
			d += spacing;
		}
		this.carry = Math.max(dist - (d - spacing), 0);
		this.lastPoint = { x: x, y: y, t: t };
	},

	spawn: function(x, y, k) {
		var s = this.swipe;
		this.idleDrawn = false;
		if (this.ripples.length >= s.maxRipples) this.ripples.shift();
		this.ripples.push({
			x: x, y: y, born: performance.now(),
			maxR: s.maxRadius * (1 - 0.18 * k),     // 快滑时略小，避免叠成一片
			amp: s.strength * (1 - 0.45 * k)
		});
	},

	// Load the image either from the options or the element's CSS rules.
	loadImage: function() {
		var that = this;

		gl = this.context;

		var newImageSource = this.imageUrl ||
			extractUrl(this.originalCssBackgroundImage) ||
			extractUrl(this.element.style.backgroundImage);

		// If image source is unchanged, don't reload it.
		if (newImageSource == this.imageSource) {
			return;
		}

		this.imageSource = newImageSource;

		// Falsy source means no background.
		if (!this.imageSource) {
			this.setTransparentTexture();
			return;
		}

		// Load the texture from a new image.
		var image = new Image;
		var src = this.imageSource;
		image.onload = function() {
			// 載入期間若已換圖或已釋放，丟掉這張（避免舊圖晚到蓋掉新圖）
			if (that.destroyed || that.imageSource !== src) return;
			gl = that.context;

			// Only textures with dimensions of powers of two can have repeat wrapping.
			function isPowerOfTwo(x) {
				return (x & (x - 1)) == 0;
			}

			var wrapping = (isPowerOfTwo(image.width) && isPowerOfTwo(image.height)) ? gl.REPEAT : gl.CLAMP_TO_EDGE;

			gl.bindTexture(gl.TEXTURE_2D, that.backgroundTexture);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapping);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapping);
			try {
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
			} catch (e) {
				// 跨域圖片會讓貼圖被污染而拋 SecurityError：通知外部，不要留下黑畫面
				that.setTransparentTexture();
				if (that.onImageError) that.onImageError(e);
				return;
			}

			that.backgroundWidth = image.width;
			that.backgroundHeight = image.height;
			that.idleDrawn = false;

			// Hide the background that we're replacing.
			that.hideCssBackground();
			if (that.onImageReady) that.onImageReady();
		};

		// Fall back to a transparent texture when loading the image failed.
		image.onerror = function() {
			if (that.destroyed || that.imageSource !== src) return;
			gl = that.context;

			that.setTransparentTexture();
			if (that.onImageError) that.onImageError();
		};

		// Disable CORS when the image source is a data URI.
		image.crossOrigin = isDataUri(this.imageSource) ? null : this.crossOrigin;

		image.src = this.imageSource;
	},

	step: function() {
		gl = this.context;

		if (!this.visible) {
			return;
		}

		// 逐帧同步画布尺寸。原库只在 window.resize 时同步，若首次测量早于布局稳定
		// （字体/图片加载引发回流、浏览器恢复窗口尺寸、无头截图等），画布会小于视口，
		// 表现为画面边缘留白、涟漪只覆盖一部分。改为逐帧比对，代价仅一次 rect 读取。
		this.updateSize();
		// 沒有任何水波、且已經畫過「乾淨的一幀」時，畫布維持上一幀不動，不再每幀跑 WebGL
		if (this.idleDrawn && !this.ripples.length) return;

		this.computeTextureBoundaries();

		if (this.running) {
			this.simulate(performance.now());
		}

		this.render();
		this.idleDrawn = !this.ripples.length;
	},

	drawQuad: function() {
		gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		gl.drawArrays(gl.TRIANGLE_FAN, 0, 4);
	},

	render: function() {
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);

		gl.viewport(0, 0, this.canvas.width, this.canvas.height);

		gl.enable(gl.BLEND);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

		gl.useProgram(this.renderProgram.id);

		bindTexture(this.backgroundTexture, 0);
		bindTexture(this.textures[this.bufferReadIndex], 1);

		gl.uniform1f(this.renderProgram.locations.perturbance, this.perturbance);
		gl.uniform2fv(this.renderProgram.locations.topLeft, this.renderProgram.uniforms.topLeft);
		gl.uniform2fv(this.renderProgram.locations.bottomRight, this.renderProgram.uniforms.bottomRight);
		gl.uniform2fv(this.renderProgram.locations.containerRatio, this.renderProgram.uniforms.containerRatio);
		gl.uniform1i(this.renderProgram.locations.samplerBackground, 0);
		gl.uniform1i(this.renderProgram.locations.samplerRipples, 1);

		this.drawQuad();
		gl.disable(gl.BLEND);
	},

	update: function() {
		gl.viewport(0, 0, this.resolution, this.resolution);

		gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffers[this.bufferWriteIndex]);
		bindTexture(this.textures[this.bufferReadIndex]);
		gl.useProgram(this.updateProgram.id);

		this.drawQuad();

		this.swapBufferIndices();
	},

	swapBufferIndices: function() {
		this.bufferWriteIndex = 1 - this.bufferWriteIndex;
		this.bufferReadIndex = 1 - this.bufferReadIndex;
	},

	computeTextureBoundaries: function() {
		// 自訂背景對位：由外部直接給出背景圖在元素內的位置與大小（px），不去解析 CSS 的 background-size/position。
		// 用在 CSS 背景寫得很複雜（max()/calc()/多層、被別的程式碼改寫）的地方。
		if (this.mapping && this.backgroundWidth) {
			var er = this.element.getBoundingClientRect();
			var m = this.mapping(er.width, er.height, this.backgroundWidth, this.backgroundHeight);
			var tl = new Float32Array([-m.x / m.width, -m.y / m.height]);
			this.renderProgram.uniforms.topLeft = tl;
			this.renderProgram.uniforms.bottomRight = new Float32Array([tl[0] + er.width / m.width, tl[1] + er.height / m.height]);
			var ms = Math.max(this.canvas.width, this.canvas.height);
			this.renderProgram.uniforms.containerRatio = new Float32Array([this.canvas.width / ms, this.canvas.height / ms]);
			return;
		}
		// 原库只读内联样式（element.style.*）。当背景写在 <style> 或外链 CSS 里时这里取到空串，
		// 走到下面 else 分支执行 parseFloat('') => NaN，uniform 变 NaN 后渲染结果全透明（看起来像"没效果"）。
		// 改为读取计算样式，并只取多重背景中的第一层。
		var computed = window.getComputedStyle(this.element);
		var backgroundSize = (computed.backgroundSize || '').split(',')[0].trim();
		var backgroundAttachment = (computed.backgroundAttachment || '').split(',')[0].trim();
		var backgroundPosition = translateBackgroundPosition((computed.backgroundPosition || '50% 50%').split(',')[0].trim());

		if (!backgroundSize) {
			backgroundSize = 'auto auto';
		}

		// Here the 'container' is the element which the background adapts to
		// (either the chrome window or some element, depending on attachment)
		var container;
		if (backgroundAttachment == 'fixed') {
			container = { left: window.pageXOffset, top: window.pageYOffset };
			container.width = window.innerWidth;
			container.height = window.innerHeight;
		}
		else {
			var rect = this.element.getBoundingClientRect();
			container = {left: rect.left + window.scrollX, top: rect.top + window.scrollY};
			container.width = rect.width;
			container.height = rect.height;
		}

		// TODO: background-clip
		if (backgroundSize == 'cover') {
			var scale = Math.max(container.width / this.backgroundWidth, container.height / this.backgroundHeight);

			var backgroundWidth = this.backgroundWidth * scale;
			var backgroundHeight = this.backgroundHeight * scale;
		}
		else if (backgroundSize == 'contain') {
			var scale = Math.min(container.width / this.backgroundWidth, container.height / this.backgroundHeight);

			var backgroundWidth = this.backgroundWidth * scale;
			var backgroundHeight = this.backgroundHeight * scale;
		}
		else {
			backgroundSize = backgroundSize.split(' ');
			var backgroundWidth = backgroundSize[0] || '';
			var backgroundHeight = backgroundSize[1] || backgroundWidth;

			if (isPercentage(backgroundWidth)) {
				backgroundWidth = container.width * parseFloat(backgroundWidth) / 100;
			}
			else if (backgroundWidth != 'auto') {
				backgroundWidth = parseFloat(backgroundWidth);
			}

			if (isPercentage(backgroundHeight)) {
				backgroundHeight = container.height * parseFloat(backgroundHeight) / 100;
			}
			else if (backgroundHeight != 'auto') {
				backgroundHeight = parseFloat(backgroundHeight);
			}

			if (backgroundWidth == 'auto' && backgroundHeight == 'auto') {
				backgroundWidth = this.backgroundWidth;
				backgroundHeight = this.backgroundHeight;
			}
			else {
				if (backgroundWidth == 'auto') {
					backgroundWidth = this.backgroundWidth * (backgroundHeight / this.backgroundHeight);
				}

				if (backgroundHeight == 'auto') {
					backgroundHeight = this.backgroundHeight * (backgroundWidth / this.backgroundWidth);
				}
			}
		}

		// Compute backgroundX and backgroundY in page coordinates
		var backgroundX = backgroundPosition[0];
		var backgroundY = backgroundPosition[1];

		if (isPercentage(backgroundX)) {
			backgroundX = container.left + (container.width - backgroundWidth) * parseFloat(backgroundX) / 100;
		}
		else {
			backgroundX = container.left + parseFloat(backgroundX);
		}

		if (isPercentage(backgroundY)) {
			backgroundY = container.top + (container.height - backgroundHeight) * parseFloat(backgroundY) / 100;
		}
		else {
			backgroundY = container.top + parseFloat(backgroundY);
		}

		var elementOffset = (() => {
			var rect = this.element.getBoundingClientRect();

 			return {
                top: rect.top + window.scrollY,
                left: rect.left + window.scrollX,
                // 原库漏了这两个字段，下面算 bottomRight 时 undefined/数字 = NaN，导致画面全黑/不显示。
                width: rect.width,
                height: rect.height,
            };
		})();

		this.renderProgram.uniforms.topLeft = new Float32Array([
			(elementOffset.left - backgroundX) / backgroundWidth,
			(elementOffset.top - backgroundY) / backgroundHeight
		]);
		this.renderProgram.uniforms.bottomRight = new Float32Array([
			this.renderProgram.uniforms.topLeft[0] + elementOffset.width / backgroundWidth,
			this.renderProgram.uniforms.topLeft[1] + elementOffset.height / backgroundHeight
		]);

		var maxSide = Math.max(this.canvas.width, this.canvas.height);

		this.renderProgram.uniforms.containerRatio = new Float32Array([
			this.canvas.width / maxSide,
			this.canvas.height / maxSide
		]);
	},

	initShaders: function() {
		var vertexShader = [
			'attribute vec2 vertex;',
			'varying vec2 coord;',
			'void main() {',
				'coord = vertex * 0.5 + 0.5;',
				'gl_Position = vec4(vertex, 0.0, 1.0);',
			'}'
		].join('\n');

		// 环形高度：在半径 radius 处是一圈波峰，内侧跟一个较浅的波谷（像真实水波的一峰一谷）。
		// 所有长度都按贴图空间的最长边归一化，与 drop() 的坐标约定一致。
		this.dropProgram = createProgram(vertexShader, [
			'precision highp float;',

			'const float PI = 3.141592653589793;',
			'uniform sampler2D texture;',
			'uniform vec2 center;',
			'uniform float radius;',
			'uniform float width;',
			'uniform float strength;',

			'varying vec2 coord;',

			'void main() {',
				'vec4 info = texture2D(texture, coord);',
				'float d = length(center * 0.5 + 0.5 - coord);',

				'float crest = max(0.0, 1.0 - abs(d - radius) / width);',
				'crest = 0.5 - cos(crest * PI) * 0.5;',
				'float trough = max(0.0, 1.0 - abs(d - (radius - width * 1.3)) / width);',
				'trough = 0.5 - cos(trough * PI) * 0.5;',

				'info.r += (crest - trough * 0.55) * strength;',
				'gl_FragColor = info;',
			'}'
		].join('\n'));

		this.updateProgram = createProgram(vertexShader, [
			'precision highp float;',

			'uniform sampler2D texture;',
			'uniform vec2 delta;',

			'varying vec2 coord;',

			'void main() {',
				'vec4 info = texture2D(texture, coord);',

				'vec2 dx = vec2(delta.x, 0.0);',
				'vec2 dy = vec2(0.0, delta.y);',

				'float average = (',
					'texture2D(texture, coord - dx).r +',
					'texture2D(texture, coord - dy).r +',
					'texture2D(texture, coord + dx).r +',
					'texture2D(texture, coord + dy).r',
				') * 0.25;',

				'info.g += (average - info.r) * 2.0;',
				'info.g *= 0.985;',
				'info.r += info.g;',

				'gl_FragColor = info;',
			'}'
		].join('\n'));
		gl.uniform2fv(this.updateProgram.locations.delta, this.textureDelta);

		this.renderProgram = createProgram([
			'precision highp float;',

			'attribute vec2 vertex;',
			'uniform vec2 topLeft;',
			'uniform vec2 bottomRight;',
			'uniform vec2 containerRatio;',
			'varying vec2 ripplesCoord;',
			'varying vec2 backgroundCoord;',
			'void main() {',
				'backgroundCoord = mix(topLeft, bottomRight, vertex * 0.5 + 0.5);',
				'backgroundCoord.y = 1.0 - backgroundCoord.y;',
				'ripplesCoord = vec2(vertex.x, -vertex.y) * containerRatio * 0.5 + 0.5;',
				'gl_Position = vec4(vertex.x, -vertex.y, 0.0, 1.0);',
			'}'
		].join('\n'), [
			'precision highp float;',

			'uniform sampler2D samplerBackground;',
			'uniform sampler2D samplerRipples;',
			'uniform vec2 delta;',

			'uniform float perturbance;',
			'varying vec2 ripplesCoord;',
			'varying vec2 backgroundCoord;',

			'void main() {',
				'float height = texture2D(samplerRipples, ripplesCoord).r;',
				'float heightX = texture2D(samplerRipples, vec2(ripplesCoord.x + delta.x, ripplesCoord.y)).r;',
				'float heightY = texture2D(samplerRipples, vec2(ripplesCoord.x, ripplesCoord.y + delta.y)).r;',
				'float gx = heightX - height;',
				'float gy = heightY - height;',
				'vec3 dx = vec3(delta.x, gx, 0.0);',
				'vec3 dy = vec3(0.0, gy, delta.y);',
				'vec2 offset = -normalize(cross(dy, dx)).xz;',
				'float specular = pow(max(0.0, dot(offset, normalize(vec2(-0.6, 1.0)))), 4.0);',

				// 坡度 = 相邻纹理格的高度差，归一化到「每格」后与分辨率无关。
				// 纯折射（原实现）只在背景存在高频细节处产生可见差异：位移方向被 normalize
				// 成单位向量、幅度恒为 perturbance，落在纯色/深色区域时像素差为 0，
				// 表现为「点了没反应」。这里补一层随坡度增强的镜面提亮，让波峰在纯色区域也可见。
				'float slope = length(vec2(gx, gy)) / delta.x;',
				'float crest = 1.0 - exp(-slope * 0.28);',

				'vec3 color = texture2D(samplerBackground, backgroundCoord + offset * perturbance).rgb;',
				'color += specular * (0.30 + 0.70 * crest) + vec3(0.40, 0.55, 0.70) * crest * 0.55;',
				'gl_FragColor = vec4(color, 1.0);',
			'}'
		].join('\n'));
		gl.uniform2fv(this.renderProgram.locations.delta, this.textureDelta);
	},

	initTexture: function() {
		this.backgroundTexture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, this.backgroundTexture);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	},

	setTransparentTexture: function() {
		gl.bindTexture(gl.TEXTURE_2D, this.backgroundTexture);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, transparentPixels);
	},

	hideCssBackground: function() {

		// Check whether we're changing inline CSS or overriding a global CSS rule.
		// 原库写作 this.element[0]（jQuery 集合），原生 DOM 下为 undefined 会抛错，已修正。
		var inlineCss = this.element.style.backgroundImage;

		if (inlineCss == 'none') {
			return;
		}

		this.originalInlineCss = inlineCss;

		this.originalCssBackgroundImage = this.element.style.backgroundImage;
		this.element.style.backgroundImage = 'none';
	},

	restoreCssBackground: function() {

		// Restore background by either changing the inline CSS rule to what it was, or
		// simply remove the inline CSS rule if it never was inlined.
		this.element.style.backgroundImage = this.originalInlineCss || '';
	},

	dropAtPointer: function(pointer, radius, strength) {
		var borderLeft = parseInt(this.element.style.borderLeftWidth) || 0,
				borderTop = parseInt(this.element.style.borderTopWidth) || 0;

		var elementOffset = (() => {
			var rect = this.element.getBoundingClientRect();

 			return {
                top: rect.top + window.scrollY,
                left: rect.left + window.scrollX,
            };
		})();

		this.drop(
			pointer.pageX - elementOffset.left - borderLeft,
			pointer.pageY - elementOffset.top - borderTop,
			radius,
			strength
		);
	},

	/**
	 *  Public methods
	 */
	// 往高度场里画一个环（radius / width 单位 px）
	drop: function(x, y, radius, width, strength) {
		gl = this.context;

		var rect = this.element.getBoundingClientRect();
		var elWidth = rect.width;
		var elHeight = rect.height;
		var longestSide = Math.max(elWidth, elHeight);

		var dropPosition = new Float32Array([
			(2 * x - elWidth) / longestSide,
			(elHeight - 2 * y) / longestSide
		]);

		gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffers[this.bufferWriteIndex]);
		bindTexture(this.textures[this.bufferReadIndex]);

		gl.useProgram(this.dropProgram.id);
		gl.uniform2fv(this.dropProgram.locations.center, dropPosition);
		gl.uniform1f(this.dropProgram.locations.radius, radius / longestSide);
		gl.uniform1f(this.dropProgram.locations.width, width / longestSide);
		gl.uniform1f(this.dropProgram.locations.strength, strength);

		this.drawQuad();
		this.swapBufferIndices();
	},

	// 每帧：清空高度场，再把所有存活的水波按当前半径 / 振幅画一遍
	simulate: function(now) {
		var s = this.swipe, list = this.ripples;
		var rect = this.element.getBoundingClientRect();

		gl.viewport(0, 0, this.resolution, this.resolution);
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffers[this.bufferReadIndex]);
		gl.clear(gl.COLOR_BUFFER_BIT);

		var w = 0;
		for (var i = 0; i < list.length; i++) {
			var r = list[i];
			var p = (now - r.born) / s.lifetime;
			if (p >= 1) continue;
			list[w++] = r;
			if (p < 0) p = 0;
			var e = 1 - Math.pow(1 - p, 3);                    // ease-out：先快后慢，到 maxR 封顶
			var radius = 3 + (r.maxR - 3) * e;
			var amp = r.amp * Math.pow(1 - p, 1.5);            // 逐渐变弱直至消失
			this.drop(r.x - rect.left, r.y - rect.top, radius, s.ringWidth, amp);
		}
		list.length = w;
	},

	updateSize: function() {

		var rect = this.element.getBoundingClientRect();

		var newWidth = rect.width,
				newHeight = rect.height;

		if (newWidth != this.canvas.width || newHeight != this.canvas.height) {
			this.canvas.width = newWidth;
			this.canvas.height = newHeight;
			this.idleDrawn = false;
		}
	},

	destroy: function() {

		// TODO: use more effecient method to remove event listeners (with `removeEventListener`)
		// remove event listeners:
		var old_element = this.element;
		var new_element = old_element.cloneNode(true);
		old_element.parentNode.replaceChild(new_element, old_element);

		new_element.remove();

		this.canvas.remove();

		this.restoreCssBackground();

		this.destroyed = true;
	},

	// 釋放：移除事件、畫布與 WebGL 資源，並還原元素的 CSS 背景（不會動到元素本身）
	dispose: function() {
		if (this.destroyed) return;
		this.destroyed = true;
		var h = this._h || [];
		for (var i = 0; i < h.length; i++) h[i][0].removeEventListener(h[i][1], h[i][2]);
		window.removeEventListener('resize', this.updateSize);
		this.restoreCssBackground();
		this.element.classList.remove('webgl-ripples');
		try {
			var ext = this.context && this.context.getExtension('WEBGL_lose_context');
			if (ext) ext.loseContext();
		} catch (e) {}
		this.canvas.remove();
	},

	show: function() {
		this.visible = true;
		this.idleDrawn = false;

		// 原库调用 this.canvas.show()（jQuery），原生 DOM 下不存在，已改为标准样式操作。
		this.canvas.style.display = '';
		this.hideCssBackground();
	},

	hide: function() {
		this.visible = false;

		this.canvas.style.display = 'none';
		this.restoreCssBackground();
	},

	pause: function() {
		this.running = false;
	},

	play: function() {
		this.running = true;
	},

	set: function(property, value) {
		switch (property) {
			case 'dropRadius':
			case 'perturbance':
			case 'interactive':
			case 'crossOrigin':
				this[property] = value;
				break;
			case 'maxRadius': case 'lifetime': case 'ringWidth': case 'strength':
			case 'maxSpacing': case 'minSpacing': case 'fastSpeed': case 'maxRipples':
				this.swipe[property] = value;
				break;
			case 'imageUrl':
				this.imageUrl = value;
				this.loadImage();
				break;
		}
	}
};

Ripples.supported = !!config;
window.Ripples = Ripples;

})));
