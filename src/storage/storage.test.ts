import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import * as os from "node:os";
import {
  getPromptPath,
  getSuitePath,
  getResultPath,
  writeJson,
  readJson,
  deleteJson,
  listJsonFiles,
  ensureDir,
} from "./index.js";

describe("storage path validation", () => {
  it("accepts safe ids", () => {
    assert.match(getPromptPath("abc_123-X"), /evals[/\\]prompts[/\\]abc_123-X\.json$/);
    assert.match(getSuitePath("suite1"), /evals[/\\]suites[/\\]suite1\.json$/);
  });

  it("rejects path traversal in ids", () => {
    assert.throws(() => getPromptPath("../etc/passwd"), /Invalid prompt ID/);
    assert.throws(() => getSuitePath("a/b"), /Invalid suite ID/);
    assert.throws(() => getResultPath("ok", "bad/ts"), /Invalid timestamp/);
  });

  it("allows ISO-like timestamps for results", () => {
    const p = getResultPath("suite1", "2025-01-01T00-00-00");
    assert.match(p, /results[/\\]suite1[/\\]2025-01-01T00-00-00\.json$/);
  });
});

describe("json file helpers", () => {
  let tmp: string;

  before(async () => {
    tmp = await fs.mkdtemp(path.join(os.tmpdir(), "gradewell-storage-"));
  });

  after(async () => {
    await fs.rm(tmp, { recursive: true, force: true });
  });

  it("write/read/list/delete round-trip", async () => {
    const file = path.join(tmp, "item.json");
    await writeJson(file, { hello: "world" });
    const read = await readJson<{ hello: string }>(file);
    assert.deepEqual(read, { hello: "world" });

    const ids = await listJsonFiles(tmp);
    assert.ok(ids.includes("item"));

    assert.equal(await deleteJson(file), true);
    assert.equal(await readJson(file), null);
    assert.equal(await deleteJson(file), false);
  });

  it("ensureDir is idempotent", async () => {
    const dir = path.join(tmp, "nested", "dir");
    await ensureDir(dir);
    await ensureDir(dir);
    const stat = await fs.stat(dir);
    assert.ok(stat.isDirectory());
  });
});
