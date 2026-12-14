// First Light uses the approved foreground film clock. The MP3 is fetched
// once and decoded off the rendering path. No other score is a fallback.
export function soundtrack(button) {
  const url = "/solace-preview/first-light.mp3";
  const preference = "solace.sound";
  const controller = new AbortController();
  let context, gain, buffer, source, loading;
  let enabled = false,
    muted = false,
    disposed = false,
    silentAt = 0;
  try {
    muted = sessionStorage.getItem(preference) === "muted";
  } catch {
    // Storage may be unavailable. The in-memory choice still survives replay.
  }

  function label() {
    const text = enabled ? "Mute soundtrack" : "Watch with sound";
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-label", text);
    button.title = text;
  }
  function unavailable() {
    if (disposed) return;
    enabled = false;
    label();
    button.title = "Soundtrack unavailable. Select to retry.";
    button.setAttribute("aria-label", button.title);
  }
  function setup() {
    if (context) return;
    context = new AudioContext();
    gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(context.destination);
  }
  function load() {
    if (disposed || buffer || loading) return;
    loading = fetch(url, { signal: controller.signal, priority: "low" })
      .then((response) => {
        if (!response.ok) throw Error("First Light unavailable");
        return response.arrayBuffer();
      })
      .then((bytes) => context.decodeAudioData(bytes))
      .then((decoded) => {
        if (!disposed) buffer = decoded;
      })
      .catch(unavailable)
      .finally(() => {
        loading = null;
      });
  }
  function fade(value, seconds) {
    const now = context.currentTime;
    const level = gain.gain;
    if (level.cancelAndHoldAtTime) level.cancelAndHoldAtTime(now);
    else {
      const current = level.value;
      level.cancelScheduledValues(now);
      level.setValueAtTime(current, now);
    }
    level.linearRampToValueAtTime(value, now + seconds);
  }
  function stop(seconds) {
    if (!source) return;
    fade(0, seconds);
    silentAt = context.currentTime + seconds + 0.003;
    source.stop(silentAt);
    source = null;
  }
  function enable() {
    if (muted || disposed) return;
    try {
      setup();
      // Call resume directly within the user's gesture, before any await.
      enabled = true;
      label();
      context.resume().catch(unavailable);
      load();
      if (source) fade(1, 0.055);
    } catch {
      unavailable();
    }
  }
  button.onclick = () => {
    muted = enabled;
    try {
      sessionStorage.setItem(preference, muted ? "muted" : "enabled");
    } catch {
      // The choice remains valid in this document.
    }
    if (!muted) return enable();
    enabled = false;
    label();
    // A mute changes only gain. Unmuting the same voice never seeks the music.
    if (source) fade(0, 0.045);
  };
  function sync(seconds, playing, release = 0.045) {
    if (!playing) return stop(release);
    if (source || !enabled || !buffer || context.state !== "running" || disposed) return;
    // A delayed unlock/decode joins the *current* shot. Never queue a voice
    // against an earlier frame, including during rapid pause/resume gestures.
    const now = context.currentTime;
    const next = Math.max(now, silentAt);
    const offset = seconds + next - now;
    if (offset >= buffer.duration) return;
    source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    const level = gain.gain;
    level.setValueAtTime(0, next);
    level.linearRampToValueAtTime(1, next + (offset < 0.03 ? 0.006 : 0.045));
    source.start(next, offset);
  }
  return {
    sync,
    // Only an intentional Play, Replay or Resume may opt in automatically.
    play(seconds) {
      enable();
      sync(seconds, true);
    },
    prepare() {
      try {
        setup();
        if (context.state === "running") context.suspend().catch(() => {});
        load();
      } catch {
        // A gesture can retry on browsers that prohibit early construction.
      }
    },
    dispose() {
      disposed = true;
      controller.abort();
      stop(0);
      buffer = null;
      context?.close();
    },
  };
}
