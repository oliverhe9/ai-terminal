// Live prices pushed by Yahoo's (unofficial) stream, the one its own site uses. Each message
// is a small binary record. If the stream is down, the regular price polling still runs.
const URL_ = 'wss://streamer.finance.yahoo.com/?version=2';
const HOURS = ['pre', 'regular', 'post', 'post'];
const RETRY = [2_000, 5_000, 15_000, 60_000];

/** Reads one record: { symbol, price, time, hours, pct }, or null if it is not a price. */
export function decodeTick(base64) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  let at = 0;
  const varint = () => {
    let value = 0n;
    for (let shift = 0n; ; shift += 7n) {
      const b = bytes[at++];
      if (b === undefined) throw new Error('Cut short');
      value |= BigInt(b & 127) << shift;
      if (b < 128) return value;
    }
  };
  const out = { hours: HOURS[0] };
  try {
    while (at < bytes.length) {
      const tag = Number(varint());
      const field = tag >> 3;
      const kind = tag & 7;
      if (kind === 0) {
        const v = varint();
        if (field === 3) out.time = Number((v >> 1n) ^ -(v & 1n));
        if (field === 7) out.hours = HOURS[Number(v)] ?? 'post';
      } else if (kind === 5) {
        const v = view.getFloat32(at, true);
        at += 4;
        if (field === 2) out.price = v;
        if (field === 8) out.pct = v;
      } else if (kind === 1) {
        at += 8;
      } else if (kind === 2) {
        const size = Number(varint());
        if (field === 1) out.symbol = String.fromCharCode(...bytes.subarray(at, at + size));
        at += size;
      } else return null;
    }
  } catch { return null; }
  return out.symbol && out.price > 0 && out.time > 0 ? out : null;
}

/** Calls onTick for every price until the returned function is called. Reconnects by itself. */
export function streamPrices(symbols, onTick) {
  let socket;
  let timer;
  let tries = 0;
  let stopped = false;
  function open() {
    socket = new WebSocket(URL_);
    socket.onopen = () => socket.send(JSON.stringify({ subscribe: symbols }));
    socket.onmessage = ({ data }) => {
      tries = 0;
      try {
        const tick = decodeTick(JSON.parse(data).message);
        if (tick) onTick(tick);
      } catch { /* not a price */ }
    };
    socket.onclose = () => { if (!stopped) timer = setTimeout(open, RETRY[Math.min(tries++, RETRY.length - 1)]); };
  }
  open();
  return () => { stopped = true; clearTimeout(timer); socket.close(); };
}
