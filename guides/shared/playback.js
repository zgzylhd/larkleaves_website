// One session per guide page. Media controls stay native for accessibility.
// Static segments discourage saving a whole file. They are not access control.
(() => {
  'use strict';
  const type = 'video/mp4; codecs="avc1.64001e, mp4a.40.2"';
  let session = null;

  function snapshot() {
    if (!session) return null;
    const { video, pending, position, autoplay } = session;
    if (pending) return { time: position, paused: !autoplay };
    return { time: video.currentTime, paused: video.paused };
  }

  function close() {
    if (!session) return;
    const { video, url, abort } = session;
    session = null;
    abort.abort();
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (url) URL.revokeObjectURL(url);
  }

  function open(video, media, time, autoplay, onError) {
    close();
    const state = { video, abort: new AbortController(), url: '', mode: 'mse', pending: true, position: time, autoplay };
    session = state;
    const { signal } = state.abort;
    const listen = (target, event, callback, once = false) =>
      target.addEventListener(event, callback, { signal, once });
    const fail = () => {
      if (signal.aborted) return;
      close();
      onError();
    };
    const { folder, track } = media;
    if (!track) return fail();
    const { duration, starts } = track;
    let position = Math.min(Math.max(0, time), duration - 0.05);
    const attach = source => {
      if (signal.aborted) return;
      if (state.url) URL.revokeObjectURL(state.url);
      state.url = URL.createObjectURL(source);
      video.src = state.url;
      if (state.autoplay) video.play().catch(() => { /* Native controls allow a second tap. */ });
    };
    const read = async part => {
      const response = await fetch(folder + part + '.m4s', { signal, mode: 'same-origin' });
      if (!response.ok) throw new Error('Segment unavailable');
      const data = await response.arrayBuffer();
      const box = String.fromCharCode(...new Uint8Array(data, 4, 4));
      if (box !== (part === 'init' ? 'ftyp' : 'moof')) throw new Error('Invalid media segment');
      return data;
    };

    video.setAttribute('aria-busy', 'true');
    listen(video, 'loadeddata', () => {
      if (state.mode === 'assembling') return;
      state.pending = false;
      video.removeAttribute('aria-busy');
    });
    video.controls = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.draggable = false;
    video.setAttribute('controlslist', 'nodownload');
    listen(video, 'contextmenu', e => e.preventDefault());
    listen(video, 'dragstart', e => e.preventDefault());

    // Some mobile browsers cannot append multiplexed MP4 to a MediaSource.
    // Assemble the small mobile rendition in memory only on those browsers.
    async function compatibleSource() {
      if (signal.aborted || state.mode !== 'mse') return;
      if (!state.pending) {
        state.position = position = video.currentTime;
        state.autoplay = !video.paused;
      }
      state.mode = 'assembling';
      state.pending = true;
      video.setAttribute('aria-busy', 'true');
      try {
        const parts = [await read('init')];
        for (let n = 1; n <= starts.length; n += 4) {
          const count = Math.min(4, starts.length - n + 1);
          parts.push(...await Promise.all(Array.from({ length: count }, (_, i) => read(n + i))));
        }
        if (signal.aborted) return;
        listen(video, 'loadedmetadata', () => {
          if (position) video.currentTime = position;
        }, true);
        state.mode = 'blob';
        attach(new Blob(parts, { type: 'video/mp4' }));
      } catch { fail(); }
    }

    listen(video, 'error', () => {
      // A late error from the discarded source must not cancel the fallback.
      if (state.mode === 'blob' && video.currentSrc === state.url) fail();
      else if (state.mode === 'mse') compatibleSource();
    });
    if (!window.MediaSource?.isTypeSupported?.(type)) return compatibleSource();

    const source = new MediaSource();
    listen(source, 'sourceopen', () => {
      if (state.mode !== 'mse') return;
      let buffer;
      try { buffer = source.addSourceBuffer(type); }
      catch { compatibleSource(); return; }

      const loaded = new Set();
      let fetching = false, initialized = false;
      const active = () => !signal.aborted && state.mode === 'mse';
      function append(data) {
        return new Promise((resolve, reject) => {
          const done = () => { buffer.removeEventListener('error', error); resolve(); };
          const error = () => { buffer.removeEventListener('updateend', done); reject(new Error('Media decode failed')); };
          buffer.addEventListener('updateend', done, { once: true });
          buffer.addEventListener('error', error, { once: true });
          buffer.appendBuffer(data);
        });
      }
      function indexAt(t) {
        let i = starts.length - 1;
        while (i > 0 && starts[i] > t) i--;
        return i;
      }
      // Prioritize the selected chapter. Only buffer a short distance ahead.
      async function pump() {
        if (!active() || fetching) return;
        fetching = true;
        try {
          if (!initialized) {
            const init = await read('init');
            if (!active()) return;
            await append(init);
            if (!active()) return;
            source.duration = duration;
            if (position) video.currentTime = position;
            initialized = true;
          }
          while (active()) {
            const now = video.currentTime;
            const first = indexAt(Math.max(0, now - 0.12));
            const last = Math.min(starts.length - 1, indexAt(now) + 1);
            let next = first;
            while (next <= last && loaded.has(next)) next++;
            if (next > last) {
              if (last === starts.length - 1 && source.readyState === 'open' && !buffer.updating)
                source.endOfStream();
              break;
            }
            const bytes = await read(next + 1);
            if (!active()) return;
            await append(bytes);
            loaded.add(next);
          }
        } catch { if (active()) compatibleSource(); }
        finally { fetching = false; }
      }
      for (const event of ['seeking', 'timeupdate', 'waiting', 'play']) listen(video, event, pump);
      pump();
    }, true);
    attach(source);
  }
  window.LL_PLAYBACK = { open, close, snapshot };
  window.addEventListener('pagehide', event => { if (!event.persisted) close(); });
})();
