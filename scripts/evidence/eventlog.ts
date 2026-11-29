// Reads a Chrome WebRTC event log (`--webrtc-event-logging`, the rtc_event_log2 format):
// the estimate's events and the outgoing RTP packets. Times come back in UTC ms.
// Schema: webrtc `logging/rtc_event_log/rtc_event_log2.proto`; deltas: `encoder/delta_encoding.cc`.
// `pnpm evidence estimate <log>` prints the estimate's events (`read.ts`).

import { readFileSync } from "node:fs";

/** One event, its fields by name, as numbers. `t` is the log's own clock. */
export type Row = Record<string, number | undefined>;

/** One of the estimate's events: `type`, its UTC `at`, and the event's fields; a delay update's `state` by name. */
export type EstimateEvent = { at: number; type: string; t?: number; bps?: number; state?: number | string; [field: string]: number | string | undefined };

type Fields = Map<number, Array<bigint | Uint8Array>>;

function varint(buf: Uint8Array, pos: number): [bigint, number] {
  let result = 0n;
  let shift = 0n;
  for (;;) {
    const byte = buf[pos++] ?? 0;
    result |= BigInt(byte & 0x7f) << shift;
    if (!(byte & 0x80)) return [result, pos];
    shift += 7n;
  }
}

function fields(buf: Uint8Array): Fields {
  const out: Fields = new Map();
  let pos = 0;
  while (pos < buf.length) {
    const [tag, next] = varint(buf, pos);
    pos = next;
    const number = Number(tag >> 3n);
    const wire = Number(tag & 7n);
    let value: bigint | Uint8Array;
    if (wire === 0) [value, pos] = varint(buf, pos);
    else if (wire === 2) {
      const [length, at] = varint(buf, pos);
      value = buf.subarray(at, at + Number(length));
      pos = at + Number(length);
    } else if (wire === 1) {
      value = new DataView(buf.buffer, buf.byteOffset + pos, 8).getBigUint64(0, true);
      pos += 8;
    } else if (wire === 5) {
      value = BigInt(new DataView(buf.buffer, buf.byteOffset + pos, 4).getUint32(0, true));
      pos += 4;
    } else throw new Error(`wire type ${wire} at ${pos}`);
    const list = out.get(number) ?? [];
    list.push(value);
    out.set(number, list);
  }
  return out;
}

class Bits {
  private bit = 0;
  private readonly buf: Uint8Array;
  constructor(buf: Uint8Array) {
    this.buf = buf;
  }
  read(n: number): bigint {
    let result = 0n;
    for (let i = 0; i < n; i++) {
      const byte = this.buf[this.bit >> 3] ?? 0;
      result = (result << 1n) | BigInt((byte >> (7 - (this.bit & 7))) & 1);
      this.bit++;
    }
    return result;
  }
}

function deltas(input: Uint8Array | undefined, base: bigint | undefined, count: number): Array<bigint | undefined> {
  if (!input || input.length === 0) return Array<bigint | undefined>(count).fill(base);
  const bits = new Bits(input);
  const type = Number(bits.read(2));
  const deltaWidth = Number(bits.read(6)) + 1;
  let signed = false;
  let optional = false;
  let valueWidth = 64;
  if (type === 1) {
    signed = bits.read(1) === 1n;
    optional = bits.read(1) === 1n;
    valueWidth = Number(bits.read(6)) + 1;
  } else if (type !== 0) throw new Error(`delta encoding ${type}`);
  const valueMask = (1n << BigInt(valueWidth)) - 1n;
  const exists = Array.from({ length: count }, () => (optional ? bits.read(1) === 1n : true));
  const values: Array<bigint | undefined> = [];
  let previous = base;
  for (let i = 0; i < count; i++) {
    if (!exists[i]) {
      values.push(undefined);
      continue;
    }
    let value: bigint;
    if (previous === undefined) {
      value = 0n;
      for (let shift = 0n; ; shift += 7n) {
        const byte = bits.read(8);
        value += (byte & 0x7fn) << shift;
        if (!(byte & 0x80n)) break;
      }
    } else {
      const delta = bits.read(deltaWidth);
      const top = 1n << BigInt(deltaWidth - 1);
      if (signed && delta & top) {
        const deltaMask = (1n << BigInt(deltaWidth)) - 1n;
        value = (previous - ((~delta & deltaMask) + 1n)) & valueMask;
      } else value = (previous + delta) & valueMask;
    }
    values.push(value);
    previous = value;
  }
  return values;
}

/**
 * A batch's events: each field `n` of `names` holds the first event's value and field
 * `deltaOf[n]` the rest, `countField` how many more there are.
 */
function expand(message: Uint8Array, names: Record<number, string>, countField?: number, deltaOf: Record<number, number> = {}): Row[] {
  const f = fields(message);
  const one = (n: number) => f.get(n)?.[0] as bigint | undefined;
  const count = countField ? Number(one(countField) ?? 0n) : 0;
  const columns: Array<[string, Array<bigint | undefined>]> = Object.entries(names).map(([n, name]) => {
    const base = one(Number(n));
    const rest = count ? deltas(f.get(deltaOf[Number(n)] ?? -1)?.[0] as Uint8Array | undefined, base, count) : [];
    return [name, [base, ...rest]];
  });
  return Array.from({ length: count + 1 }, (_, i) =>
    Object.fromEntries(columns.map(([name, values]) => [name, values[i] === undefined ? undefined : Number(values[i])])),
  );
}

const STATE = ["unknown", "normal", "underusing", "overusing"];

export function readEventLog(file: string) {
  const stream = fields(new Uint8Array(readFileSync(file)));
  const batches = (field: number) => (stream.get(field) ?? []) as Uint8Array[];
  // The log's clock against UTC, from its first begin-log event (field 16: 1 = log time, 3 = UTC).
  let offset = 0;
  const begin = batches(16)[0];
  if (begin) {
    const f = fields(begin);
    offset = Number(f.get(3)?.[0] ?? 0n) - Number(f.get(1)?.[0] ?? 0n);
  }
  return {
    /** Add to a log time `t` for UTC ms; subtract from UTC for log time. */
    offset,
    /** The estimate's events in time order: delay- and loss-based updates, probes, ALR, the remote estimate. */
    estimate(): EstimateEvent[] {
      const events: EstimateEvent[] = [];
      const add = (type: string, rows: Row[]) =>
        rows.forEach(({ state, ...row }) =>
          events.push({ at: (row.t ?? 0) + offset, type, ...row, ...(state === undefined ? {} : { state: type === "delay" ? (STATE[state] ?? state) : state }) }),
        );
      for (const m of batches(19)) add("delay", expand(m, { 1: "t", 2: "bps", 3: "state" }, 4, { 1: 101, 2: 102, 3: 103 }));
      for (const m of batches(18)) add("loss", expand(m, { 1: "t", 2: "bps", 3: "fractionLoss", 4: "packets" }, 5, { 1: 101, 2: 102, 3: 103, 4: 104 }));
      for (const m of batches(21)) add("probe", expand(m, { 1: "t", 2: "id", 3: "bps" }));
      for (const m of batches(22)) add("probeOk", expand(m, { 1: "t", 2: "id", 3: "bps" }));
      for (const m of batches(23)) add("probeFail", expand(m, { 1: "t", 2: "id", 3: "failure" }));
      for (const m of batches(24)) add("alr", expand(m, { 1: "t", 2: "inAlr" }));
      for (const m of batches(33)) add("remote", expand(m, { 1: "t", 2: "lowerKbps", 3: "upperKbps" }, 4, { 1: 101, 2: 102, 3: 103 }));
      return events.sort((a, b) => a.at - b.at);
    },
    /** Every outgoing RTP packet in log-time order (field 3): `t` is log time. */
    outgoingRtp(): Row[] {
      const names = { 1: "t", 2: "marker", 3: "pt", 4: "seq", 5: "rtp", 6: "ssrc", 8: "payload", 9: "header", 10: "padding", 15: "tseq" };
      const deltaOf = { 1: 101, 2: 102, 3: 103, 4: 104, 5: 105, 6: 106, 8: 108, 9: 109, 10: 110, 15: 115 };
      return batches(3)
        .flatMap((m) => expand(m, names, 11, deltaOf))
        .sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
    },
  };
}
