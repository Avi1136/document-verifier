import { useCallback, useEffect, useState } from "react";
import { CHAIN_ID } from "../config";
import { friendlyError } from "../utils/errors";
import { hasWallet, switchToConfiguredChain } from "../utils/ethereum";

const parseChainId = (hex) => Number.parseInt(hex, 16);

/** Tracks the injected wallet (MetaMask): account, network, and changes made inside the wallet. */
export function useWallet() {
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const eth = window.ethereum;
    if (!eth) return undefined;

    let cancelled = false;
    const onAccounts = (accounts) => setAccount(accounts?.[0] ?? null);
    const onChain = (hex) => setChainId(parseChainId(hex));

    // Restore an already-authorised session without prompting the user.
    Promise.all([eth.request({ method: "eth_accounts" }), eth.request({ method: "eth_chainId" })])
      .then(([accounts, hex]) => {
        if (cancelled) return;
        onAccounts(accounts);
        onChain(hex);
      })
      .catch(() => {});

    eth.on?.("accountsChanged", onAccounts);
    eth.on?.("chainChanged", onChain);
    return () => {
      cancelled = true;
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, []);

  const connect = useCallback(async () => {
    setError("");
    if (!hasWallet()) {
      setError("No wallet found. Install MetaMask to connect.");
      return;
    }
    setBusy(true);
    try {
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      setAccount(accounts?.[0] ?? null);
      setChainId(parseChainId(await window.ethereum.request({ method: "eth_chainId" })));
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const switchNetwork = useCallback(async () => {
    setError("");
    setBusy(true);
    try {
      await switchToConfiguredChain();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }, []);

  return {
    walletInstalled: hasWallet(),
    account,
    chainId,
    isCorrectChain: chainId === CHAIN_ID,
    busy,
    error,
    connect,
    switchNetwork,
  };
}
