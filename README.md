# DocVerify – Blockchain Document Verifier

Register the SHA-256 fingerprint of an official document on a blockchain, then let **anyone** check
whether a file is authentic, when it was issued, who issued it, and whether it has since been revoked.

* **Files never leave the browser.** Only the 32-byte hash is sent to the chain.
* **Verifying needs no wallet** – it is a free read from the contract.
* **Issuing / revoking is owner-only** and done with a wallet such as MetaMask.
* Any change to a file – even one character – changes its hash, so tampered copies fail verification.

```
document-verifier/
├── contracts-backend/        Hardhat 3 project
│   ├── contracts/DocumentVerifier.sol
│   ├── test/                 contract tests (Mocha + Chai)
│   ├── scripts/deploy.js     deploys + exports ABI/address to the frontend
│   └── .env.example          only needed for public networks
└── frontend/                 React + Vite + Tailwind
    ├── src/                  components, hooks, utils, config
    ├── tests/                unit tests (node:test)
    └── .env.example
```

## Requirements

* **Node.js ≥ 22.10** (required by Hardhat 3) and npm
* A browser wallet (MetaMask) – only for issuing/revoking

## Quick start (local development)

```bash
npm run install:all        # installs both projects from their lockfiles

# terminal 1 – local blockchain (prints 20 funded test accounts)
npm run node

# terminal 2 – deploy the contract (writes the ABI + address into frontend/src/contracts/)
npm run deploy:local

# terminal 3 – web app
npm run dev                # http://localhost:5173
```

**Using the admin tab locally:** in MetaMask add the network `http://127.0.0.1:8545` (chain id `31337`) – the app can
also offer to add/switch it for you – and import the first test account printed by `npm run node`. That account deployed
the contract, so it is the **owner**. These test keys are public knowledge: never send real funds to them.

> The local node keeps everything in memory. If you restart `npm run node`, run `npm run deploy:local` again.

## Tests and checks

```bash
npm test                   # contract tests (22) + frontend unit tests (24)
npm run test:contracts
npm run test:frontend
npm run lint
npm run build              # production build -> frontend/dist
```

## Smart contract

`DocumentVerifier.sol` (Solidity 0.8.20):

| Function | Who | Purpose |
| --- | --- | --- |
| `addDocument(bytes32 hash, string ipfsCid)` | owner | Register a hash (non-zero, unique; CID optional, ≤128 bytes) |
| `revokeDocument(bytes32 hash)` | owner | Permanently mark a registered document as revoked (record is kept) |
| `transferOwnership(address newOwner)` | owner | Hand the issuing authority to another address |
| `verifyDocument(bytes32 hash)` | anyone (view) | Returns `(isAuthentic, ipfsHash, issuer, timestamp, revoked)` |

`isAuthentic` is true only if the hash is registered **and** not revoked. Events: `DocumentAdded`, `DocumentRevoked`,
`OwnershipTransferred`. A revoked hash can never be re-registered.

## Configuration

Nothing is required for local development. For anything else, copy the relevant `.env.example`:

**`contracts-backend/.env`** (only for public networks, git-ignored)

| Variable | Meaning |
| --- | --- |
| `SEPOLIA_RPC_URL` | JSON-RPC endpoint for Sepolia |
| `DEPLOYER_PRIVATE_KEY` | Key of a dedicated deployer account holding test ETH. **It becomes the contract owner.** |

**`frontend/.env.local`** (build-time, public – never put secrets here)

| Variable | Meaning |
| --- | --- |
| `VITE_CONTRACT_ADDRESS` | Deployed contract address (overrides `src/contracts/contract-address.json`) |
| `VITE_CHAIN_ID` / `VITE_CHAIN_NAME` | Chain of that contract (**required** with `VITE_CONTRACT_ADDRESS`) |
| `VITE_RPC_URL` | Read-only RPC used for verification (default `http://127.0.0.1:8545`) |
| `VITE_BLOCK_EXPLORER_URL` | Optional, for transaction links (Sepolia built in) |
| `VITE_IPFS_API_URL` | Optional IPFS (Kubo) API; enables “upload a copy to IPFS” when issuing |
| `VITE_IPFS_GATEWAY_URL` | Gateway for CID links (default `https://ipfs.io/ipfs/`) |

## Deploying to Sepolia

```bash
cd contracts-backend
cp .env.example .env            # fill in SEPOLIA_RPC_URL and DEPLOYER_PRIVATE_KEY
npm run deploy:sepolia          # prints VITE_CONTRACT_ADDRESS / VITE_CHAIN_ID and saves deployments/sepolia.json
```

Then build the frontend with those values and host the static `frontend/dist` folder (Netlify, Vercel, Cloudflare Pages,
S3, …). Set the variables in your host's build settings, e.g.:

```
VITE_CONTRACT_ADDRESS=0x…   VITE_CHAIN_ID=11155111   VITE_RPC_URL=https://<your-sepolia-rpc>
```

`frontend/public/_headers` adds baseline security headers on Netlify/Cloudflare Pages. If you add a
Content-Security-Policy, allow your RPC (and IPFS) origins in `connect-src`.

Because `VITE_*` values are public, use an RPC URL meant for browser use (restrict it by domain at your provider).

## Optional: IPFS copies

If `VITE_IPFS_API_URL` points at an IPFS (Kubo) node you run, the admin tab offers *“Also upload a copy to IPFS”* and
stores the CID on-chain. The node must allow your site's origin, e.g.

```bash
ipfs config --json API.HTTPHeaderOptions.Access-Control-Allow-Origin '["http://localhost:5173"]'
```

IPFS content is public to anyone with the CID – leave this off for confidential documents.

## Security notes

* The owner is a single address. For production use a hardware wallet or a multisig (e.g. Safe) as owner, and use
  `transferOwnership` if the key ever needs rotating.
* Nothing secret is stored in the repo: `.env*` files are git-ignored (only `.env.example` is tracked).
* Hashes are public on-chain; they reveal nothing about a file's content but do prove a specific file was registered.
* Revocation is permanent by design (auditability).

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| “Could not reach the blockchain node” | Start `npm run node`, or fix `VITE_RPC_URL`. |
| “Is it deployed at the configured address?” | The chain was restarted or the address is wrong – run `npm run deploy:local`. |
| “Your wallet is on the wrong network” | Use the *Switch network* button. |
| “not the contract owner” | Switch MetaMask to the account that deployed the contract. |
| Hardhat can't download the Solidity compiler | It needs access to `binaries.soliditylang.org` the first time it compiles. |
