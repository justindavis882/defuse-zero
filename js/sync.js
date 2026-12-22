// js/sync.js — Optional same-origin tab telemetry (deterministic seed remains authoritative)

export function createMissionChannel(seed, onMessage) {
  const channelName = `defuse_zero_${seed}`;
  let ch = null;

  if (typeof BroadcastChannel !== "undefined") {
    ch = new BroadcastChannel(channelName);
    ch.addEventListener("message", (event) => {
      const msg = event.data;
      if (!msg || msg.seed !== seed) return;
      onMessage(msg);
    });
  }

  function post(type, payload = {}) {
    if (!ch) return;
    ch.postMessage({
      type,
      seed,
      at: Date.now(),
      ...payload
    });
  }

  function close() {
    if (ch) ch.close();
  }

  return { post, close };
}