import { useCallback, useRef, useState } from "react";
import { calculateSHA256 } from "../utils/hashing";

const EMPTY = { file: null, hash: "", hashing: false, error: "" };

/** Hashes a chosen file in the browser. Results from superseded selections are discarded. */
export function useFileHash() {
  const [state, setState] = useState(EMPTY);
  const latest = useRef(0);

  /** Resolves to the hash, or null if hashing failed or a newer file was chosen meanwhile. */
  const select = useCallback(async (file) => {
    const ticket = ++latest.current;
    setState({ file, hash: "", hashing: true, error: "" });
    try {
      const hash = await calculateSHA256(file);
      if (ticket !== latest.current) return null;
      setState({ file, hash, hashing: false, error: "" });
      return hash;
    } catch (err) {
      console.error("Hashing failed:", err);
      if (ticket === latest.current) {
        setState({ file, hash: "", hashing: false, error: "Could not read this file. Please try again." });
      }
      return null;
    }
  }, []);

  const reset = useCallback(() => {
    latest.current += 1;
    setState(EMPTY);
  }, []);

  return { ...state, select, reset };
}
