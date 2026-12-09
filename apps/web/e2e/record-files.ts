import { readFileSync } from 'node:fs';
import { crc32, deflateRawSync } from 'node:zlib';

// The files the record page's file specs read (record-file.spec.ts, record-file-cap.spec.ts): the core's synthetic
// exports, a ZIP built around one of them, and Kraken ledgers generated to a size.

export const fixture = (name: string) =>
  readFileSync(new URL(`../../../packages/core/test/exchange/${name}`, import.meta.url), 'utf8');

/** A ZIP holding one file, deflated, with the local header, the central directory and its end record. */
export function zipOf(name: string, text: string): Buffer {
  const data = Buffer.from(text, 'utf8');
  const packed = deflateRawSync(data);
  const named = Buffer.from(name, 'utf8');
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(crc32(data), 14);
  local.writeUInt32LE(packed.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(named.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(crc32(data), 16);
  central.writeUInt32LE(packed.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(named.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + named.length, 12);
  end.writeUInt32LE(local.length + named.length + packed.length, 16);
  return Buffer.concat([local, named, packed, central, named, end]);
}

const KRAKEN_HEADER =
  '"txid","refid","time","type","subtype","aclass","subclass","asset","wallet","amount","fee","balance"';
const DAY_MS = 86_400_000;

/**
 * A Kraken ledger of `purchases` euro purchases of Bitcoin (two legs each, a day apart from 2024-01-01 on, wrapping
 * after 600 days), then `rewards` staking rewards of Polkadot, then `feeOnly` buys whose euro leg is 0 with a fee, so
 * the fee is all that was paid and no entry of the app takes them.
 */
export function krakenLedger({
  purchases = 0,
  rewards = 0,
  feeOnly = 0,
}: {
  purchases?: number;
  rewards?: number;
  feeOnly?: number;
}): string {
  const rows = [KRAKEN_HEADER];
  const row = (id: number, ref: string, time: string, type: string, asset: string, amount: string, fee: string) =>
    `"L${String(id).padStart(17, '0')}","${ref}","${time}","${type}","","currency","${asset === 'EUR' ? 'fiat' : 'crypto'}","${asset}","spot / main","${amount}","${fee}","0.0000000000"`;
  const at = (index: number) =>
    new Date(Date.UTC(2024, 0, 1) + (index % 600) * DAY_MS + Math.floor(index / 600) * 1000)
      .toISOString()
      .replace('T', ' ')
      .slice(0, 19);
  for (let index = 0; index < purchases; index += 1) {
    const ref = `T${String(index).padStart(17, '0')}`;
    rows.push(row(2 * index, ref, at(index), 'trade', 'EUR', '-25.0000', '0.1000'));
    rows.push(row(2 * index + 1, ref, at(index), 'trade', 'BTC', '0.0004000000', '0.0000000000'));
  }
  for (let index = 0; index < rewards; index += 1)
    rows.push(
      row(
        2 * purchases + index,
        `S${String(index).padStart(17, '0')}`,
        at(index),
        'staking',
        'DOT.S',
        '0.0100000000',
        '0.0000000000',
      ),
    );
  for (let index = 0; index < feeOnly; index += 1) {
    const [id, ref] = [2 * purchases + rewards + 2 * index, `F${String(index).padStart(17, '0')}`];
    rows.push(row(id, ref, at(index), 'trade', 'EUR', '-0.0000', '0.1000'));
    rows.push(row(id + 1, ref, at(index), 'trade', 'BTC', '0.0004000000', '0.0000000000'));
  }
  return `${rows.join('\n')}\n`;
}
