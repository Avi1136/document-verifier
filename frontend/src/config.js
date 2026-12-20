import { isAddress } from "ethers";
import contractData from "./contracts/contract-address.json";

const env = import.meta.env;

const toChainId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const KNOWN_CHAINS = {
  31337: { name: "Hardhat Local", explorer: "" },
  11155111: { name: "Sepolia", explorer: "https://sepolia.etherscan.io" },
};

// An address supplied through the environment always wins over the file written by
// `npm run deploy:local`. In that case the chain id must also come from the environment,
// otherwise we could pair a Sepolia address with the local chain id.
const addressFromEnv = Boolean(env.VITE_CONTRACT_ADDRESS);

export const CONTRACT_ADDRESS = env.VITE_CONTRACT_ADDRESS || contractData.DocumentVerifier || "";
export const CHAIN_ID = toChainId(env.VITE_CHAIN_ID) ?? (addressFromEnv ? null : toChainId(contractData.chainId));
export const CHAIN_NAME =
  env.VITE_CHAIN_NAME || KNOWN_CHAINS[CHAIN_ID]?.name || (CHAIN_ID ? `Chain ${CHAIN_ID}` : "Unknown");
export const BLOCK_EXPLORER_URL = (env.VITE_BLOCK_EXPLORER_URL ?? KNOWN_CHAINS[CHAIN_ID]?.explorer ?? "").replace(/\/+$/, "");
export const RPC_URL = env.VITE_RPC_URL || "http://127.0.0.1:8545";

// Optional: base URL of an IPFS (Kubo) HTTP API, e.g. http://127.0.0.1:5001
export const IPFS_API_URL = env.VITE_IPFS_API_URL || "";
export const IPFS_GATEWAY_URL = env.VITE_IPFS_GATEWAY_URL || "https://ipfs.io/ipfs/";

export const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // files are hashed in memory

/** Human-readable problem with the configuration, or "" when it is usable. */
export const CONFIG_ERROR = !isAddress(CONTRACT_ADDRESS)
  ? "No valid contract address is configured. Deploy the contract (npm run deploy:local) or set VITE_CONTRACT_ADDRESS."
  : !CHAIN_ID
    ? "VITE_CHAIN_ID must be set to the chain id the contract is deployed on."
    : "";
