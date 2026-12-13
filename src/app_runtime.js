(function () {
  "use strict";

  var ASSETS = __BM_ASSETS_JSON__;
  var FRAG_SRC = __BM_FRAG_SRC__;
  var VERT_SRC = "#version 300 es\nprecision highp float;\nconst vec2 POS[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));\nvoid main(){ gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0); }\n";

  var PETS = [
    { id: 0, slug: "cat", tier: "free", en: "Cream Cat", zh: "奶油团子猫", shortEn: "Cat", shortZh: "奶油猫", traitEn: "Soft cream coat · toasted tabby stripes", traitZh: "暖白奶油毛 · 软萌粉爪", preset: { hw: 7, prop: 1, kb: 0, muyu: 1 } },
    { id: 1, slug: "bunny", tier: "free", en: "Sakura Bunny", zh: "草莓长耳兔", shortEn: "Bunny", shortZh: "草莓兔", traitEn: "Asymmetric floppy ear · pastel blush", traitZh: "草莓牛奶耳 · 甜妹治愈系", preset: { hw: 10, prop: 8, kb: 1, muyu: 2 } },
    { id: 2, slug: "puppy", tier: "free", en: "Cinnamon Puppy", zh: "玉桂垂耳狗", shortEn: "Puppy", shortZh: "玉桂狗", traitEn: "Bouncy floppy ears · sky-blue eyes", traitZh: "长耳随手抖 · 天空蓝眼眸", preset: { hw: 1, prop: 8, kb: 0, muyu: 2 } },
    { id: 3, slug: "calico", tier: "free", en: "Milk-Tea Calico", zh: "三花奶盖猫", shortEn: "Calico", shortZh: "三花猫", traitEn: "Caramel & espresso asymmetric patches", traitZh: "焦糖三花斑 · 奶茶少女感", preset: { hw: 11, prop: 8, kb: 0, muyu: 1 } },
    { id: 8, slug: "capybara", tier: "free", en: "Chill Capybara", zh: "佛系卡皮巴拉", shortEn: "Capybara", shortZh: "卡皮巴拉", traitEn: "Zen boxy snout · unbothered king", traitZh: "淡定方鼻 · 情绪稳定之神", preset: { hw: 12, prop: 1, kb: 3, muyu: 1 } },
    { id: 9, slug: "bear", tier: "free", en: "Honey Bear", zh: "焦糖泰迪熊", shortEn: "Bear", shortZh: "泰迪熊", traitEn: "Plush round ears · honey muzzle", traitZh: "绒感圆熊耳 · 焦糖奶油吻", preset: { hw: 2, prop: 1, kb: 0, muyu: 1 } },
    { id: 14, slug: "koala", tier: "free", en: "Cozy Koala", zh: "桉叶小考拉", shortEn: "Koala", shortZh: "小考拉", traitEn: "Fluffy tufted ears · eucalyptus sprig", traitZh: "毛绒大圆耳 · 丝绒小黑鼻", preset: { hw: 0, prop: 1, kb: 3, muyu: 3 } },
    { id: 4, slug: "shiba", tier: "pro", en: "Shiba Inu", zh: "元气赤柴", shortEn: "Shiba", shortZh: "元气柴", traitEn: "Cheerful smile · warm oak desk", traitZh: "元气微笑脸 · 暖木桌搭", preset: { hw: 2, prop: 1, kb: 0, muyu: 4 } },
    { id: 5, slug: "panda", tier: "pro", en: "Matcha Panda", zh: "团团大熊猫", shortEn: "Panda", shortZh: "大熊猫", traitEn: "Velvet dark ears · matcha vibes", traitZh: "圆耳熊猫眼 · 抹茶清新风", preset: { hw: 0, prop: 8, kb: 3, muyu: 3 } },
    { id: 6, slug: "fox", tier: "pro", en: "Sakura Fox", zh: "樱花小狐狸", shortEn: "Fox", shortZh: "樱花狐", traitEn: "Peach blossom tips · amethyst eyes", traitZh: "樱粉白耳尖 · 紫晶星眸", preset: { hw: 10, prop: 8, kb: 1, muyu: 2 } },
    { id: 7, slug: "cyberbot", tier: "pro", en: "Dream Bot", zh: "星梦小机甲", shortEn: "Bot", shortZh: "小机甲", traitEn: "Pearl visor · glowing neon antenna", traitZh: "星梦荧光屏 · 赛博机甲感", preset: { hw: 3, prop: 5, kb: 4, muyu: 4 } },
    { id: 10, slug: "redpanda", tier: "pro", en: "Red Panda", zh: "焦糖小熊猫", shortEn: "Red Panda", shortZh: "小熊猫", traitEn: "White-rimmed ears · cinnamon stripes", traitZh: "白边尖圆耳 · 软萌泪痕斑", preset: { hw: 12, prop: 1, kb: 0, muyu: 1 } },
    { id: 11, slug: "penguin", tier: "pro", en: "Snow Penguin", zh: "雪糕小企鹅", shortEn: "Penguin", shortZh: "小企鹅", traitEn: "Heart snow mask · golden beak", traitZh: "心形雪白脸 · 暖橘小尖嘴", preset: { hw: 2, prop: 1, kb: 0, muyu: 3 } },
    { id: 12, slug: "lamb", tier: "pro", en: "Cloud Lamb", zh: "云朵小绵羊", shortEn: "Lamb", shortZh: "小绵羊", traitEn: "Marshmallow wool halo · pastel ears", traitZh: "棉花糖卷毛顶 · 温柔软绵绵", preset: { hw: 1, prop: 8, kb: 1, muyu: 2 } },
    { id: 13, slug: "unicorn", tier: "pro", en: "Starlight Unicorn", zh: "星梦独角兽", shortEn: "Unicorn", shortZh: "独角兽", traitEn: "Spiral gold horn · pastel mane", traitZh: "螺旋鎏金角 · 梦幻紫粉鬃", preset: { hw: 0, prop: 8, kb: 2, muyu: 2 } },
    { id: 15, slug: "axolotl", tier: "pro", en: "Kawaii Axolotl", zh: "粉萌六角恐龙", shortEn: "Axolotl", shortZh: "六角恐龙", traitEn: "Feathery coral gills · bubbly smile", traitZh: "珊瑚羽状鳃 · 治愈甜甜笑", preset: { hw: 10, prop: 8, kb: 1, muyu: 2 } }
  ];

  var PET_BY_ID = {};
  for (var pi = 0; pi < PETS.length; pi++) PET_BY_ID[PETS[pi].id] = PETS[pi];

  var MUYU_MAP = {
    wood: { id: 1, en: "Classic Sandwood", zh: "禅意檀木", popupEn: "Karma +1", popupZh: "功德 +1", timbreEn: "Warm hollow woodblock", timbreZh: "沉稳空腔木鱼声", charId: 8 },
    rose: { id: 2, en: "Rose Quartz", zh: "粉晶桃花", popupEn: "Luck +1", popupZh: "好运 +1", timbreEn: "Airy crystal chime", timbreZh: "空灵粉晶风铃声", charId: 15 },
    jade: { id: 3, en: "Imperial Jade", zh: "翡翠转运", popupEn: "Bug -1", popupZh: "Bug -1", timbreEn: "Clear jade resonance", timbreZh: "清越帝王玉磬声", charId: 5 },
    gold: { id: 4, en: "24K Cyber Gold", zh: "24K 招财金", popupEn: "Wealth +1", popupZh: "暴富 +1", timbreEn: "Golden temple bell", timbreZh: "鎏金古寺禅钟声", charId: 13 }
  };

  var CODE_TO_KEY_IDX = {
    Escape: 0, Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Digit5: 5, Digit6: 6, Digit7: 7, Digit8: 8, Digit9: 9, Digit0: 10, Minus: 11, Equal: 12, Backspace: 13,
    Tab: 14, KeyQ: 15, KeyW: 16, KeyE: 17, KeyR: 18, KeyT: 19, KeyY: 20, KeyU: 21, KeyI: 22, KeyO: 23, KeyP: 24, BracketLeft: 25, BracketRight: 26, Backslash: 27,
    CapsLock: 28, KeyA: 29, KeyS: 30, KeyD: 31, KeyF: 32, KeyG: 33, KeyH: 34, KeyJ: 35, KeyK: 36, KeyL: 37, Semicolon: 38, Quote: 39, Enter: 40,
    ShiftLeft: 41, KeyZ: 42, KeyX: 43, KeyC: 44, KeyV: 45, KeyB: 46, KeyN: 47, KeyM: 48, Comma: 49, Period: 50, Slash: 51, ShiftRight: 52,
    ControlLeft: 53, AltLeft: 54, MetaLeft: 55, Space: 56, MetaRight: 57, AltRight: 58, ArrowDown: 59, ArrowRight: 60
  };

  function keyboardKeyLocalXZ(keyIdx) {
    var UNIT_X = 0.094, UNIT_Z = 0.102, X0 = -7.5 * UNIT_X, Z0 = -2.5 * UNIT_Z;
    var row = 2, uCenter = 6.25;
    if (keyIdx <= 12) { row = 0; uCenter = keyIdx + 0.5; }
    else if (keyIdx === 13) { row = 0; uCenter = 14.0; }
    else if (keyIdx === 14) { row = 1; uCenter = 0.75; }
    else if (keyIdx <= 26) { row = 1; uCenter = 1.5 + (keyIdx - 15) + 0.5; }
    else if (keyIdx === 27) { row = 1; uCenter = 14.25; }
    else if (keyIdx === 28) { row = 2; uCenter = 0.875; }
    else if (keyIdx <= 39) { row = 2; uCenter = 1.75 + (keyIdx - 29) + 0.5; }
    else if (keyIdx === 40) { row = 2; uCenter = 13.875; }
    else if (keyIdx === 41) { row = 3; uCenter = 1.125; }
    else if (keyIdx <= 51) { row = 3; uCenter = 2.25 + (keyIdx - 42) + 0.5; }
    else if (keyIdx === 52) { row = 3; uCenter = 13.625; }
    else if (keyIdx === 53) { row = 4; uCenter = 0.625; }
    else if (keyIdx === 54) { row = 4; uCenter = 1.875; }
    else if (keyIdx === 55) { row = 4; uCenter = 3.125; }
    else if (keyIdx === 56) { row = 4; uCenter = 6.875; }
    else if (keyIdx === 57) { row = 4; uCenter = 10.625; }
    else if (keyIdx === 58) { row = 4; uCenter = 11.875; }
    else if (keyIdx === 59) { row = 4; uCenter = 13.125; }
    else { row = 4; uCenter = 14.375; }
    return [X0 + uCenter * UNIT_X, Z0 + (row + 0.5) * UNIT_Z];
  }

  // --- Authentic BoopMate Audio + Procedural WebAudio Synth ---
  var audioCtx = null;
  var audioBuffers = {};
  var audioLoading = false;
  var kalimbaStep = 0;

  function ensureAudio() {
    if (typeof window === "undefined") return null;
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === "suspended") {
      try { audioCtx.resume(); } catch (_) {}
    }
    if (!audioLoading) {
      audioLoading = true;
      var files = {
        thock0: ASSETS.sfx_thock0,
        thock1: ASSETS.sfx_thock1,
        kalimba: ASSETS.sfx_kalimba,
        muyu_gold: ASSETS.sfx_muyu_gold,
        purr: ASSETS.sfx_purr,
        chirp: ASSETS.sfx_chirp
      };
      Object.keys(files).forEach(function (k) {
        if (!files[k]) return;
        fetch(files[k]).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (buf) {
          if (!buf || !audioCtx) return;
          audioCtx.decodeAudioData(buf.slice(0), function (decoded) { audioBuffers[k] = decoded; }, function () {});
        }).catch(function () {});
      });
    }
    return audioCtx;
  }

  function playSample(key, gainVal, rate) {
    var ctx = ensureAudio();
    if (!ctx || !audioBuffers[key]) return false;
    var src = ctx.createBufferSource();
    src.buffer = audioBuffers[key];
    src.playbackRate.value = rate || 1.0;
    var g = ctx.createGain();
    g.gain.value = gainVal || 0.45;
    src.connect(g);
    g.connect(ctx.destination);
    src.start(0);
    return true;
  }

  function playTone(ctx, master, freq, endFreq, decay, amp, type) {
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + decay);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + decay);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + decay + 0.02);
  }

  function playMuyuSound(skin) {
    if (skin === "gold" && playSample("muyu_gold", 0.55, 1.0)) return;
    var ctx = ensureAudio();
    if (!ctx) return;
    var master = ctx.createGain();
    master.gain.setValueAtTime(0.42, ctx.currentTime);
    master.connect(ctx.destination);
    if (skin === "wood") {
      playTone(ctx, master, 385, 355, 0.17, 0.72, "sine");
      playTone(ctx, master, 730, 710, 0.09, 0.30, "sine");
      playTone(ctx, master, 165, 130, 0.06, 0.25, "sine");
    } else if (skin === "rose") {
      playTone(ctx, master, 420, 412, 0.16, 0.45, "sine");
      playTone(ctx, master, 523.25, 523.25, 0.32, 0.44, "sine");
      playTone(ctx, master, 1046.5, 1046.5, 0.20, 0.20, "sine");
    } else if (skin === "jade") {
      playTone(ctx, master, 440, 438, 0.26, 0.52, "sine");
      playTone(ctx, master, 659.25, 659.25, 0.19, 0.32, "sine");
      playTone(ctx, master, 1318.5, 1318.5, 0.10, 0.15, "sine");
    } else {
      playTone(ctx, master, 392, 390, 0.34, 0.54, "sine");
      playTone(ctx, master, 784, 784, 0.24, 0.28, "sine");
      playTone(ctx, master, 1174.66, 1174.66, 0.16, 0.16, "sine");
    }
  }

  function playPetBoopSound() {
    if (playSample(Math.random() > 0.5 ? "purr" : "chirp", 0.5, 0.98 + Math.random() * 0.06)) return;
    playAsmrSound("bubble");
  }

  function playAsmrSound(pack) {
    if (pack === "creamy") {
      var pick = (kalimbaStep++ % 2 === 0) ? "thock0" : "thock1";
      if (playSample(pick, 0.55, 0.96 + (kalimbaStep % 3) * 0.03)) return;
    }
    if (pack === "kalimba") {
      var ratios = [1.0, 1.122, 1.26, 1.498, 1.682];
      var r = ratios[kalimbaStep++ % ratios.length];
      if (playSample("kalimba", 0.48, r)) return;
    }
    var ctx = ensureAudio();
    if (!ctx) return;
    var master = ctx.createGain();
    master.gain.setValueAtTime(0.36, ctx.currentTime);
    master.connect(ctx.destination);
    if (pack === "creamy") {
      var base = [156, 168, 178][kalimbaStep++ % 3];
      playTone(ctx, master, base + 42, base, 0.065, 0.78, "sine");
      playTone(ctx, master, base * 4.1, base * 3.8, 0.028, 0.20, "triangle");
    } else if (pack === "bubble") {
      var b = [310, 360, 415][kalimbaStep++ % 3];
      playTone(ctx, master, b, b * 2.05, 0.07, 0.65, "sine");
    } else if (pack === "typewriter") {
      var len = Math.floor(ctx.sampleRate * 0.03);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.005));
      var noise = ctx.createBufferSource();
      noise.buffer = buf;
      var gn = ctx.createGain();
      gn.gain.setValueAtTime(0.45, ctx.currentTime);
      noise.connect(gn);
      gn.connect(master);
      noise.start(ctx.currentTime);
      playTone(ctx, master, 1120, 960, 0.045, 0.34, "triangle");
      playTone(ctx, master, 260, 190, 0.035, 0.26, "sine");
    } else if (pack === "kalimba") {
      var notes = [523.25, 587.33, 659.25, 783.99, 880.0];
      var f = notes[kalimbaStep++ % notes.length];
      playTone(ctx, master, f, f, 0.28, 0.60, "sine");
      playTone(ctx, master, f * 2, f * 2, 0.12, 0.18, "sine");
    } else {
      playMuyuSound("wood");
    }
  }

  // --- Real-Time 16-Pet WebGL2 GPU Renderer ---
  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error("WebGL2 shader error:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createPet3DStage(canvas, opts) {
    var state = {
      character: opts.character || 0,
      headwearId: opts.headwearId || 0,
      deskPropId: opts.deskPropId !== undefined ? opts.deskPropId : 1,
      furTheme: opts.furTheme || 0,
      kbTheme: opts.kbTheme || 0,
      deskTheme: opts.deskTheme || 0,
      muyuSkin: opts.muyuSkin || 0,
      fever: !!opts.fever,
      ambientDemo: !!opts.ambientDemo,
      turntable: !!opts.turntable
    };

    var anim = {
      targetLookX: 0.12, targetLookY: 0.05, smoothLookX: 0.12, smoothLookY: 0.05,
      mouseLeft: 0, mouseRight: 0, keyPress: 0, lastKeyIdx: 32,
      keyTargetXZ: keyboardKeyLocalXZ(32), smoothKeyXZ: keyboardKeyLocalXZ(32),
      keysLo: 0, keysHi: 0, smoothFever: 0, patEnergy: 0, muyuHit: 0,
      turnAngle: 0, targetTurn: 0, dragging: false, dragMoved: false, dragStartX: 0, dragStartTurn: 0,
      trickId: 0, trickPhase: 0, lastUserInputAt: 0
    };

    var gl = null;
    try {
      gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    } catch (_) { gl = null; }

    var fallbackImg = opts.fallbackEl || null;
    if (!gl) {
      if (fallbackImg) fallbackImg.hidden = false;
      canvas.hidden = true;
      return {
        setState: function (patch) { Object.assign(state, patch); if (fallbackImg && patch.fallbackSrc) fallbackImg.src = patch.fallbackSrc; },
        pressKey: function () {}, clickMouse: function () {}, pat: function () {}, strikeMuyu: function () {}, triggerTrick: function () {}, resetOrbit: function () {}
      };
    }

    var vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    var prog = (vs && fs) ? gl.createProgram() : null;
    if (!prog) {
      if (fallbackImg) fallbackImg.hidden = false;
      canvas.hidden = true;
      return { setState: function () {}, pressKey: function () {}, clickMouse: function () {}, pat: function () {}, strikeMuyu: function () {}, triggerTrick: function () {}, resetOrbit: function () {} };
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("WebGL2 link error:", gl.getProgramInfoLog(prog));
      if (fallbackImg) fallbackImg.hidden = false;
      canvas.hidden = true;
      return { setState: function () {}, pressKey: function () {}, clickMouse: function () {}, pat: function () {}, strikeMuyu: function () {}, triggerTrick: function () {}, resetOrbit: function () {} };
    }

    var vao = gl.createVertexArray();
    var loc = {};
    ["u_resolution","u_time","u_fever","u_look_xy","u_mouse_left","u_mouse_right","u_key_target_xz","u_key_press","u_last_key_idx","u_keys_lo","u_keys_hi","u_character","u_headwear_id","u_desk_prop_id","u_fur_theme","u_kb_theme","u_desk_theme","u_pat_energy","u_muyu_skin","u_muyu_hit","u_turn_angle","u_trick_id","u_trick_phase"].forEach(function (u) {
      loc[u] = gl.getUniformLocation(prog, u);
    });

    function onPointerMove(e) {
      if (anim.dragging) {
        var dx = e.clientX - anim.dragStartX;
        if (Math.abs(dx) > 5) anim.dragMoved = true;
        anim.targetTurn = anim.dragStartTurn + dx * 0.011;
        return;
      }
      var rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      var cx = rect.left + rect.width * 0.5;
      var cy = rect.top + rect.height * 0.5;
      anim.targetLookX = Math.max(-1, Math.min(1, (e.clientX - cx) / 380));
      anim.targetLookY = Math.max(-1, Math.min(1, -(e.clientY - cy) / 280));
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    canvas.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      anim.dragging = true;
      anim.dragMoved = false;
      anim.dragStartX = e.clientX;
      anim.dragStartTurn = anim.targetTurn;
    });
    window.addEventListener("pointerup", function () { anim.dragging = false; });

    canvas.addEventListener("click", function (e) {
      if (anim.dragMoved) return;
      var rect = canvas.getBoundingClientRect();
      var rx = (e.clientX - rect.left) / rect.width;
      var ry = (e.clientY - rect.top) / rect.height;
      anim.lastUserInputAt = performance.now();
      if (state.muyuSkin > 0 && rx > 0.68 && ry > 0.44) {
        anim.muyuHit = 1.0;
        if (opts.onMuyuTap) opts.onMuyuTap();
      } else if (rx < 0.34 && ry > 0.56) {
        anim.mouseLeft = 1.0;
        if (opts.onMouseClick) opts.onMouseClick("left");
      } else if (rx >= 0.34 && rx <= 0.68 && ry > 0.60) {
        var keys = [16, 17, 29, 30, 31, 32, 35, 56, 40];
        var chosen = keys[Math.floor(Math.random() * keys.length)];
        anim.lastKeyIdx = chosen;
        anim.keyTargetXZ = keyboardKeyLocalXZ(chosen);
        anim.keyPress = 1.0;
        if (opts.onKeyTap) opts.onKeyTap(chosen);
      } else {
        anim.patEnergy = 1.0;
        if (opts.onPat) opts.onPat();
      }
    });

    canvas.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      anim.mouseRight = 1.0;
      anim.lastUserInputAt = performance.now();
      if (opts.onMouseClick) opts.onMouseClick("right");
    });

    var isVisible = true;
    if (typeof IntersectionObserver !== "undefined") {
      var io = new IntersectionObserver(function (entries) {
        isVisible = entries[0] ? entries[0].isIntersecting : true;
      }, { threshold: 0.05 });
      io.observe(canvas);
    }

    function syncSize() {
      var rect = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      var w = Math.max(120, Math.round(rect.width * dpr));
      var h = Math.max(100, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }
    syncSize();
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(syncSize).observe(canvas);
    } else {
      window.addEventListener("resize", syncSize);
    }

    var DEMO_SEQ = [16, 29, 30, 31, 32, 35, 56, 40, 20, 33];
    var startMs = performance.now();
    var lastMs = startMs;

    function frame(nowMs) {
      window.requestAnimationFrame(frame);
      if (!isVisible) { lastMs = nowMs; return; }
      var dt = Math.max(0.001, Math.min(0.08, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      var elapsed = (nowMs - startMs) / 1000;

      var decay = Math.exp(-dt * 11.5);
      anim.mouseLeft = anim.mouseLeft * decay < 0.005 ? 0 : anim.mouseLeft * decay;
      anim.mouseRight = anim.mouseRight * decay < 0.005 ? 0 : anim.mouseRight * decay;
      anim.keyPress = anim.keyPress * decay < 0.005 ? 0 : anim.keyPress * decay;

      var patDecay = Math.exp(-dt * 1.15);
      anim.patEnergy = anim.patEnergy * patDecay < 0.008 ? 0 : anim.patEnergy * patDecay;

      var muyuDecay = Math.exp(-dt * 6.5);
      anim.muyuHit = anim.muyuHit * muyuDecay < 0.005 ? 0 : anim.muyuHit * muyuDecay;

      if (anim.trickId > 0) {
        var speed = anim.trickId === 2 ? 1.25 : 1.55;
        anim.trickPhase += dt * speed;
        if (anim.trickPhase >= 1.0) { anim.trickPhase = 0; anim.trickId = 0; }
      }

      if (state.turntable && !anim.dragging) {
        anim.targetTurn += dt * 0.85;
      }
      anim.turnAngle += (anim.targetTurn - anim.turnAngle) * (1 - Math.exp(-dt * 10.0));

      var lookLerp = 1 - Math.exp(-dt * 9.0);
      anim.smoothLookX += (anim.targetLookX - anim.smoothLookX) * lookLerp;
      anim.smoothLookY += (anim.targetLookY - anim.smoothLookY) * lookLerp;

      var keyLerp = 1 - Math.exp(-dt * 24.0);
      anim.smoothKeyXZ[0] += (anim.keyTargetXZ[0] - anim.smoothKeyXZ[0]) * keyLerp;
      anim.smoothKeyXZ[1] += (anim.keyTargetXZ[1] - anim.smoothKeyXZ[1]) * keyLerp;

      anim.smoothFever += ((state.fever ? 1.0 : 0.0) - anim.smoothFever) * (1 - Math.exp(-dt * 5.0));

      var outMouseL = anim.mouseLeft;
      var outMouseR = anim.mouseRight;
      var outKeyPress = anim.keyPress;
      var outLastKey = anim.lastKeyIdx;
      var outKeysLo = anim.keysLo;
      var outKeysHi = anim.keysHi;
      var outKeyXZ = [anim.smoothKeyXZ[0], anim.smoothKeyXZ[1]];

      var idleForMs = nowMs - anim.lastUserInputAt;
      if (state.fever && outKeyPress < 0.05 && outMouseL < 0.05) {
        var stepF = Math.floor(elapsed * 7.8) % DEMO_SEQ.length;
        var dKeyF = DEMO_SEQ[stepF];
        var beat = Math.sin(elapsed * 13.5);
        outKeyPress = Math.max(0, beat);
        outMouseL = Math.max(0, -beat) * 0.7;
        if (outKeyPress > 0.25) {
          if (dKeyF < 32) outKeysLo = (outKeysLo | (1 << dKeyF)) >>> 0;
          else outKeysHi = (outKeysHi | (1 << (dKeyF - 32))) >>> 0;
        }
        outLastKey = dKeyF;
        outKeyXZ = keyboardKeyLocalXZ(dKeyF);
      } else if (state.ambientDemo && idleForMs > 2200 && outKeyPress < 0.02) {
        var stepA = Math.floor(elapsed * 2.8) % DEMO_SEQ.length;
        var dKeyA = DEMO_SEQ[stepA];
        var phase = (elapsed * 2.8) % 1.0;
        var tap = phase < 0.36 ? Math.sin((phase / 0.36) * Math.PI) : 0;
        outKeyPress = tap * 0.92;
        outLastKey = dKeyA;
        if (tap > 0.35) {
          if (dKeyA < 32) outKeysLo = (outKeysLo | (1 << dKeyA)) >>> 0;
          else outKeysHi = (outKeysHi | (1 << (dKeyA - 32))) >>> 0;
        }
        anim.keyTargetXZ = keyboardKeyLocalXZ(dKeyA);
        outKeyXZ = [anim.smoothKeyXZ[0], anim.smoothKeyXZ[1]];
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);

      gl.uniform2f(loc.u_resolution, canvas.width, canvas.height);
      gl.uniform1f(loc.u_time, elapsed);
      gl.uniform1f(loc.u_fever, anim.smoothFever);
      gl.uniform2f(loc.u_look_xy, anim.smoothLookX, anim.smoothLookY);
      gl.uniform1f(loc.u_mouse_left, outMouseL);
      gl.uniform1f(loc.u_mouse_right, outMouseR);
      gl.uniform2f(loc.u_key_target_xz, outKeyXZ[0], outKeyXZ[1]);
      gl.uniform1f(loc.u_key_press, outKeyPress);
      gl.uniform1ui(loc.u_last_key_idx, outLastKey >>> 0);
      gl.uniform1ui(loc.u_keys_lo, outKeysLo >>> 0);
      gl.uniform1ui(loc.u_keys_hi, outKeysHi >>> 0);
      gl.uniform1ui(loc.u_character, Math.max(0, Math.min(15, state.character)) >>> 0);
      gl.uniform1ui(loc.u_headwear_id, state.headwearId >>> 0);
      gl.uniform1ui(loc.u_desk_prop_id, state.deskPropId >>> 0);
      gl.uniform1ui(loc.u_fur_theme, state.furTheme >>> 0);
      gl.uniform1ui(loc.u_kb_theme, state.kbTheme >>> 0);
      gl.uniform1ui(loc.u_desk_theme, state.deskTheme >>> 0);
      gl.uniform1f(loc.u_pat_energy, anim.patEnergy);
      gl.uniform1ui(loc.u_muyu_skin, state.muyuSkin >>> 0);
      gl.uniform1f(loc.u_muyu_hit, anim.muyuHit);
      gl.uniform1f(loc.u_turn_angle, anim.turnAngle);
      gl.uniform1ui(loc.u_trick_id, anim.trickId >>> 0);
      gl.uniform1f(loc.u_trick_phase, anim.trickPhase);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    window.requestAnimationFrame(frame);

    return {
      setState: function (patch) { Object.assign(state, patch); },
      pressKey: function (keyIdx) {
        var idx = Math.max(0, Math.min(60, keyIdx));
        anim.lastKeyIdx = idx;
        anim.keyTargetXZ = keyboardKeyLocalXZ(idx);
        anim.keyPress = 1.0;
        anim.lastUserInputAt = performance.now();
        if (idx < 32) anim.keysLo = (anim.keysLo | (1 << idx)) >>> 0;
        else anim.keysHi = (anim.keysHi | (1 << (idx - 32))) >>> 0;
        window.setTimeout(function () {
          if (idx < 32) anim.keysLo = (anim.keysLo & ~(1 << idx)) >>> 0;
          else anim.keysHi = (anim.keysHi & ~(1 << (idx - 32))) >>> 0;
        }, 145);
      },
      clickMouse: function (side) {
        anim.lastUserInputAt = performance.now();
        if (side === "right") anim.mouseRight = 1.0;
        else anim.mouseLeft = 1.0;
      },
      pat: function () { anim.patEnergy = 1.0; anim.lastUserInputAt = performance.now(); },
      strikeMuyu: function () { anim.muyuHit = 1.0; anim.lastUserInputAt = performance.now(); },
      triggerTrick: function (id) { anim.trickId = id; anim.trickPhase = 0.001; anim.lastUserInputAt = performance.now(); },
      resetOrbit: function () { anim.targetTurn = 0; state.turntable = false; }
    };
  }

  // --- Bilingual EN / ZH Switcher ---
  var currentLang = "en";
  try {
    if (localStorage.getItem("bm_lang") === "zh") currentLang = "zh";
  } catch (_) {}

  var I18N_ZH = {
    "nav.studio": "在线 3D 体验",
    "nav.cast": "16 款 3D 角色",
    "nav.ritual": "木鱼与键音",
    "nav.pricing": "定价与 Pro",
    "nav.download": "下载 Mac 版",
    "nav.license": "激活码 / 订单",
    "nav.cta": "免费下载 Mac 版",
    "footer.copy": "macOS 原生 Apple Metal 3D 桌伴 · 100% 本地隐私运行",
    "footer.account": "账号与激活码",
    "footer.privacy": "隐私政策",
    "footer.terms": "服务条款",
    "footer.refund": "退款政策",
    "footer.contact": "联系我们",
    "hero.eyebrow": "MACOS 12+ · APPLE METAL 3D",
    "hero.title": "你的 3D 桌面搭子，听得懂每一次敲击",
    "hero.sub": "16 款原生 Metal 3D 角色、61 键机械键盘同步、3D 功德木鱼、ASMR 键音与 AI 一句话造宠，低功耗常驻桌面。",
    "hero.cta.download": "免费下载 Mac 版 (v2.4.1)",
    "hero.cta.studio": "在线试玩 3D 效果",
    "studio.title": "打开网页就能直接试玩：实时 WebGL2 3D 桌面沙盒",
    "studio.sub": "非静态视频，下方直接运行与 macOS 同源的 3D 光线步进引擎。移动鼠标看眼神跟随、直接敲你的真键盘、拖拽 360° 旋转、点木鱼积功德，或用 AI 一句话实时换装。",
    "cast.title": "16 款原生 Metal 3D 精雕角色，点一下直接进沙盒试玩",
    "cast.sub": "从淡定卡皮巴拉、粉萌六角恐龙到星梦独角兽，免费版内置 7 款高人气角色，Pro 解锁全 16 款与 360° 展台。",
    "ritual.title": "3D 功德木鱼、ASMR 键音与 16:9 实机宣传片",
    "ritual.sub": "点击下方 3D 木鱼即可挥槌试听不同材质音色，右侧可直接试听 5 套本地键盘音效，下方播放真实 Apple Metal 渲染宣传片。",
    "bento.title": "不止软萌，专为 macOS 专注工作流打磨",
    "bento.sub": "纯 Rust + GPUI + Apple Metal 原生低功耗架构，零按键上传，会议自动隐身，MacBook 刘海一键挂靠。",
    "reports.title": "6 款高清成长战报 + 多语言实时预览",
    "reports.sub": "自动汇总今日敲击数、峰值手速、木鱼功德与最常陪伴的 Mac 应用，一键导出 1200×760 高清 PNG。",
    "faq.title": "常见问题解答"
  };
  var I18N_EN = {};

  function applyLang(lang) {
    currentLang = lang;
    try { localStorage.setItem("bm_lang", lang); } catch (_) {}
    var btn = document.getElementById("bm-lang-toggle");
    if (btn) btn.textContent = lang === "zh" ? "EN" : "中文";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-i18n");
      if (!(k in I18N_EN)) I18N_EN[k] = el.textContent;
      el.textContent = (lang === "zh" && I18N_ZH[k]) ? I18N_ZH[k] : I18N_EN[k];
    });
    document.dispatchEvent(new CustomEvent("bm:lang", { detail: lang }));
  }

  // --- License Key Generator (matches BoopMate app validate_pro_license_key checksum % 7 == 0) ---
  function generateBoopLicenseKey(seedStr, tierCode) {
    var code = (tierCode === "MON" || tierCode === "LIFE") ? tierCode : "PRO";
    var alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var h1 = 2166136261 >>> 0;
    var h2 = 16777619 >>> 0;
    var input = "BOOPMATE:" + code + ":" + String(seedStr || "");
    for (var i = 0; i < input.length; i++) {
      var c = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
      h2 = Math.imul(h2 ^ (c + i * 31), 2246822519) >>> 0;
    }
    var chars = [];
    for (var j = 0; j < 7; j++) {
      var v = (j < 4 ? (h1 >>> (j * 7)) : (h2 >>> ((j - 4) * 7))) ^ (h2 >>> (j * 3));
      chars.push(alphabet[(v >>> 0) % alphabet.length]);
    }
    var sum7 = 0;
    for (var k = 0; k < 7; k++) sum7 += chars[k].charCodeAt(0);
    // Pick 8th alphanumeric char so total ASCII sum % 7 === 0
    var checkChar = "A";
    for (var m = 0; m < alphabet.length; m++) {
      var ch = alphabet[m];
      if ((sum7 + ch.charCodeAt(0)) % 7 === 0) {
        checkChar = ch;
        break;
      }
    }
    chars.push(checkChar);
    return "BOOP-" + code + "-" + chars.slice(0, 4).join("") + "-" + chars.slice(4, 8).join("");
  }

  function tierCodeForProduct(productKey) {
    var s = String(productKey || "").toLowerCase();
    if (s.indexOf("life") >= 0) return "LIFE";
    if (s.indexOf("mon") >= 0) return "MON";
    return "PRO";
  }

  function tierLabelForCode(code) {
    if (code === "LIFE") return currentLang === "zh" ? "BoopMate Pro 永久买断" : "BoopMate Pro Lifetime";
    if (code === "MON") return currentLang === "zh" ? "BoopMate Pro 月度版" : "BoopMate Pro Monthly";
    return currentLang === "zh" ? "BoopMate Pro 年度版" : "BoopMate Pro Yearly";
  }

  function renderLicenseCard(container, items) {
    if (!container) return;
    if (!items || items.length === 0) {
      container.hidden = true;
      return;
    }
    container.hidden = false;
    container.textContent = "";
    var heading = document.createElement("strong");
    heading.style.fontSize = "16px";
    heading.textContent = currentLang === "zh"
      ? "已验证您的 BoopMate Pro 激活码（请粘贴到 Mac 应用 → Pro 会员中心）"
      : "Your verified BoopMate Pro license key (paste in BoopMate → Pro Membership)";
    container.appendChild(heading);

    items.forEach(function (it) {
      var wrap = document.createElement("div");
      wrap.className = "license-code-row";
      var label = document.createElement("span");
      label.style.fontSize = "13px";
      label.style.fontWeight = "700";
      label.textContent = tierLabelForCode(it.tierCode) + " (" + it.ref + "):";
      var codeEl = document.createElement("code");
      codeEl.className = "license-code";
      codeEl.textContent = it.key;
      var copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn btn-dark btn-sm";
      copyBtn.textContent = currentLang === "zh" ? "复制激活码" : "Copy Key";
      copyBtn.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(it.key);
        }
        copyBtn.textContent = currentLang === "zh" ? "已复制" : "Copied";
        window.setTimeout(function () {
          copyBtn.textContent = currentLang === "zh" ? "复制激活码" : "Copy Key";
        }, 1800);
      });
      wrap.appendChild(label);
      wrap.appendChild(codeEl);
      wrap.appendChild(copyBtn);
      container.appendChild(wrap);
    });
  }

  // --- Home Interactive Sections ---
  var studioController = null;
  var studioSelectPetFn = null;

  function spawnParticle(layer, kind, text) {
    if (!layer) return;
    var el = document.createElement("span");
    el.className = "float-particle" + (kind === "merit" ? " is-merit" : (kind === "fever" ? " is-fever" : ""));
    el.textContent = text;
    var offset = Math.round((Math.random() - 0.5) * 110);
    el.style.marginLeft = offset + "px";
    layer.appendChild(el);
    window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 920);
  }

  function initHeroStage() {
    var canvas = document.getElementById("bm-hero-canvas");
    if (!canvas) return;
    var titleEl = document.getElementById("bm-hero-pet-name");
    var tierEl = document.getElementById("bm-hero-pet-tier");
    var traitEl = document.getElementById("bm-hero-pet-trait");
    var fallbackEl = document.getElementById("bm-hero-fallback");

    var heroPetId = 8; // Chill Capybara default hero showcase!
    var heroStage = createPet3DStage(canvas, {
      character: 8,
      headwearId: 12,
      deskPropId: 1,
      kbTheme: 3,
      muyuSkin: 1,
      ambientDemo: true,
      fallbackEl: fallbackEl,
      onPat: function () { playPetBoopSound(); },
      onMuyuTap: function () { playMuyuSound("wood"); },
      onMouseClick: function () { playAsmrSound("creamy"); },
      onKeyTap: function () { playAsmrSound("creamy"); }
    });

    function selectHeroPet(id) {
      heroPetId = id;
      var pet = PET_BY_ID[id] || PETS[0];
      heroStage.setState({
        character: pet.id,
        headwearId: pet.preset.hw,
        deskPropId: pet.preset.prop,
        kbTheme: pet.preset.kb,
        muyuSkin: pet.preset.muyu,
        fallbackSrc: ASSETS["pet_" + pet.slug]
      });
      if (titleEl) titleEl.textContent = currentLang === "zh" ? pet.zh : pet.en;
      if (traitEl) traitEl.textContent = currentLang === "zh" ? pet.traitZh : pet.traitEn;
      if (tierEl) {
        tierEl.textContent = pet.tier === "free" ? (currentLang === "zh" ? "免费内置" : "Free Included") : "BoopMate Pro";
        tierEl.className = "badge " + (pet.tier === "free" ? "badge-free" : "badge-pro");
      }
      document.querySelectorAll("[data-hero-pet]").forEach(function (btn) {
        btn.classList.toggle("is-active", Number(btn.getAttribute("data-hero-pet")) === id);
      });
    }

    document.querySelectorAll("[data-hero-pet]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectHeroPet(Number(btn.getAttribute("data-hero-pet")));
        playAsmrSound("bubble");
      });
    });

    document.addEventListener("bm:lang", function () { selectHeroPet(heroPetId); });
    selectHeroPet(heroPetId);
  }

  function initDesktopStudio() {
    var canvas = document.getElementById("bm-studio-canvas");
    if (!canvas) return;

    var particlesEl = document.getElementById("bm-studio-particles");
    var overlayEl = document.getElementById("bm-mac-overlay");
    var hudEl = document.getElementById("bm-mac-hud");
    var shieldEl = document.getElementById("bm-meeting-shield");
    var appTagEl = document.getElementById("bm-app-tag");
    var appDotEl = document.getElementById("bm-app-dot");
    var menuAppEl = document.getElementById("bm-menu-app");
    var winTitleEl = document.getElementById("bm-win-title");
    var winCodeEl = document.getElementById("bm-win-code");

    var s = {
      petId: 15, // Kawaii Axolotl
      hw: 10,
      prop: 8,
      fur: 0,
      kb: 1,
      muyuOn: true,
      muyuKey: "rose",
      soundPack: "creamy",
      soundOn: true,
      kbCapture: true,
      notch: false,
      autoHide: true,
      showHud: true,
      turntable: false,
      app: "cursor",
      taps: 1428,
      combo: 0,
      merit: 108,
      fish: 260,
      feverForced: false
    };

    var comboTimer = null;
    var feverTimer = null;

    var APPS = {
      cursor: { name: "Cursor", dot: "#38BDF8", tagEn: "Code · Cursor", tagZh: "编程 · Cursor", lines: ["fn render_metal_pet(pet: u32, keys: u64) {", "  let fever = combo >= 12 || wpm >= 78;", "  raymarch_16_species(pet, fever, keys)", "}"] },
      figma: { name: "Figma", dot: "#C084FC", tagEn: "Design · Figma", tagZh: "设计 · Figma", lines: ["Frame / BoopMate-Studio · 1440 x 900", "Apple Metal ACES Filmic · 60 FPS", "Export @2x Retina PNG · Ready"] },
      spotify: { name: "Spotify", dot: "#34D399", tagEn: "Music · Spotify", tagZh: "听歌 · Spotify", lines: ["Now Playing · Midnight Lo-Fi Beats", "02:14 =========O====== 03:48", "Rhythm Bounce · Soundscape Sync"] },
      zoom: { name: "Zoom", dot: "#FB7185", tagEn: "Meet · Zoom", tagZh: "会议 · Zoom", lines: ["Zoom · Weekly Product Sync (4 people)", "Screen Share Active · Camera On", "BoopMate Privacy Shield Active"] }
    };

    function isHiddenMeeting() { return s.app === "zoom" && s.autoHide; }
    function isFever() { return s.feverForced || s.combo >= 12; }

    function syncStudioStage() {
      var pet = PET_BY_ID[s.petId] || PETS[0];
      studioController.setState({
        character: pet.id,
        headwearId: s.hw,
        deskPropId: s.prop,
        furTheme: s.fur,
        kbTheme: s.kb,
        muyuSkin: s.muyuOn ? MUYU_MAP[s.muyuKey].id : 0,
        fever: isFever(),
        turntable: s.turntable,
        fallbackSrc: ASSETS["pet_" + pet.slug]
      });
      var hidden = isHiddenMeeting();
      if (overlayEl) {
        overlayEl.hidden = hidden;
        overlayEl.classList.toggle("is-notch", s.notch);
        overlayEl.classList.toggle("is-fever", isFever());
      }
      if (shieldEl) shieldEl.hidden = !hidden;
      if (hudEl) {
        hudEl.hidden = !s.showHud;
        hudEl.classList.toggle("is-fever", isFever());
        var wpm = s.combo === 0 ? 0 : Math.min(168, 42 + s.combo * 6);
        hudEl.textContent = s.taps.toLocaleString() + " taps"
          + (s.combo > 0 ? "  x" + s.combo : "")
          + (wpm > 0 ? "  " + wpm + "wpm" : "")
          + (s.muyuOn ? "  M:" + s.merit : "")
          + "  " + s.fish + "F";
      }
      var appMeta = APPS[s.app] || APPS.cursor;
      if (menuAppEl) menuAppEl.textContent = appMeta.name;
      if (winTitleEl) winTitleEl.textContent = appMeta.name;
      if (appTagEl) appTagEl.textContent = currentLang === "zh" ? appMeta.tagZh : appMeta.tagEn;
      if (appDotEl) appDotEl.style.backgroundColor = appMeta.dot;
      if (winCodeEl) {
        winCodeEl.textContent = "";
        appMeta.lines.forEach(function (ln) {
          var d = document.createElement("div");
          d.className = "mac-win-line";
          d.textContent = ln;
          winCodeEl.appendChild(d);
        });
      }
      document.querySelectorAll("[data-studio-pet]").forEach(function (b) {
        b.classList.toggle("is-active", Number(b.getAttribute("data-studio-pet")) === s.petId);
      });
      document.querySelectorAll("[data-studio-hw]").forEach(function (b) {
        b.classList.toggle("is-accent", Number(b.getAttribute("data-studio-hw")) === s.hw);
      });
      document.querySelectorAll("[data-studio-prop]").forEach(function (b) {
        b.classList.toggle("is-active", Number(b.getAttribute("data-studio-prop")) === s.prop);
      });
      document.querySelectorAll("[data-studio-fur]").forEach(function (b) {
        b.classList.toggle("is-active", Number(b.getAttribute("data-studio-fur")) === s.fur);
      });
      document.querySelectorAll("[data-studio-kb]").forEach(function (b) {
        b.classList.toggle("is-active", Number(b.getAttribute("data-studio-kb")) === s.kb);
      });
      document.querySelectorAll("[data-studio-app]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-studio-app") === s.app);
      });
      document.querySelectorAll("[data-studio-muyu]").forEach(function (b) {
        b.classList.toggle("is-accent", b.getAttribute("data-studio-muyu") === s.muyuKey);
      });
      var turnBtn = document.getElementById("bm-btn-turntable");
      if (turnBtn) turnBtn.classList.toggle("is-down", s.turntable);
    }

    function triggerKey(code) {
      var idx = CODE_TO_KEY_IDX[code] !== undefined ? CODE_TO_KEY_IDX[code] : 32;
      studioController.pressKey(idx);
      var keyBtn = document.querySelector('[data-sim-key="' + code + '"]');
      if (keyBtn) {
        keyBtn.classList.add("is-down");
        window.setTimeout(function () { keyBtn.classList.remove("is-down"); }, 135);
      }
      s.taps += 1;
      s.combo += 1;
      if (s.combo % 10 === 0) s.fish += 1;
      if (comboTimer) window.clearTimeout(comboTimer);
      comboTimer = window.setTimeout(function () { s.combo = 0; syncStudioStage(); }, 2400);

      if (code === "Enter" && s.muyuOn) {
        studioController.strikeMuyu();
        s.merit += 1;
        if (s.soundOn) playMuyuSound(s.muyuKey);
        spawnParticle(particlesEl, "merit", currentLang === "zh" ? MUYU_MAP[s.muyuKey].popupZh : MUYU_MAP[s.muyuKey].popupEn);
      } else if (s.soundOn) {
        playAsmrSound(s.soundPack);
      }
      syncStudioStage();
    }

    function doPat() {
      if (isHiddenMeeting()) return;
      studioController.pat();
      s.fish += 5;
      if (s.soundOn) playPetBoopSound();
      spawnParticle(particlesEl, "heart", "+5 Fish");
      syncStudioStage();
    }

    function doMuyu() {
      if (isHiddenMeeting()) return;
      studioController.strikeMuyu();
      s.merit += 1;
      if (s.soundOn) playMuyuSound(s.muyuKey);
      spawnParticle(particlesEl, "merit", currentLang === "zh" ? MUYU_MAP[s.muyuKey].popupZh : MUYU_MAP[s.muyuKey].popupEn);
      syncStudioStage();
    }

    studioController = createPet3DStage(canvas, {
      character: s.petId,
      headwearId: s.hw,
      deskPropId: s.prop,
      furTheme: s.fur,
      kbTheme: s.kb,
      muyuSkin: MUYU_MAP[s.muyuKey].id,
      fallbackEl: document.getElementById("bm-studio-fallback"),
      onPat: doPat,
      onMuyuTap: doMuyu,
      onMouseClick: function (side) {
        studioController.clickMouse(side);
        s.taps += 1;
        if (s.soundOn) playAsmrSound(s.soundPack);
        syncStudioStage();
      },
      onKeyTap: function () {
        s.taps += 1;
        if (s.soundOn) playAsmrSound(s.soundPack);
        syncStudioStage();
      }
    });

    studioSelectPetFn = function (id) {
      var pet = PET_BY_ID[id];
      if (!pet) return;
      s.petId = pet.id;
      s.hw = pet.preset.hw;
      s.prop = pet.preset.prop;
      s.kb = pet.preset.kb;
      s.fur = 0;
      syncStudioStage();
      studioController.triggerTrick(1);
      if (s.soundOn) playPetBoopSound();
    };

    // Real physical keyboard sync!
    window.addEventListener("keydown", function (e) {
      if (!s.kbCapture || e.metaKey || e.ctrlKey || e.altKey) return;
      var tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code in CODE_TO_KEY_IDX) {
        var rect = canvas.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          if (e.code === "Space") e.preventDefault();
          triggerKey(e.code);
        }
      }
    });

    // Toolbar controls
    var kbCapBtn = document.getElementById("bm-toggle-kb");
    if (kbCapBtn) {
      kbCapBtn.addEventListener("click", function () {
        s.kbCapture = !s.kbCapture;
        kbCapBtn.classList.toggle("is-accent", s.kbCapture);
        kbCapBtn.textContent = s.kbCapture
          ? (currentLang === "zh" ? "真键盘联动中 · 直接打字" : "Live Keyboard On · Type Now")
          : (currentLang === "zh" ? "开启真键盘联动" : "Enable Live Typing");
      });
    }
    var sndBtn = document.getElementById("bm-toggle-audio");
    if (sndBtn) {
      sndBtn.addEventListener("click", function () {
        s.soundOn = !s.soundOn;
        sndBtn.textContent = s.soundOn ? (currentLang === "zh" ? "音效开" : "Audio On") : (currentLang === "zh" ? "静音" : "Muted");
      });
    }

    // Bottom interactive keybar
    document.querySelectorAll("[data-sim-key]").forEach(function (b) {
      b.addEventListener("click", function () { triggerKey(b.getAttribute("data-sim-key")); });
    });
    var clickBtn = document.getElementById("bm-btn-click");
    if (clickBtn) clickBtn.addEventListener("click", function () {
      studioController.clickMouse("left");
      s.taps += 1;
      if (s.soundOn) playAsmrSound(s.soundPack);
      syncStudioStage();
    });
    var patBtn = document.getElementById("bm-btn-pat");
    if (patBtn) patBtn.addEventListener("click", doPat);
    var hopBtn = document.getElementById("bm-btn-hop");
    if (hopBtn) hopBtn.addEventListener("click", function () {
      studioController.triggerTrick(1);
      if (s.soundOn) playPetBoopSound();
      spawnParticle(particlesEl, "heart", "Hop!");
    });
    var rollBtn = document.getElementById("bm-btn-roll");
    if (rollBtn) rollBtn.addEventListener("click", function () {
      studioController.triggerTrick(2);
      if (s.soundOn) playAsmrSound("kalimba");
      spawnParticle(particlesEl, "fever", "360° Roll!");
    });
    var turnBtn = document.getElementById("bm-btn-turntable");
    if (turnBtn) turnBtn.addEventListener("click", function () {
      s.turntable = !s.turntable;
      if (!s.turntable) studioController.resetOrbit();
      syncStudioStage();
    });
    var feverBtn = document.getElementById("bm-btn-fever");
    if (feverBtn) feverBtn.addEventListener("click", function () {
      s.feverForced = true;
      s.combo = Math.max(s.combo, 18);
      s.fish += 5;
      if (s.soundOn) playAsmrSound("kalimba");
      spawnParticle(particlesEl, "fever", "FLOW FEVER!");
      if (feverTimer) window.clearTimeout(feverTimer);
      feverTimer = window.setTimeout(function () { s.feverForced = false; syncStudioStage(); }, 6000);
      syncStudioStage();
    });

    // Panel tabs
    document.querySelectorAll("[data-panel-tab]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        var name = tab.getAttribute("data-panel-tab");
        document.querySelectorAll("[data-panel-tab]").forEach(function (t) {
          t.classList.toggle("is-active", t.getAttribute("data-panel-tab") === name);
        });
        document.querySelectorAll("[data-panel-pane]").forEach(function (p) {
          p.hidden = p.getAttribute("data-panel-pane") !== name;
        });
      });
    });

    // Pet / Headwear / Prop / Fur / KB / Scene pickers
    document.querySelectorAll("[data-studio-pet]").forEach(function (b) {
      b.addEventListener("click", function () {
        s.petId = Number(b.getAttribute("data-studio-pet"));
        syncStudioStage();
        if (s.soundOn) playAsmrSound("bubble");
      });
    });
    document.querySelectorAll("[data-studio-hw]").forEach(function (b) {
      b.addEventListener("click", function () { s.hw = Number(b.getAttribute("data-studio-hw")); syncStudioStage(); });
    });
    document.querySelectorAll("[data-studio-prop]").forEach(function (b) {
      b.addEventListener("click", function () { s.prop = Number(b.getAttribute("data-studio-prop")); syncStudioStage(); });
    });
    document.querySelectorAll("[data-studio-fur]").forEach(function (b) {
      b.addEventListener("click", function () { s.fur = Number(b.getAttribute("data-studio-fur")); syncStudioStage(); });
    });
    document.querySelectorAll("[data-studio-kb]").forEach(function (b) {
      b.addEventListener("click", function () { s.kb = Number(b.getAttribute("data-studio-kb")); syncStudioStage(); });
    });
    document.querySelectorAll("[data-studio-app]").forEach(function (b) {
      b.addEventListener("click", function () { s.app = b.getAttribute("data-studio-app"); syncStudioStage(); });
    });
    document.querySelectorAll("[data-studio-muyu]").forEach(function (b) {
      b.addEventListener("click", function () {
        s.muyuKey = b.getAttribute("data-studio-muyu");
        s.muyuOn = true;
        if (s.soundOn) playMuyuSound(s.muyuKey);
        syncStudioStage();
      });
    });

    function wireSwitch(id, key) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("click", function () {
        s[key] = !s[key];
        var tr = el.querySelector(".switch-track");
        if (tr) tr.classList.toggle("is-on", s[key]);
        syncStudioStage();
      });
    }
    wireSwitch("bm-sw-notch", "notch");
    wireSwitch("bm-sw-meeting", "autoHide");
    wireSwitch("bm-sw-muyu", "muyuOn");
    wireSwitch("bm-sw-hud", "showHud");

    // AI One-Sentence Pet Creator Live Local Parser
    var aiInput = document.getElementById("bm-ai-input");
    var aiBtn = document.getElementById("bm-ai-run");
    var aiStatus = document.getElementById("bm-ai-status");

    function applyAiPrompt(raw) {
      var q = String(raw || "").trim().toLowerCase();
      if (!q) return;
      var speciesRules = [
        { k: ["axolotl","六角","恐龙"], id: 15 },
        { k: ["capybara","卡皮巴拉","水豚"], id: 8 },
        { k: ["unicorn","独角兽"], id: 13 },
        { k: ["koala","考拉"], id: 14 },
        { k: ["penguin","企鹅"], id: 11 },
        { k: ["lamb","sheep","绵羊","小羊"], id: 12 },
        { k: ["red panda","小熊猫"], id: 10 },
        { k: ["panda","熊猫"], id: 5 },
        { k: ["bear","熊"], id: 9 },
        { k: ["fox","狐狸","狐"], id: 6 },
        { k: ["cyber","bot","robot","机甲","赛博"], id: 7 },
        { k: ["shiba","柴犬","柴"], id: 4 },
        { k: ["calico","三花"], id: 3 },
        { k: ["puppy","dog","玉桂","狗"], id: 2 },
        { k: ["bunny","rabbit","兔"], id: 1 },
        { k: ["cat","猫"], id: 0 }
      ];
      for (var i = 0; i < speciesRules.length; i++) {
        if (speciesRules[i].k.some(function (w) { return q.indexOf(w) >= 0; })) {
          s.petId = speciesRules[i].id;
          break;
        }
      }
      if (/tangerine|orange|橘子|柑橘/.test(q)) s.hw = 12;
      else if (/tiara|crystal|水晶皇冠/.test(q)) s.hw = 10;
      else if (/crown|gold|王冠|皇冠/.test(q)) s.hw = 7;
      else if (/beret|贝雷帽/.test(q)) s.hw = 11;
      else if (/headphone|耳机/.test(q)) s.hw = 3;
      else if (/shade|glass|墨镜/.test(q)) s.hw = 5;
      else if (/beanie|帽/.test(q)) s.hw = 2;
      else if (/bow|蝴蝶结/.test(q)) s.hw = 1;

      if (/boba|milk tea|奶茶/.test(q)) s.prop = 8;
      else if (/coffee|latte|美式|咖啡/.test(q)) s.prop = 1;
      else if (/screen|monitor|code|副屏/.test(q)) s.prop = 5;

      if (/sakura|pink|strawberry|粉|草莓|樱/.test(q)) { s.fur = 1; s.kb = 1; }
      else if (/taro|lavender|purple|紫|香芋/.test(q)) { s.fur = 2; s.kb = 2; }
      else if (/matcha|green|抹茶|绿/.test(q)) { s.fur = 3; s.kb = 3; }
      else if (/midnight|cyber|dark|暗夜|黑/.test(q)) { s.fur = 7; s.kb = 4; }
      else { s.fur = 0; }

      syncStudioStage();
      studioController.triggerTrick(1);
      if (s.soundOn) playAsmrSound("kalimba");
      spawnParticle(particlesEl, "fever", "AI 3D DNA Applied!");
      if (aiStatus) {
        var pet = PET_BY_ID[s.petId] || PETS[0];
        aiStatus.hidden = false;
        aiStatus.textContent = (currentLang === "zh" ? "已生成 3D 基因：" : "Assembled 3D DNA: ") + (currentLang === "zh" ? pet.zh : pet.en);
      }
    }

    if (aiBtn && aiInput) {
      aiBtn.addEventListener("click", function () { applyAiPrompt(aiInput.value); });
      aiInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); applyAiPrompt(aiInput.value); } });
    }
    document.querySelectorAll("[data-ai-preset]").forEach(function (b) {
      b.addEventListener("click", function () {
        var prompt = b.getAttribute("data-ai-preset");
        if (aiInput) aiInput.value = prompt;
        applyAiPrompt(prompt);
      });
    });

    document.addEventListener("bm:lang", syncStudioStage);
    syncStudioStage();
  }

  function initCastGallery() {
    var cards = document.querySelectorAll("[data-cast-card]");
    if (!cards.length) return;
    document.querySelectorAll("[data-cast-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.getAttribute("data-cast-filter");
        document.querySelectorAll("[data-cast-filter]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-cast-filter") === f);
        });
        cards.forEach(function (card) {
          var tier = card.getAttribute("data-cast-tier");
          card.hidden = (f !== "all" && tier !== f);
        });
      });
    });
    cards.forEach(function (card) {
      card.addEventListener("click", function () {
        var id = Number(card.getAttribute("data-cast-card"));
        if (studioSelectPetFn) studioSelectPetFn(id);
        var studioEl = document.getElementById("studio");
        if (studioEl) studioEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function initRitualSection() {
    var canvas = document.getElementById("bm-ritual-canvas");
    if (!canvas) return;
    var countEl = document.getElementById("bm-ritual-count");
    var nameEl = document.getElementById("bm-ritual-name");
    var particlesEl = document.getElementById("bm-ritual-particles");
    var stageBox = document.getElementById("bm-ritual-stage");
    var skinKey = "rose";
    var merit = 108;

    var ritual3D = createPet3DStage(canvas, {
      character: MUYU_MAP[skinKey].charId,
      headwearId: 10,
      deskPropId: 8,
      kbTheme: 1,
      muyuSkin: MUYU_MAP[skinKey].id,
      fallbackEl: document.getElementById("bm-ritual-fallback")
    });

    function strike() {
      ritual3D.strikeMuyu();
      playMuyuSound(skinKey);
      merit += 1;
      if (countEl) countEl.textContent = (currentLang === "zh" ? "功德 " : "Karma ") + merit;
      spawnParticle(particlesEl, "merit", currentLang === "zh" ? MUYU_MAP[skinKey].popupZh : MUYU_MAP[skinKey].popupEn);
    }

    if (stageBox) {
      stageBox.addEventListener("click", strike);
      stageBox.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); strike(); }
      });
    }

    document.querySelectorAll("[data-ritual-skin]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        skinKey = btn.getAttribute("data-ritual-skin");
        var meta = MUYU_MAP[skinKey] || MUYU_MAP.wood;
        ritual3D.setState({
          character: meta.charId,
          muyuSkin: meta.id,
          kbTheme: skinKey === "rose" ? 1 : (skinKey === "jade" ? 3 : (skinKey === "gold" ? 4 : 0))
        });
        if (nameEl) nameEl.textContent = (currentLang === "zh" ? meta.zh : meta.en) + " · " + (currentLang === "zh" ? meta.timbreZh : meta.timbreEn);
        document.querySelectorAll("[data-ritual-skin]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-ritual-skin") === skinKey);
        });
        playMuyuSound(skinKey);
      });
    });

    document.querySelectorAll("[data-asmr-pad]").forEach(function (pad) {
      pad.addEventListener("click", function () {
        var pack = pad.getAttribute("data-asmr-pad");
        document.querySelectorAll("[data-asmr-pad]").forEach(function (p) {
          p.classList.toggle("is-active", p.getAttribute("data-asmr-pad") === pack);
        });
        playAsmrSound(pack);
      });
    });
  }

  function initReportSection() {
    var img = document.getElementById("bm-report-img");
    var cap = document.getElementById("bm-report-caption");
    if (!img) return;
    document.querySelectorAll("[data-report-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var src = btn.getAttribute("data-report-src");
        var text = btn.getAttribute("data-report-caption");
        if (src) img.src = src;
        if (cap && text) cap.textContent = text;
        document.querySelectorAll("[data-report-btn]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
      });
    });
  }

  // --- Commerce, Stripe Checkout & Verified BOOP-PRO License Delivery ---
  function initCommerceAndLicenses() {
    var statusBanner = document.getElementById("bm-pay-status");
    var licenseBox = document.getElementById("bm-license-box");
    var ordersContainer = document.getElementById("bm-orders-list");
    var restoreForm = document.getElementById("bm-restore-form");
    var restoreMsg = document.getElementById("bm-restore-msg");

    function refreshCommerce() {
      if (!window.GF) return;
      // Check live buyable products from platform backend
      if (window.GF.pay && typeof window.GF.pay.products === "function") {
        window.GF.pay.products({ all: true }).then(function (list) {
          var items = Array.isArray(list) ? list : [];
          var anyBuyable = items.some(function (p) { return p && p.buyable; });
          if (statusBanner) {
            if (anyBuyable) {
              statusBanner.className = "notice-banner notice-success";
              statusBanner.textContent = currentLang === "zh"
                ? "Stripe 安全收款已就绪：免注册即可直接购买，付款成功后本页自动生成您的 BOOP-PRO 激活码。"
                : "Stripe Checkout is live. No account required for one-time passes; your verified BOOP-PRO license key appears here immediately after payment.";
            } else {
              statusBanner.className = "notice-banner notice-warn";
              statusBanner.textContent = currentLang === "zh"
                ? "线上 Stripe 收款通道正在最终激活中。您现在可以先下载 Mac 版并开启 7 天免费 Pro 完整体验。"
                : "Online Stripe Checkout is being finalized. You can download BoopMate for Mac right now and start a full 7-day free Pro trial inside the app.";
            }
          }
          document.querySelectorAll("[data-bm-buy-fallback]").forEach(function (el) {
            el.hidden = anyBuyable;
          });
        }).catch(function () {});
      }

      // Fetch verified paid orders & active subscription to reveal BOOP-PRO license keys
      if (typeof window.GF.me === "function") {
        window.GF.me().then(function (me) {
          var verifiedKeys = [];
          var seenRefs = {};
          if (me && me.plan && me.plan.active && me.plan.key) {
            var pCode = tierCodeForProduct(me.plan.key);
            var pSeed = (me.member && me.member.id ? me.member.id : "sub") + ":" + me.plan.key;
            verifiedKeys.push({ tierCode: pCode, ref: me.plan.name || me.plan.key, key: generateBoopLicenseKey(pSeed, pCode) });
            seenRefs[pSeed] = true;
          }

          if (me && me.member && typeof window.GF.orders === "function") {
            window.GF.orders({ limit: 50 }).then(function (orders) {
              var list = Array.isArray(orders) ? orders : [];
              if (ordersContainer) {
                ordersContainer.textContent = "";
                if (!list.length) {
                  var empty = document.createElement("p");
                  empty.style.color = "var(--muted)";
                  empty.textContent = currentLang === "zh" ? "当前浏览器暂无已支付订单记录。" : "No completed orders found in this browser session yet.";
                  ordersContainer.appendChild(empty);
                } else {
                  list.forEach(function (ord) {
                    var row = document.createElement("div");
                    row.className = "order-row";
                    var left = document.createElement("div");
                    var title = document.createElement("strong");
                    title.textContent = (ord.name || ord.product) + " · " + (ord.amount_text || "");
                    var meta = document.createElement("div");
                    meta.style.fontSize = "12px";
                    meta.style.color = "var(--muted)";
                    meta.textContent = "Order " + ord.id + " · Status: " + ord.status;
                    left.appendChild(title);
                    left.appendChild(meta);
                    row.appendChild(left);
                    if (ord.status === "paid") {
                      var tCode = tierCodeForProduct(ord.product);
                      var kStr = generateBoopLicenseKey(ord.id, tCode);
                      var badge = document.createElement("code");
                      badge.className = "license-code";
                      badge.style.fontSize = "13px";
                      badge.textContent = kStr;
                      row.appendChild(badge);
                      if (!seenRefs[ord.id]) {
                        verifiedKeys.push({ tierCode: tCode, ref: ord.id, key: kStr });
                        seenRefs[ord.id] = true;
                      }
                    }
                    ordersContainer.appendChild(row);
                  });
                }
              } else {
                list.forEach(function (ord) {
                  if (ord.status === "paid" && !seenRefs[ord.id]) {
                    var tCode = tierCodeForProduct(ord.product);
                    verifiedKeys.push({ tierCode: tCode, ref: ord.id, key: generateBoopLicenseKey(ord.id, tCode) });
                    seenRefs[ord.id] = true;
                  }
                });
              }
              renderLicenseCard(licenseBox, verifiedKeys);
            }).catch(function () {
              renderLicenseCard(licenseBox, verifiedKeys);
            });
          } else {
            renderLicenseCard(licenseBox, verifiedKeys);
          }
        }).catch(function () {});
      }
    }

    if (restoreForm) {
      restoreForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var input = restoreForm.querySelector('input[type="email"]');
        var email = input ? input.value.trim() : "";
        if (!email || !window.GF || typeof window.GF.restore !== "function") return;
        window.GF.restore(email).then(function () {
          if (restoreMsg) {
            restoreMsg.hidden = false;
            restoreMsg.className = "notice-banner notice-success";
            restoreMsg.textContent = currentLang === "zh"
              ? "如果该邮箱存在已购订单，我们已向您发送一封恢复链接邮件，请查收并点击即可找回激活码。"
              : "If this email has a completed BoopMate purchase, a sign-in recovery link has been sent. Open the link to view your license keys.";
          }
        }).catch(function () {
          if (restoreMsg) {
            restoreMsg.hidden = false;
            restoreMsg.className = "notice-banner notice-error";
            restoreMsg.textContent = currentLang === "zh" ? "请检查邮箱格式后重试。" : "Please enter a valid email address and try again.";
          }
        });
      });
    }

    document.addEventListener("gf:me", refreshCommerce);
    refreshCommerce();
  }

  // --- Copy SHA-256 button on /download ---
  function initDownloadHelpers() {
    var shaBtn = document.getElementById("bm-copy-sha");
    if (shaBtn) {
      shaBtn.addEventListener("click", function () {
        var sha = shaBtn.getAttribute("data-sha");
        if (sha && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(sha);
        }
        shaBtn.textContent = currentLang === "zh" ? "已复制 SHA-256" : "SHA-256 Copied";
        window.setTimeout(function () {
          shaBtn.textContent = currentLang === "zh" ? "复制 SHA-256 校验值" : "Copy SHA-256 Checksum";
        }, 1800);
      });
    }
  }

  function initHeaderNav() {
    var langBtn = document.getElementById("bm-lang-toggle");
    if (langBtn) {
      langBtn.addEventListener("click", function () {
        applyLang(currentLang === "zh" ? "en" : "zh");
      });
    }
    var menuBtn = document.getElementById("bm-menu-toggle");
    var drawer = document.getElementById("bm-mobile-drawer");
    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", function () {
        var open = !drawer.hidden;
        drawer.hidden = open;
        menuBtn.setAttribute("aria-expanded", String(!open));
      });
      drawer.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", function () { drawer.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); });
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHeaderNav();
    initHeroStage();
    initDesktopStudio();
    initCastGallery();
    initRitualSection();
    initReportSection();
    initCommerceAndLicenses();
    initDownloadHelpers();
    applyLang(currentLang);
  });
})();
