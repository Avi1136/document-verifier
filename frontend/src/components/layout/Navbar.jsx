export default function Navbar({ wallet }) {
  const account = wallet?.account;
  const isConnecting = wallet?.isConnecting;
  const connect = wallet?.connect ?? wallet?.connectWallet;
  const disconnect = wallet?.disconnect;

  const shortAddress = account
    ? `${account.slice(0, 6)}...${account.slice(-4)}`
    : null;

  return (
    <header className="sticky top-0 z-20 w-full border-b border-stone-200/90 bg-white/95 backdrop-blur">
      <div className="flex w-full items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-stone-800" />
          <span className="text-sm font-semibold tracking-tight text-stone-900">
            DocVerify
          </span>
          <span className="hidden rounded-md bg-[#f7f4ee] px-2.5 py-0.5 text-xs font-medium text-stone-600 ring-1 ring-stone-200 sm:inline-block">
            Archival Registry
          </span>
        </div>

        <div className="flex items-center gap-2">
          {account ? (
            <>
              <span className="rounded-xl border border-stone-200 bg-[#f7f4ee] px-3 py-1.5 font-mono text-xs text-stone-800">
                {shortAddress}
              </span>
              {disconnect && (
                <button
                  type="button"
                  onClick={disconnect}
                  className="rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
                >
                  Disconnect
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={connect}
              disabled={isConnecting || !connect}
              className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-stone-800 disabled:opacity-60"
            >
              {isConnecting ? "Connecting..." : "Connect Wallet"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}