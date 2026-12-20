import test from "node:test";
import assert from "node:assert/strict";
import { ipfsGatewayUrl, isLikelyCid, uploadToIPFS } from "../src/utils/ipfs.js";

const file = new File(["hello"], "hello.txt");
const CID = "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi";

const okFetch = (text, calls = []) => async (url, init) => {
  calls.push({ url, init });
  return { ok: true, status: 200, text: async () => text };
};

test("uploads to the Kubo add endpoint and returns the CID", async () => {
  const calls = [];
  const cid = await uploadToIPFS(file, "http://127.0.0.1:5001/", okFetch(`{"Name":"hello.txt","Hash":"${CID}","Size":"13"}\n`, calls));
  assert.equal(cid, CID);
  assert.equal(calls[0].url, "http://127.0.0.1:5001/api/v0/add?pin=true&cid-version=1");
  assert.equal(calls[0].init.method, "POST");
  assert.ok(calls[0].init.body instanceof FormData);
});

test("uses the last line of ndjson output (the root object)", async () => {
  const text = `{"Name":"a","Hash":"QmFirstFirstFirstFirst"}\n{"Name":"dir","Hash":"${CID}"}\n`;
  assert.equal(await uploadToIPFS(file, "http://x", okFetch(text)), CID);
});

test("throws a clear error when not configured", async () => {
  await assert.rejects(() => uploadToIPFS(file, ""), /not configured/i);
});

test("throws on HTTP errors, unreachable nodes and bad payloads", async () => {
  await assert.rejects(
    () => uploadToIPFS(file, "http://x", async () => ({ ok: false, status: 403 })),
    /HTTP 403/,
  );
  await assert.rejects(
    () => uploadToIPFS(file, "http://x", async () => { throw new TypeError("fetch failed"); }),
    /Could not reach the IPFS node/,
  );
  await assert.rejects(() => uploadToIPFS(file, "http://x", okFetch("not json")), /unreadable/);
  await assert.rejects(() => uploadToIPFS(file, "http://x", okFetch('{"Name":"x"}')), /did not return a CID/);
});

test("gateway URLs", () => {
  assert.equal(ipfsGatewayUrl(CID), `https://ipfs.io/ipfs/${CID}`);
  assert.equal(ipfsGatewayUrl(CID, "http://127.0.0.1:8080/ipfs"), `http://127.0.0.1:8080/ipfs/${CID}`);
  assert.equal(ipfsGatewayUrl("../../etc/passwd"), "");
  assert.equal(ipfsGatewayUrl(""), "");
});

test("isLikelyCid", () => {
  assert.ok(isLikelyCid(CID));
  assert.ok(isLikelyCid("QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"));
  assert.equal(isLikelyCid("javascript:alert(1)"), false);
  assert.equal(isLikelyCid("short"), false);
});
