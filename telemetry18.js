// Read-only MAVLink common subset. Accept raw streams and timestamp-prefixed tlogs.
// Never dispatch commands or treat a packet checksum as identity verification.
function readBenchLog(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length > 32 * 1024 * 1024)
    throw Error("El límite local es 32 MiB.");
  const specs = new Map([
    [0, [50, 9, 9]],
    [1, [124, 31, 43]],
    [147, [154, 36, 54]],
    [339, [199, 5, 5]],
  ]);
  const result = { valid: 0, rejected: 0, systems: {}, channels: {} };
  const payload = new Uint8Array(54),
    v = new DataView(payload.buffer);
  function sample(source, channel, value) {
    if (!Number.isFinite(value)) return;
    const key = source + " · " + channel;
    if (!result.channels[key] && Object.keys(result.channels).length >= 256)
      throw Error("Demasiados canales en un solo archivo.");
    const a = (result.channels[key] ??= { count: 0, min: value, max: value });
    a.count++;
    a.min = Math.min(a.min, value);
    a.max = Math.max(a.max, value);
  }
  for (let i = 0; i < bytes.length; i++) {
    const two = bytes[i] === 253;
    if (!two && bytes[i] !== 254) continue;
    const head = two ? 10 : 6,
      n = bytes[i + 1],
      end = i + head + n;
    if (end + 2 > bytes.length || (two && bytes[i + 2] & 254)) continue;
    const id = two
      ? bytes[i + 7] + 256 * bytes[i + 8] + 65536 * bytes[i + 9]
      : bytes[i + 5];
    const spec = specs.get(id);
    if (!spec || !n || n > spec[2] || (!two && n !== spec[1])) continue;
    const signed = two && bytes[i + 2] & 1;
    if (signed && end + 15 > bytes.length) continue;
    let crc = 65535;
    for (let j = i + 1; j <= end; j++) {
      let x = (crc & 255) ^ (j === end ? spec[0] : bytes[j]);
      x = (x ^ (x << 4)) & 255;
      crc = ((crc >> 8) ^ (x << 8) ^ (x << 3) ^ (x >> 4)) & 65535;
    }
    if (crc !== bytes[end] + 256 * bytes[end + 1]) {
      result.rejected++;
      continue;
    }
    const src = bytes[i + (two ? 5 : 3)] + "/" + bytes[i + (two ? 6 : 4)];
    payload.fill(0);
    payload.set(bytes.subarray(i + head, end));
    i = end + 1 + (signed ? 13 : 0);
    result.valid++;
    if (id === 0) {
      if (payload[5] !== 8 && payload[8] === 3)
        result.systems[src] =
          { 3: "ArduPilot", 12: "PX4" }[payload[5]] ||
          "Autopiloto " + payload[5];
      continue;
    }
    if (id === 339) {
      sample(src, "RPM · sensor " + payload[4], v.getFloat32(0, true));
      continue;
    }
    let mv = 0;
    if (id === 1) {
      mv = v.getUint16(14, true);
      if (mv === 65535) mv = 0;
    } else {
      for (let j = 10; j < 30; j += 2) {
        const cell = v.getUint16(j, true);
        if (cell !== 65535) mv += cell;
      }
      for (let j = 41; j < 49; j += 2) mv += v.getUint16(j, true);
    }
    const key = src + (id === 1 ? " · sistema" : " · batería " + payload[32]);
    const ca = v.getInt16(id === 1 ? 16 : 30, true),
      pct = v.getInt8(id === 1 ? 30 : 35);
    if (mv > 0) sample(key, "V", mv / 1000);
    if (ca !== -1) sample(key, "A", ca / 100);
    if (pct >= 0 && pct <= 100) sample(key, "%", pct);
  }
  if (!result.valid)
    throw Error("No se encontraron mensajes compatibles con CRC válido.");
  return result;
}
if (typeof module === "object") module.exports = readBenchLog;
