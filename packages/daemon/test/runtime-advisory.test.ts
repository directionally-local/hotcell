import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { brotliRuntimeAdvisory } from "../src/runtime-advisory.js";

describe("brotliRuntimeAdvisory", () => {
  it("flags vulnerable Node versions", () => {
    for (const version of ["26.12.1", "26.15.0", "22.23.3", "24.22.0", "23.11.1", "25.9.0", "20.19.5"]) {
      const advisory = brotliRuntimeAdvisory(version);
      assert.notEqual(advisory, null, `expected Node ${version} to be flagged`);
      assert.match(advisory ?? "", /CVE-2026-111497/);
    }
  });

  it("reports both CVEs and the 26.15.1 floor for Node 26.15.0", () => {
    const advisory = brotliRuntimeAdvisory("26.15.0");
    assert.notEqual(advisory, null);
    assert.match(advisory ?? "", /CVE-2026-143945/);
    assert.match(advisory ?? "", /26\.15\.1/);
  });

  it("tells older lines they get no fix and names the fixed versions", () => {
    for (const version of ["23.11.1", "25.9.0", "20.19.5"]) {
      const advisory = brotliRuntimeAdvisory(version);
      assert.notEqual(advisory, null);
      assert.match(advisory ?? "", /gets no fix/);
      assert.match(advisory ?? "", /22\.23\.4, 24\.22\.1 or 26\.15\.1/);
    }
  });

  it("returns null for fixed Node versions", () => {
    for (const version of ["22.23.4", "22.24.0", "24.22.1", "24.23.0", "26.15.1", "26.16.0", "27.0.0"]) {
      assert.equal(brotliRuntimeAdvisory(version), null, `expected Node ${version} to be fixed`);
    }
  });
});

describe("engines.node", () => {
  it("requires the patched Node floors in both packages", () => {
    const expected = "^22.23.4 || ^24.22.1 || >=26.15.1";
    for (const path of ["../../cli/package.json", "../package.json"]) {
      const pkg = JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as {
        engines?: { node?: string };
      };
      assert.equal(pkg.engines?.node, expected, path);
    }
  });
});
