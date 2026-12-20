import { BrowserProvider, Contract, JsonRpcProvider, Network, toBeHex } from "ethers";
import DocumentVerifier from "../contracts/DocumentVerifier.json";
import {
  BLOCK_EXPLORER_URL,
  CHAIN_ID,
  CHAIN_NAME,
  CONFIG_ERROR,
  CONTRACT_ADDRESS,
  RPC_URL,
} from "../config";

let readContract;

/**
 * Read-only contract bound to the configured RPC endpoint. Verifying a document needs no
 * wallet at all, so anyone can check a file without installing MetaMask.
 */
export function getReadContract() {
  if (CONFIG_ERROR) throw new Error(CONFIG_ERROR);
  if (!readContract) {
    // staticNetwork: skip network auto-detection so an offline node fails fast
    // instead of retrying forever.
    const provider = new JsonRpcProvider(RPC_URL, CHAIN_ID, { staticNetwork: Network.from(CHAIN_ID) });
    readContract = new Contract(CONTRACT_ADDRESS, DocumentVerifier.abi, provider);
  }
  return readContract;
}

export const hasWallet = () => typeof window !== "undefined" && Boolean(window.ethereum);

/** Switches the wallet to the configured chain, adding it first if the wallet doesn't know it. */
export async function switchToConfiguredChain() {
  if (!hasWallet()) throw new Error("No wallet found. Install MetaMask to continue.");
  const chainIdHex = toBeHex(CHAIN_ID);
  try {
    await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: chainIdHex }] });
  } catch (err) {
    if (err?.code !== 4902 && err?.data?.originalError?.code !== 4902) throw err;
    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: chainIdHex,
          chainName: CHAIN_NAME,
          rpcUrls: [RPC_URL],
          nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
          ...(BLOCK_EXPLORER_URL ? { blockExplorerUrls: [BLOCK_EXPLORER_URL] } : {}),
        },
      ],
    });
  }
}

/** Contract connected to the user's wallet signer, for state-changing calls. */
export async function getWriteContract() {
  if (CONFIG_ERROR) throw new Error(CONFIG_ERROR);
  if (!hasWallet()) throw new Error("No wallet found. Install MetaMask to continue.");

  const provider = new BrowserProvider(window.ethereum);
  const { chainId } = await provider.getNetwork();
  if (Number(chainId) !== CHAIN_ID) {
    throw new Error(`Your wallet is on the wrong network. Please switch to ${CHAIN_NAME}.`);
  }
  const signer = await provider.getSigner();
  return new Contract(CONTRACT_ADDRESS, DocumentVerifier.abi, signer);
}

export const getOwner = () => getReadContract().owner();

/**
 * Looks a document hash up on-chain.
 * @returns {{status: "authentic"|"revoked"|"unknown", ipfsCid: string, issuer: string, timestamp: number|null}}
 */
export async function lookupDocument(hash) {
  const [isAuthentic, ipfsCid, issuer, timestamp, revoked] = await getReadContract().verifyDocument(hash);
  const status = isAuthentic ? "authentic" : revoked ? "revoked" : "unknown";
  return {
    status,
    ipfsCid,
    issuer: status === "unknown" ? "" : issuer,
    timestamp: status === "unknown" ? null : Number(timestamp),
  };
}

export const explorerTxUrl = (txHash) => (BLOCK_EXPLORER_URL ? `${BLOCK_EXPLORER_URL}/tx/${txHash}` : "");
