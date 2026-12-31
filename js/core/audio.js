const app=document.getElementById("app");

/* ══════════════════════════════════════════════════════════════
   SOUND SYSTEM — Web Audio API (no external files needed)
   ══════════════════════════════════════════════════════════════ */
const _SFX = (function(){
  let _ctx = null;
  function _getCtx(){
    if(!_ctx){
      const AC=window.AudioContext || window.webkitAudioContext;
      try{ _ctx=new AC({latencyHint:'interactive'}); }catch(e){ _ctx=new AC(); }
    }
    if(_ctx.state === 'suspended') _ctx.resume();
    return _ctx;
  }

  /* ── Generic tone player ── */
  function _play(type, freq, gainVal, duration, decayTime, pitchSlide){
    try{
      let vol=typeof sfxVolume!=='undefined'?sfxVolume:0.8;
      let ctx = _getCtx();
      let osc = ctx.createOscillator();
      let gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if(pitchSlide) osc.frequency.linearRampToValueAtTime(pitchSlide, ctx.currentTime + duration);
      gain.gain.setValueAtTime(gainVal*vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + decayTime);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + decayTime);
    }catch(e){}
  }

  /* ── Noise burst (for wrong answer) — cached buffer avoids per-miss allocation ── */
  let _noiseBuf = null, _noiseRate = 0;
  function _getNoiseBuf(ctx){
    if(_noiseBuf && _noiseRate === ctx.sampleRate) return _noiseBuf;
    let len = Math.max(1, Math.round(ctx.sampleRate * 0.25));
    let buf = ctx.createBuffer(1, len, ctx.sampleRate);
    let data = buf.getChannelData(0);
    for(let i=0;i<len;i++) data[i] = (Math.random()*2-1);
    _noiseBuf = buf; _noiseRate = ctx.sampleRate;
    return _noiseBuf;
  }
  function _noiseFiltered(gainVal, duration, filterType, freq, Q){
    try{
      let vol=typeof sfxVolume!=='undefined'?sfxVolume:0.8;
      if(vol<=0.001) return;
      let ctx = _getCtx();
      let src = ctx.createBufferSource();
      src.buffer = _getNoiseBuf(ctx);
      let filter = ctx.createBiquadFilter();
      filter.type = filterType || 'bandpass';
      filter.frequency.value = freq || 400;
      filter.Q.value = Q || 0.5;
      let gain = ctx.createGain();
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      gain.gain.setValueAtTime(gainVal*vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      src.start(); src.stop(ctx.currentTime + duration);
    }catch(e){}
  }
  function _noise(gainVal, duration){
    _noiseFiltered(gainVal, duration, 'bandpass', 400, 0.5);
  }
  function _toneAt(delaySec, type, freq, gainVal, duration, pitchSlide, expFreq){
    try{
      let vol=typeof sfxVolume!=='undefined'?sfxVolume:0.8;
      if(vol<=0.001) return;
      let ctx = _getCtx();
      let t0 = ctx.currentTime + (delaySec||0);
      let osc = ctx.createOscillator();
      let gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if(pitchSlide){
        if(expFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, pitchSlide), t0 + duration);
        else osc.frequency.linearRampToValueAtTime(pitchSlide, t0 + duration);
      }
      gain.gain.setValueAtTime(Math.max(0.0001, gainVal*vol), t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.start(t0);
      osc.stop(t0 + duration + 0.008);
    }catch(e){}
  }
  function _playClickModel(id){
    switch(id){
      case 'sfx_mech': // Tactile mechanical switch + bottom-out thock
        _noiseFiltered(0.11, 0.018, 'highpass', 2800, 1.2);
        _toneAt(0,     'triangle', 2200, 0.11, 0.022, 900, true);
        _toneAt(0.014, 'sine',      260, 0.13, 0.042, 120, true);
        break;
      case 'sfx_wood': // Hollow bamboo tap
        _noiseFiltered(0.09, 0.020, 'bandpass', 900, 3.0);
        _toneAt(0, 'sine',     640, 0.16, 0.065, 520, true);
        _toneAt(0, 'triangle', 1280, 0.07, 0.045, 980, true);
        break;
      case 'sfx_bubble': // Upward liquid bubble pop
        _toneAt(0,     'sine', 320,  0.16, 0.055, 1040, true);
        _toneAt(0.012, 'sine', 1400, 0.07, 0.035, 1850, true);
        break;
      case 'sfx_retro': // 8-bit dual-note B5 -> E6 blip
        _toneAt(0,     'square', 988,  0.075, 0.028, 988, false);
        _toneAt(0.024, 'square', 1319, 0.070, 0.055, 1319, false);
        break;
      case 'sfx_glass': // Clear crystal chime + harmonic shimmer
        _toneAt(0,     'sine', 1760, 0.12,  0.120, 1760, false);
        _toneAt(0,     'sine', 3520, 0.055, 0.090, 3520, false);
        _toneAt(0.008, 'sine', 5280, 0.025, 0.045, 5280, false);
        break;
      case 'sfx_cyber': // Industrial cyberpunk relay lock chirp
        _toneAt(0, 'sawtooth', 1500, 0.07, 0.045, 520, true);
        _toneAt(0, 'sine',      180, 0.13, 0.040,  90, true);
        _noiseFiltered(0.06, 0.015, 'bandpass', 3200, 1.5);
        break;
      case 'gc_sfx_t1': // Gacha T1: Vintage metallic typewriter keystrike
        _noiseFiltered(0.12, 0.024, 'bandpass', 2400, 2.5);
        _toneAt(0,     'triangle', 1950, 0.09, 0.040, 1520, true);
        _toneAt(0.010, 'sine',      210, 0.12, 0.035,  110, true);
        break;
      case 'gc_sfx_t2': // Gacha T2: Crisp katana tsuba metallic lock ring
        _noiseFiltered(0.08, 0.016, 'highpass', 4200, 1.4);
        _toneAt(0, 'sine',     2680, 0.10, 0.115, 2660, false);
        _toneAt(0, 'triangle', 4240, 0.05, 0.095, 4210, false);
        break;
      case 'gc_sfx_t3': // Gacha T3: Futuristic holo plasma pulse
        _toneAt(0,     'triangle', 640,  0.10,  0.085, 1880, true);
        _toneAt(0,     'sine',     655,  0.09,  0.085, 1910, true);
        _toneAt(0,     'sine',     220,  0.12,  0.050,  110, true);
        _toneAt(0.025, 'sine',     2800, 0.055, 0.060, 3200, true);
        break;
      default:
        _play('square', 880, 0.08, 0.06, 0.07, 660);
        break;
    }
  }

  return {
    /* siapkan AudioContext sebelum bunyi pertama (pembuatan konteks saat jawaban pertama = jeda) */
    warm: function(){ try{ _getCtx(); }catch(e){} },
    /* UI click — uses currently equipped click SFX model */
    click: function(){
      let vol=typeof sfxVolume!=='undefined'?sfxVolume:0.8;
      if(vol<=0.001) return;
      let id=(typeof shopData!=='undefined'&&shopData&&shopData.activeSfx)?shopData.activeSfx:'sfx_default';
      if(_ctx && _ctx.state==='running'){
        _playClickModel(id);
      } else {
        setTimeout(function(){ try{ _playClickModel(id); }catch(e){} }, 0);
      }
    },
    /* Preview a specific click SFX model in Shop / Gacha */
    previewClick: function(id){
      _playClickModel(id||'sfx_default');
    },

    /* Correct answer — bright upward chime */
    correct: function(){
      _play('sine', 523, 0.18, 0.12, 0.28, 784);   // C5 → G5
      setTimeout(()=> _play('sine', 784, 0.14, 0.08, 0.22), 80);  // G5 accent
      setTimeout(()=> _play('triangle', 1047, 0.10, 0.06, 0.30), 160); // C6 sparkle
    },

    /* Wrong answer — low dull thud + noise */
    wrong: function(){
      _play('sawtooth', 120, 0.15, 0.12, 0.30, 80);
      _noise(0.10, 0.20);
    },

    /* Gacha Summon Omen Convergence (weight scales dramatically from Tier 1 to Tier 5 UNIQUE) */
    gachaOmen: function(maxTier){
      let t=Math.max(1,Math.min(5,Number(maxTier)||1));
      if(t===1){
        _toneAt(0,'triangle',340,0.08,0.16,510,true);
        _toneAt(0.16,'sine',520,0.09,0.18,660,true);
      } else if(t===2){
        _toneAt(0,'triangle',380,0.09,0.22,620,true);
        _toneAt(0.14,'sine',523,0.09,0.22,784,true);
        _toneAt(0.28,'sine',784,0.10,0.26,1046,true);
      } else if(t===3){
        _toneAt(0,'sine',196,0.12,0.45,392,true);
        _toneAt(0.12,'triangle',392,0.10,0.34,784,true);
        _toneAt(0.28,'sine',587,0.10,0.32,1174,true);
        _toneAt(0.46,'sawtooth',130,0.06,0.28,260,true);
        _noiseFiltered(0.08,0.18,'bandpass',1800,2.0);
      } else if(t===4){
        _toneAt(0,'sine',110,0.17,0.55,55,true);
        _toneAt(0.10,'sawtooth',220,0.07,0.48,440,true);
        _toneAt(0.22,'triangle',330,0.10,0.42,660,true);
        _toneAt(0.42,'sine',440,0.11,0.42,880,true);
        _toneAt(0.62,'triangle',659,0.12,0.48,1318,true);
        _noiseFiltered(0.11,0.28,'highpass',2200,1.1);
      } else {
        // Tier 5 UNIQUE: glitch anomaly sweep -> sub implosion -> celestial crack
        _toneAt(0,'sawtooth',160,0.08,0.18,980,true);
        _toneAt(0.14,'square',820,0.06,0.09,240,true);
        _toneAt(0.26,'sawtooth',290,0.08,0.22,1480,true);
        _noiseFiltered(0.12,0.22,'bandpass',3200,3.2);
        _toneAt(0.50,'sine',92,0.20,0.60,42,true);
        _toneAt(0.62,'triangle',440,0.10,0.50,880,true);
        _toneAt(0.76,'triangle',659,0.11,0.48,1318,true);
        _toneAt(0.90,'sine',987,0.12,0.58,1975,true);
      }
    },

    /* Gacha Character Materialization Hit */
    gachaLand: function(tier){
      let t=Math.max(1,Math.min(5,Number(tier)||1));
      if(t===1){
        _toneAt(0,'triangle',523,0.10,0.14,659,true);
        _toneAt(0.06,'sine',784,0.07,0.18,784,false);
      } else if(t===2){
        _toneAt(0,'triangle',587,0.11,0.18,587,false);
        _toneAt(0.07,'sine',880,0.10,0.24,880,false);
        _toneAt(0.13,'sine',1174,0.07,0.28,1174,false);
      } else if(t===3){
        _toneAt(0,'sine',146,0.14,0.24,72,true);
        _toneAt(0.02,'triangle',523,0.11,0.30,523,false);
        _toneAt(0.09,'triangle',784,0.11,0.32,784,false);
        _toneAt(0.16,'sine',1046,0.10,0.36,1046,false);
        _toneAt(0.24,'sine',1568,0.06,0.40,1568,false);
      } else if(t===4){
        _toneAt(0,'sine',98,0.18,0.42,46,true);
        _noiseFiltered(0.09,0.14,'highpass',2600,1.2);
        [440,554,659,880,1108].forEach((f,i)=>_toneAt(i*0.055,'triangle',f,0.10,0.48,f,false));
        _toneAt(0.32,'sine',1760,0.07,0.55,1760,false);
      } else {
        // Tier 5 UNIQUE: massive celestial major-9th chord + sparkle
        _toneAt(0,'sine',78,0.22,0.62,36,true);
        _noiseFiltered(0.12,0.20,'bandpass',2800,1.8);
        [523,659,784,987,1174,1568,2093].forEach((f,i)=>_toneAt(i*0.05,'sine',f,0.10,0.72,f,false));
        _toneAt(0.36,'triangle',2637,0.055,0.65,2637,false);
      }
    }
  };
})();

/* Buka/siapkan audio pada sentuhan pertama (kebijakan autoplay) supaya suara jawaban pertama tidak tertunda */
document.addEventListener('pointerdown',function(){ try{ _SFX.warm(); }catch(e){} },{once:true,passive:true,capture:true});
document.addEventListener('touchstart',function(){ try{ _SFX.warm(); }catch(e){} },{once:true,passive:true,capture:true});
