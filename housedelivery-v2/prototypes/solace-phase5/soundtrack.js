// A single decoded stereo master. The visual clock remains authoritative even
// when the tab sleeps, a visitor scrubs, or decoding finishes mid-scene.
export function soundtrack(button) {
  let context, gain, buffer, source, origin, loading;
  let silentAt = 0;
  let enabled = false,
    elapsed = 0,
    rolling = false,
    disposed = false;
  function setup() {
    if (context) return;
    context = new AudioContext();
    gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(context.destination);
  }
  function label() {
    const text = enabled ? "Mute soundtrack" : "Watch with sound";
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-label", text);
    button.title = text;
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
  function stop() {
    if (!source) return;
    fade(0, 0.075);
    silentAt = context.currentTime + 0.08;
    source.stop(silentAt);
    source = null;
  }
  function sync(seconds, playing) {
    elapsed = seconds;
    rolling = playing;
    if (!enabled || !playing || !buffer || context.state !== "running" || seconds >= buffer.duration) {
      stop();
      return;
    }
    const now = context.currentTime;
    if (source && Math.abs(now - origin - seconds) < 0.11) return;
    // A large transport change gets a short dip, never a second simultaneous voice.
    const next = Math.max(silentAt, now + (source ? 0.026 : 0.009));
    if (source) {
      fade(0, 0.022);
      source.stop(next);
    }
    source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    gain.gain.setValueAtTime(0, next);
    gain.gain.linearRampToValueAtTime(1, next + 0.29);
    source.start(next, seconds + next - now);
    origin = now - seconds;
  }
  button.onclick = async () => {
    enabled = !enabled;
    label();
    if (!enabled) {
      stop();
      return;
    }
    try {
      setup();
      await context.resume();
      loading ??= fetch("/solace-preview/solace.m4a")
        .then((r) => {
          if (!r.ok) throw Error("Score unavailable");
          return r.arrayBuffer();
        })
        .then((bytes) => context.decodeAudioData(bytes));
      buffer = await loading;
      if (!disposed) sync(elapsed, rolling);
    } catch {
      loading = null;
      enabled = false;
      label();
      button.title = "Soundtrack unavailable. Select to retry.";
      button.setAttribute("aria-label", button.title);
    }
  };
  return {
    sync,
    prepare() {
      // Initializing the platform audio device can block for hundreds of ms.
      // No score request, decoding, or source until an explicit sound gesture.
      try {
        setup();
        if (context.state === "running") context.suspend().catch(() => {});
      } catch {
        // Some browsers allow construction only inside the click handler.
      }
    },
    dispose() {
      disposed = true;
      stop();
      context?.close();
    },
  };
}
