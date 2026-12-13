/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { spawn } from "node:child_process";

export interface RunOptions {
  cwd?: string;
  /** Extra environment variables. */
  env?: Record<string, string>;
  /** Kill the command after this many ms. Default 60 000. */
  timeout?: number;
  /** Reported to the program as COLUMNS. Default 100. */
  cols?: number;
}

export interface RunResult {
  /** stdout and stderr, interleaved in the order they arrived. */
  output: string;
  exitCode: number | null;
  timedOut: boolean;
  durationMs: number;
}

/**
 * Runs a shell command and captures what it prints, colors included.
 *
 * Output is piped, not a real TTY, so the usual "force color" switches are
 * set (FORCE_COLOR, CLICOLOR_FORCE). Most Node, Python and Rust CLIs honour
 * at least one of them.
 */
export function runCommand(command: string, options: RunOptions = {}): Promise<RunResult> {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    FORCE_COLOR: "1",
    CLICOLOR_FORCE: "1",
    TERM: process.env.TERM && process.env.TERM !== "dumb" ? process.env.TERM : "xterm-256color",
    COLUMNS: String(options.cols ?? 100),
    ...options.env,
  };
  delete env.NO_COLOR;

  const started = Date.now();
  return new Promise((resolve, reject) => {
    // On POSIX the command gets its own process group, so a timeout can stop
    // the shell and everything it started, not just the shell.
    const posix = process.platform !== "win32";
    const child = spawn(command, { shell: true, cwd: options.cwd, env, stdio: ["ignore", "pipe", "pipe"], detached: posix });
    const chunks: Buffer[] = [];
    let timedOut = false;
    const stop = (signal: NodeJS.Signals) => {
      try {
        if (posix && child.pid) process.kill(-child.pid, signal);
        else child.kill(signal);
      } catch {
        // Already gone.
      }
    };
    const timer = setTimeout(() => {
      timedOut = true;
      stop("SIGTERM");
      setTimeout(() => stop("SIGKILL"), 2000).unref();
    }, options.timeout ?? 60_000);

    child.stdout.on("data", (c: Buffer) => chunks.push(c));
    child.stderr.on("data", (c: Buffer) => chunks.push(c));
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        output: Buffer.concat(chunks).toString("utf8"),
        exitCode: code,
        timedOut,
        durationMs: Date.now() - started,
      });
    });
  });
}
