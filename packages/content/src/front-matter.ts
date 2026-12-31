// The flat front matter that a Learn module, its translation and a guide open with, between 2 --- lines.
import type { Problem } from './problem.ts';

const FIELD = /^([A-Za-z]+):(?: (.*))?$/;
const NOT_FLAT = /^["'[{]/;

/** The front matter's lines as flat `key: value` fields, and one problem per line that is not one, by its number. */
export function readFields(path: string, lines: readonly string[], code: string) {
  const fields = new Map<string, string>();
  const problems: Problem[] = [];
  lines.forEach((line, index) => {
    const at = `line ${index + 2}`;
    const report = (detail: string) => problems.push({ path, code, detail: `${at}: ${detail}` });
    const match = FIELD.exec(line);
    const key = match?.[1];
    const value = (match?.[2] ?? '').trim();
    if (key === undefined) report('write one key: value on each line, with no indent');
    else if (fields.has(key)) report(`${key} appears twice; delete one of the 2 lines`);
    else if (NOT_FLAT.test(value)) report(`write ${key} as plain text, with no quotes, brackets, or braces`);
    else fields.set(key, value);
  });
  return { fields, problems };
}
