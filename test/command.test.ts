import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { fold, matcher } from "../src/index.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const built = existsSync(join(root, "dist/index.js"));
const command = join(root, "bin/ludishtein.mjs");

const run = (args: string[], input = "") =>
  spawnSync(process.execPath, [command, ...args], { input, encoding: "utf8", maxBuffer: 1 << 25 });

describe.skipIf(!built)("the ludishtein command", () => {
  const folder = mkdtempSync(join(tmpdir(), "ludishtein-"));
  const file = (name: string, content: string) => {
    writeFileSync(join(folder, name), content);
    return join(folder, name);
  };
  afterAll(() => rmSync(folder, { recursive: true, force: true }));
  const words = ["add", "commit", "comment", "push", "pull", "commute", "status"];
  const list = `${words.join("\n")}\n`;

  it("writes the closest lines, best first, as the API does", () => {
    const expected = matcher(words, { swaps: true, normalize: fold }).search("comit", 5, 3);
    const result = run(["closest", "comit", "--distance", "3"], list);
    expect(result.stdout).toBe(expected.map(({ word }) => `${word}\n`).join(""));
    expect(result.status).toBe(0);
    expect(run(["closest", "comit", "--limit", "1"], list).stdout).toBe("commit\n");
    expect(JSON.parse(run(["closest", "comit", "--limit", "2", "--distance", "3", "--json"], list).stdout)).toEqual(
      expected.slice(0, 2).map(({ word, distance }) => ({ word, distance })),
    );
  });

  it("counts a swap as one mistake, ignores capitals and accents, and leaves out distant lines", () => {
    expect(run(["closest", "recieve"], "relieve\nbelieve\nreceive\nbanana\n").stdout).toBe(
      "relieve\nreceive\nbelieve\n",
    );
    expect(run(["closest", "QUEBCE"], "Toronto\nQuébec\n").stdout).toBe("Québec\n");
    expect(run(["closest", "ab"], "abc\nab\n").stdout).toBe("ab\n");
    expect(run(["closest", "zzqxv"], list).status).toBe(1);
    expect(run(["duplicates"], "Jno Smith\nJON SMITH\n").stdout).toBe("Jno Smith\tJON SMITH\n");
  });

  it("takes ß as ss and ø as o", () => {
    expect(run(["closest", "soren", "--distance", "0"], "Søren\nSara\n").stdout).toBe("Søren\n");
    expect(run(["duplicates", "--distance", "0"], "Strauß\nStrauss\n").stdout).toBe("Strauß\tStrauss\n");
  });

  it("writes nothing and exits 1 when no line is close enough", () => {
    for (const args of [
      ["closest", "xyzzy", "--distance", "1"],
      ["closest", "a", "--json", "--distance", "0"],
    ]) {
      const result = run(args, list);
      expect([result.stdout, result.stderr, result.status]).toEqual(["", "", 1]);
    }
    expect(run(["closest", "a"], "").status).toBe(1);
  });

  it("reads files in order, without blank lines, CR or a byte order mark", () => {
    const one = file("one.txt", "\uFEFFcommit\r\n\r\n  \r\n");
    const two = file("two.txt", "\uFEFFcomit");
    expect(run(["closest", "commit", one, two]).stdout).toBe("commit\ncomit\n");
  });

  it("writes near duplicates as tab-separated pairs, 1 edit apart when no distance is given", () => {
    const result = run(["duplicates"], "Jon Smith\nMary Jones\nJohn Smith\nMary Janet\n");
    expect(result.stdout).toBe("Jon Smith\tJohn Smith\n");
    expect(result.status).toBe(0);
    expect(run(["duplicates", "--distance", "3"], "Mary Jones\nMary Janet\n").stdout).toBe("Mary Jones\tMary Janet\n");
  });

  it("writes all the copies of a repeated line together, once", () => {
    const input = "cat\ndog\ncat\ncart\ncat\n";
    expect(run(["duplicates"], input).stdout).toBe("cat\tcat\tcat\ncat\tcart\n");
    expect(run(["duplicates", "--distance", "0"], input).stdout).toBe("cat\tcat\tcat\n");
    expect(JSON.parse(run(["duplicates", "--json"], input).stdout)).toEqual([
      { entries: ["cat", "cat", "cat"], distance: 0 },
      { entries: ["cat", "cart"], distance: 1 },
    ]);
  });

  it("writes nothing and exits 0 when there are no duplicates", () => {
    for (const args of [["duplicates"], ["duplicates", "--json"]]) {
      const result = run(args, "add\nstatus\n");
      expect([result.stdout, result.status]).toEqual(["", 0]);
    }
  });

  it("checks 20,000 lines in a few seconds", () => {
    let seed = 1;
    const letter = () => {
      seed = (seed * 48271) % 2147483647;
      return String.fromCharCode(97 + (seed % 26));
    };
    const lines = Array.from({ length: 20_000 }, () => Array.from({ length: 12 }, letter).join(""));
    lines.push(lines[0] as string);
    const started = Date.now();
    const result = run(["duplicates"], lines.join("\n"));
    expect(result.stdout).toBe(`${lines[0]}\t${lines[0]}\n`);
    expect(Date.now() - started).toBeLessThan(10_000);
  });

  it("exits 2 with a short message for a missing file or a wrong command", () => {
    for (const [args, message] of [
      [["duplicates", join(folder, "none.txt")], "none.txt: no such file"],
      [["closest", "a", "--colour"], "--colour"],
      [["sort"], "unknown job: sort"],
      [["--json"], "no job given"],
      [["closest"], "closest needs a word"],
      [["closest", "a", "--limit", "0"], "--limit"],
      [["closest", "a", "--distance", "x"], "--distance"],
      [["duplicates", "--distance", "1.5"], "--distance"],
      [["duplicates", "--limit", "2"], "--limit is for closest only"],
    ] as const) {
      const result = run([...args]);
      expect(result.status).toBe(2);
      expect(result.stderr).toContain(message);
      expect(result.stderr).not.toContain("    at ");
    }
  });

  it("shows its help and version", () => {
    for (const args of [[], ["--help"]]) expect(run(args).stdout).toContain("Usage: ludishtein");
    const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    expect(run(["--version"]).stdout).toBe(`${version}\n`);
  });

  it("stops quietly when its output is closed", async () => {
    const long = file("long.txt", `${"a".repeat(100)}\n`.repeat(20_000));
    const child = spawn(process.execPath, [command, "closest", "a", "--limit", "20000", "--distance", "100", long]);
    let errors = "";
    child.stderr.on("data", (chunk) => (errors += chunk));
    child.stdout.destroy();
    const status = await new Promise((resolve) => child.on("close", resolve));
    expect([status, errors]).toEqual([0, ""]);
  });
});
