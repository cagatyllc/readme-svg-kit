/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

export interface ArgSpec {
  /** Flags that take a value. */
  string?: string[];
  /** On/off flags. `--no-name` turns one off. */
  boolean?: string[];
  /** Value flags that may repeat; collected into an array. */
  multiple?: string[];
  /** Short name to long name, e.g. { o: "out" }. */
  alias?: Record<string, string>;
}

export interface ParsedArgs {
  flags: Record<string, string | boolean | string[]>;
  positionals: string[];
  /** Everything after a bare `--`, untouched. */
  rest: string[];
}

/**
 * A deliberately small argument parser. It knows exactly the flags it is
 * given and rejects the rest, so a typo fails loudly instead of being
 * ignored.
 */
export function parseArgs(argv: readonly string[], spec: ArgSpec): ParsedArgs {
  const strings = new Set(spec.string ?? []);
  const booleans = new Set(spec.boolean ?? []);
  const multiples = new Set(spec.multiple ?? []);
  const alias = spec.alias ?? {};
  const flags: ParsedArgs["flags"] = {};
  const positionals: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--") return { flags, positionals, rest: argv.slice(i + 1) };
    if (!arg.startsWith("-") || arg === "-") {
      positionals.push(arg);
      continue;
    }

    let name: string;
    let inline: string | undefined;
    if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      name = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
      inline = eq === -1 ? undefined : arg.slice(eq + 1);
    } else {
      const short = arg.slice(1);
      const long = alias[short];
      if (!long) throw new Error(`Unknown option: ${arg}`);
      name = long;
    }

    if (booleans.has(name)) {
      if (inline !== undefined) throw new Error(`--${name} does not take a value`);
      flags[name] = true;
      continue;
    }
    if (name.startsWith("no-") && booleans.has(name.slice(3))) {
      flags[name.slice(3)] = false;
      continue;
    }
    if (strings.has(name) || multiples.has(name)) {
      let value = inline;
      if (value === undefined) {
        const next = argv[i + 1];
        if (next === undefined || (next.startsWith("-") && next !== "-")) throw new Error(`--${name} needs a value`);
        value = next;
        i++;
      }
      if (multiples.has(name)) {
        const list = (flags[name] as string[] | undefined) ?? [];
        list.push(value);
        flags[name] = list;
      } else {
        flags[name] = value;
      }
      continue;
    }
    throw new Error(`Unknown option: --${name}`);
  }
  return { flags, positionals, rest: [] };
}

export function numberFlag(flags: ParsedArgs["flags"], name: string): number | undefined {
  const raw = flags[name];
  if (raw === undefined) return undefined;
  const n = Number(raw);
  if (typeof raw !== "string" || raw.trim() === "" || !Number.isFinite(n)) {
    throw new Error(`--${name} must be a number, got "${String(raw)}"`);
  }
  return n;
}

export function listFlag(flags: ParsedArgs["flags"], name: string): string[] | undefined {
  const raw = flags[name];
  if (typeof raw !== "string") return undefined;
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
