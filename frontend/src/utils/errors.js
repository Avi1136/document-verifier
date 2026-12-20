import { Interface } from "ethers";

// Custom errors declared in DocumentVerifier.sol -> messages for people.
// (tests/errors.test.js fails if this list drifts from the contract's ABI.)
export const CONTRACT_ERRORS = {
  NotOwner: "Only the contract owner can do this. Switch to the owner account in your wallet.",
  InvalidHash: "That hash is not valid.",
  IpfsHashTooLong: "The IPFS CID is too long.",
  DocumentAlreadyExists: "This document is already registered on-chain.",
  DocumentNotFound: "This document is not registered on-chain.",
  DocumentAlreadyRevoked: "This document has already been revoked.",
  InvalidNewOwner: "The new owner address is not valid.",
};

const errorInterface = new Interface(Object.keys(CONTRACT_ERRORS).map((name) => `error ${name}()`));

const HEX_REVERT_DATA = /^0x[0-9a-fA-F]{8,}$/;

/**
 * ethers does not always decode custom errors for us, and wallets nest the raw revert
 * data in different places (err.data, err.error.data, err.info.error.data, ...).
 * Walk the usual spots and return the first hex payload found.
 */
function findRevertData(err, depth = 0) {
  if (!err || typeof err !== "object" || depth > 5) return null;
  if (typeof err.data === "string" && HEX_REVERT_DATA.test(err.data)) return err.data;
  for (const key of ["data", "error", "info", "originalError"]) {
    const found = findRevertData(err[key], depth + 1);
    if (found) return found;
  }
  return null;
}

function decodeContractError(err) {
  if (err.revert?.name && CONTRACT_ERRORS[err.revert.name]) return err.revert.name;
  const data = findRevertData(err);
  if (!data) return null;
  try {
    const name = errorInterface.parseError(data)?.name;
    return name && CONTRACT_ERRORS[name] ? name : null;
  } catch {
    return null;
  }
}

/**
 * Turns anything thrown by ethers / the wallet / our own code into one readable sentence.
 * Duck-typed on purpose so it copes with every ethers v6 error shape.
 */
export function friendlyError(err) {
  if (!err) return "Something went wrong.";

  const contractError = decodeContractError(err);
  if (contractError) return CONTRACT_ERRORS[contractError];

  // Wallet rejections: EIP-1193 code 4001, or ethers' ACTION_REJECTED.
  if (err.code === "ACTION_REJECTED" || err.code === 4001 || err.info?.error?.code === 4001) {
    return "You rejected the request in your wallet.";
  }
  if (err.code === -32002 || err.info?.error?.code === -32002) {
    return "A wallet request is already pending. Open your wallet to continue.";
  }
  if (err.code === "INSUFFICIENT_FUNDS") {
    return "The connected account does not have enough funds to pay for gas.";
  }
  if (["NETWORK_ERROR", "SERVER_ERROR", "TIMEOUT"].includes(err.code) || /ECONNREFUSED|Failed to fetch|NetworkError/i.test(err.message ?? "")) {
    return "Could not reach the blockchain node. Check that it is running and that VITE_RPC_URL is correct.";
  }
  // Reading from an address with no contract code decodes as empty data.
  if (err.code === "BAD_DATA") {
    return "The contract did not respond as expected. Is it deployed at the configured address on this network?";
  }

  return err.shortMessage || err.reason || err.message || "Something went wrong.";
}
