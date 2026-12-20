import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CONTRACT_ERRORS, friendlyError } from "../src/utils/errors.js";

// Selectors for the contract's custom errors (first 4 bytes of keccak256("Name()")).
const NOT_OWNER = "0x30cd7471";
const ALREADY_EXISTS = "0xcd934580";

test("every custom error in the contract ABI has a friendly message (no drift)", () => {
  const abi = JSON.parse(readFileSync(new URL("../src/contracts/DocumentVerifier.json", import.meta.url))).abi;
  const inAbi = abi.filter((e) => e.type === "error").map((e) => e.name).sort();
  assert.deepEqual(Object.keys(CONTRACT_ERRORS).sort(), inAbi);
});

// The shapes below were captured from real failing transactions against a Hardhat node.
test("decodes a revert from the estimateGas path (err.data)", () => {
  const err = { code: "CALL_EXCEPTION", action: "estimateGas", data: NOT_OWNER, revert: null, shortMessage: "execution reverted (unknown custom error)" };
  assert.match(friendlyError(err), /only the contract owner/i);
});

test("decodes a revert from the sendTransaction path (err.error.data)", () => {
  const err = { code: "UNKNOWN_ERROR", shortMessage: "could not coalesce error", error: { code: 3, data: ALREADY_EXISTS } };
  assert.match(friendlyError(err), /already registered/i);
});

test("decodes a revert nested under err.info.error.data and wallet-style data.originalError.data", () => {
  assert.match(friendlyError({ info: { error: { code: 3, data: NOT_OWNER } } }), /only the contract owner/i);
  assert.match(friendlyError({ error: { data: { originalError: { data: ALREADY_EXISTS } } } }), /already registered/i);
});

test("still uses err.revert.name when ethers decoded it", () => {
  assert.match(friendlyError({ revert: { name: "DocumentAlreadyRevoked" } }), /already been revoked/i);
});

test("ignores unknown revert data instead of mislabelling it", () => {
  const msg = friendlyError({ code: "CALL_EXCEPTION", data: "0xdeadbeef", shortMessage: "execution reverted" });
  assert.equal(msg, "execution reverted");
});

test("recognises wallet rejection in every shape", () => {
  for (const err of [{ code: "ACTION_REJECTED" }, { code: 4001 }, { info: { error: { code: 4001 } } }]) {
    assert.match(friendlyError(err), /rejected/i);
  }
});

test("recognises an unreachable node", () => {
  assert.match(friendlyError({ code: "NETWORK_ERROR" }), /reach the blockchain/i);
  assert.match(friendlyError(new Error("connect ECONNREFUSED 127.0.0.1:8545")), /reach the blockchain/i);
  assert.match(friendlyError(new TypeError("Failed to fetch")), /reach the blockchain/i);
});

test("recognises a missing contract", () => {
  assert.match(friendlyError({ code: "BAD_DATA" }), /deployed/i);
});

test("falls back to the error's own message", () => {
  assert.equal(friendlyError(new Error("custom message")), "custom message");
  assert.equal(friendlyError({ shortMessage: "short" }), "short");
  assert.equal(friendlyError(null), "Something went wrong.");
});
