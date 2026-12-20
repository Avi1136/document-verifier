import { useState } from "react";
import Navbar from "./components/layout/Navbar";
import IssueDocument from "./components/document/IssueDocument";
import Notice from "./components/ui/Notice";
import VerifyDocument from "./components/document/VerifyDocument";
import { CHAIN_NAME, CONFIG_ERROR, CONTRACT_ADDRESS } from "./config";
import { useWallet } from "./hooks/useWallet";

const TABS = [
  { id: "verify", label: "Verify", suffix: " Document" },
  { id: "issue", label: "Issue & Revoke", suffix: " (Admin)" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("verify");
  const wallet = useWallet();

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#f7f4ee] font-sans text-stone-900">
      <Navbar wallet={wallet} />

      <main className="w-full flex-1 px-4 py-6 sm:px-8 sm:py-8">
        {CONFIG_ERROR && (
          <div className="mb-6">
            <Notice tone="error">{CONFIG_ERROR}</Notice>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Sections"
          className="mb-6 flex w-full border-b border-stone-300/80"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 border-b-2 px-3 py-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-700 sm:flex-none sm:px-6 sm:text-base ${
                activeTab === tab.id
                  ? "border-stone-900 text-stone-900"
                  : "border-transparent text-stone-500 hover:text-stone-900"
              }`}
            >
              {tab.label}
              <span className="hidden sm:inline">{tab.suffix}</span>
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          className="w-full"
        >
          {activeTab === "verify" ? (
            <VerifyDocument />
          ) : (
            <IssueDocument wallet={wallet} />
          )}
        </div>
      </main>

      <footer className="w-full border-t border-stone-200 bg-white px-4 py-4 text-center text-xs text-stone-500 sm:px-8">
        Network: {CHAIN_NAME}
        {CONTRACT_ADDRESS && (
          <>
            {" · "}Contract:{" "}
            <span className="break-all font-mono text-stone-700">
              {CONTRACT_ADDRESS}
            </span>
          </>
        )}
      </footer>
    </div>
  );
}