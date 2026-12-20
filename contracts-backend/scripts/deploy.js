import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import hre, { network } from "hardhat";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_CONTRACTS_DIR = path.join(__dirname, "../../frontend/src/contracts");
const DEPLOYMENTS_DIR = path.join(__dirname, "../deployments");
const LOCAL_NETWORKS = new Set(["localhost", "hardhat", "default"]);

async function main() {
  const connection = await network.getOrCreate();
  const { ethers, networkName } = connection;

  const [deployer] = await ethers.getSigners();
  const { chainId } = await ethers.provider.getNetwork();
  console.log(`Network:  ${networkName} (chainId ${chainId})`);
  console.log(`Deployer: ${deployer.address}`);

  const contract = await ethers.deployContract("DocumentVerifier");
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  console.log(`DocumentVerifier deployed to: ${address}`);

  // 1. Public deployment record (no secrets) so the address is never lost.
  fs.mkdirSync(DEPLOYMENTS_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(DEPLOYMENTS_DIR, `${networkName}.json`),
    JSON.stringify(
      {
        DocumentVerifier: address,
        chainId: Number(chainId),
        owner: deployer.address,
        deployedAt: new Date().toISOString(),
      },
      null,
      2,
    ) + "\n",
  );

  // 2. ABI only (no bytecode) for the frontend.
  const artifact = await hre.artifacts.readArtifact("DocumentVerifier");
  fs.mkdirSync(FRONTEND_CONTRACTS_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(FRONTEND_CONTRACTS_DIR, "DocumentVerifier.json"),
    JSON.stringify({ contractName: artifact.contractName, abi: artifact.abi }, null, 2) + "\n",
  );

  // 3. Only local deployments overwrite the frontend's default address.
  if (LOCAL_NETWORKS.has(networkName)) {
    fs.writeFileSync(
      path.join(FRONTEND_CONTRACTS_DIR, "contract-address.json"),
      JSON.stringify({ DocumentVerifier: address, chainId: Number(chainId) }, null, 2) + "\n",
    );
    console.log("Updated frontend/src/contracts/ (ABI + local address).");
  } else {
    console.log("Updated frontend ABI. Set these in the frontend environment (e.g. your hosting provider):");
    console.log(`  VITE_CONTRACT_ADDRESS=${address}`);
    console.log(`  VITE_CHAIN_ID=${chainId}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
