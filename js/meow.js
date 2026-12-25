/* 加分时的一声「喵」：用 Web Audio 现场合成，不需要音频文件 */
(() => {
  'use strict';
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const LENGTH = 0.75;
  let ctx;

  // 按 [时间, 数值] 依次滑动
  function glide(param, t0, points) {
    param.setValueAtTime(points[0][1], t0 + points[0][0]);
    points.slice(1).forEach(([at, value]) => param.exponentialRampToValueAtTime(value, t0 + at));
  }

  function build(out, t0) {
    const audio = out.context;
    const voice = audio.createOscillator();
    voice.type = 'sawtooth';
    glide(voice.frequency, t0, [[0, 520], [0.22, 760], [0.45, 690], [LENGTH, 430]]);

    // 轻微颤音，听起来没那么像电子音
    const lfo = audio.createOscillator();
    const depth = audio.createGain();
    lfo.frequency.value = 7;
    depth.gain.value = 12;
    lfo.connect(depth).connect(voice.frequency);

    const loud = audio.createGain();
    glide(loud.gain, t0, [[0, 0.001], [0.07, 0.25], [0.2, 1], [0.48, 0.8], [LENGTH, 0.001]]);
    loud.connect(out);

    // 两个共振峰模拟嘴型变化：m → i → a → u
    [
      { q: 4, level: 0.9, freq: [[0, 350], [0.14, 500], [0.34, 1100], [LENGTH, 500]] },
      { q: 7, level: 0.7, freq: [[0, 1200], [0.14, 2600], [0.34, 1900], [LENGTH, 900]] },
    ].forEach(({ q, level, freq }) => {
      const band = audio.createBiquadFilter();
      const gain = audio.createGain();
      band.type = 'bandpass';
      band.Q.value = q;
      gain.gain.value = level;
      glide(band.frequency, t0, freq);
      voice.connect(band).connect(gain).connect(loud);
    });

    [voice, lfo].forEach((o) => { o.start(t0); o.stop(t0 + LENGTH); });
  }

  // iPhone / iPad 只允许在点按时启动声音，所以要在点击的当下先调用
  function unlock() {
    if (!AudioCtx) return;
    ctx ||= new AudioCtx();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function play() {
    if (ctx?.state === 'running') build(ctx.destination, ctx.currentTime + 0.02);
  }

  window.PawMeow = { unlock, play, build };
})();
