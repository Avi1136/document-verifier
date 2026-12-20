import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { calculateSHA256, formatBytes, isValidBytes32, shortAddress } from "../src/utils/hashing.js";

test("calculateSHA256 matches the official test vector for 'abc'", async () => {
  const hash = await calculateSHA256(new File(["abc"], "abc.txt"));
  assert.equal(hash, "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("calculateSHA256 handles an empty file", async () => {
  const hash = await calculateSHA256(new File([], "empty.txt"));
  assert.equal(hash, "0xe3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
});

test("calculateSHA256 agrees with node:crypto on random binary data", async () => {
  const data = randomBytes(256 * 1024);
  const expected = "0x" + createHash("sha256").update(data).digest("hex");
  assert.equal(await calculateSHA256(new File([data], "random.bin")), expected);
});

test("a one-byte change produces a completely different hash", async () => {
  const a = await calculateSHA256(new File(["Certificate of Completion"], "a.txt"));
  const b = await calculateSHA256(new File(["Certificate of Completiom"], "b.txt"));
  assert.notEqual(a, b);
});

test("the result is always a valid bytes32 string", async () => {
  assert.ok(isValidBytes32(await calculateSHA256(new File(["x"], "x"))));
});

test("isValidBytes32 rejects malformed values", () => {
  for (const bad of ["", "0x", "0x1234", "abc".repeat(22), null, undefined, 42, "0x" + "g".repeat(64)]) {
    assert.equal(isValidBytes32(bad), false, String(bad));
  }
});

test("formatBytes", () => {
  assert.equal(formatBytes(0), "0 B");
  assert.equal(formatBytes(1023), "1023 B");
  assert.equal(formatBytes(1536), "1.50 KB");
  assert.equal(formatBytes(5 * 1024 * 1024), "5.00 MB");
  assert.equal(formatBytes(-1), "");
});

test("shortAddress", () => {
  assert.equal(shortAddress("0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"), "0xf39F…2266");
  assert.equal(shortAddress(""), "");
});
