import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

const HASH_A = ethers.sha256(ethers.toUtf8Bytes("document A"));
const HASH_B = ethers.sha256(ethers.toUtf8Bytes("document B"));
const CID = "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG";

describe("DocumentVerifier", () => {
  let contract;
  let owner;
  let other;

  beforeEach(async () => {
    [owner, other] = await ethers.getSigners();
    contract = await ethers.deployContract("DocumentVerifier");
  });

  describe("deployment", () => {
    it("sets the deployer as owner", async () => {
      expect(await contract.owner()).to.equal(owner.address);
    });

    it("emits OwnershipTransferred from the zero address", async () => {
      await expect(contract.deploymentTransaction())
        .to.emit(contract, "OwnershipTransferred")
        .withArgs(ethers.ZeroAddress, owner.address);
    });
  });

  describe("addDocument", () => {
    it("stores a document and emits DocumentAdded", async () => {
      await expect(contract.addDocument(HASH_A, CID))
        .to.emit(contract, "DocumentAdded")
        .withArgs(HASH_A, CID, owner.address);

      const [isAuthentic, ipfsHash, issuer, timestamp, revoked] =
        await contract.verifyDocument(HASH_A);
      expect(isAuthentic).to.equal(true);
      expect(ipfsHash).to.equal(CID);
      expect(issuer).to.equal(owner.address);
      expect(timestamp).to.be.greaterThan(0n);
      expect(revoked).to.equal(false);
    });

    it("records the block timestamp", async () => {
      const tx = await contract.addDocument(HASH_A, CID);
      const receipt = await tx.wait();
      const block = await ethers.provider.getBlock(receipt.blockNumber);
      const [, , , timestamp] = await contract.verifyDocument(HASH_A);
      expect(timestamp).to.equal(BigInt(block.timestamp));
    });

    it("allows an empty IPFS CID", async () => {
      await contract.addDocument(HASH_A, "");
      const [isAuthentic, ipfsHash] = await contract.verifyDocument(HASH_A);
      expect(isAuthentic).to.equal(true);
      expect(ipfsHash).to.equal("");
    });

    it("rejects non-owners", async () => {
      await expect(
        contract.connect(other).addDocument(HASH_A, CID),
      ).to.be.revertedWithCustomError(contract, "NotOwner");
    });

    it("rejects duplicates", async () => {
      await contract.addDocument(HASH_A, CID);
      await expect(contract.addDocument(HASH_A, CID)).to.be.revertedWithCustomError(
        contract,
        "DocumentAlreadyExists",
      );
    });

    it("rejects the zero hash", async () => {
      await expect(contract.addDocument(ethers.ZeroHash, CID)).to.be.revertedWithCustomError(
        contract,
        "InvalidHash",
      );
    });

    it("rejects an over-long IPFS CID but accepts the maximum length", async () => {
      const max = Number(await contract.MAX_IPFS_HASH_LENGTH());
      await expect(contract.addDocument(HASH_A, "a".repeat(max + 1))).to.be.revertedWithCustomError(
        contract,
        "IpfsHashTooLong",
      );
      await contract.addDocument(HASH_A, "a".repeat(max));
    });
  });

  describe("verifyDocument", () => {
    it("returns all-empty values for an unknown hash", async () => {
      const [isAuthentic, ipfsHash, issuer, timestamp, revoked] =
        await contract.verifyDocument(HASH_B);
      expect(isAuthentic).to.equal(false);
      expect(ipfsHash).to.equal("");
      expect(issuer).to.equal(ethers.ZeroAddress);
      expect(timestamp).to.equal(0n);
      expect(revoked).to.equal(false);
    });

    it("is callable by anyone without a transaction", async () => {
      await contract.addDocument(HASH_A, CID);
      const [isAuthentic] = await contract.connect(other).verifyDocument(HASH_A);
      expect(isAuthentic).to.equal(true);
    });

    it("does not confuse two different documents", async () => {
      await contract.addDocument(HASH_A, CID);
      const [isAuthenticB] = await contract.verifyDocument(HASH_B);
      expect(isAuthenticB).to.equal(false);
    });
  });

  describe("revokeDocument", () => {
    beforeEach(async () => {
      await contract.addDocument(HASH_A, CID);
    });

    it("marks the document as revoked and emits DocumentRevoked", async () => {
      await expect(contract.revokeDocument(HASH_A))
        .to.emit(contract, "DocumentRevoked")
        .withArgs(HASH_A, owner.address);

      const [isAuthentic, ipfsHash, issuer, , revoked] = await contract.verifyDocument(HASH_A);
      expect(isAuthentic).to.equal(false);
      expect(revoked).to.equal(true);
      // Audit trail is preserved
      expect(ipfsHash).to.equal(CID);
      expect(issuer).to.equal(owner.address);
    });

    it("rejects non-owners", async () => {
      await expect(contract.connect(other).revokeDocument(HASH_A)).to.be.revertedWithCustomError(
        contract,
        "NotOwner",
      );
    });

    it("rejects unknown documents", async () => {
      await expect(contract.revokeDocument(HASH_B)).to.be.revertedWithCustomError(
        contract,
        "DocumentNotFound",
      );
    });

    it("rejects a second revocation", async () => {
      await contract.revokeDocument(HASH_A);
      await expect(contract.revokeDocument(HASH_A)).to.be.revertedWithCustomError(
        contract,
        "DocumentAlreadyRevoked",
      );
    });

    it("does not allow a revoked hash to be re-added", async () => {
      await contract.revokeDocument(HASH_A);
      await expect(contract.addDocument(HASH_A, CID)).to.be.revertedWithCustomError(
        contract,
        "DocumentAlreadyExists",
      );
    });
  });

  describe("transferOwnership", () => {
    it("transfers ownership and emits OwnershipTransferred", async () => {
      await expect(contract.transferOwnership(other.address))
        .to.emit(contract, "OwnershipTransferred")
        .withArgs(owner.address, other.address);
      expect(await contract.owner()).to.equal(other.address);
    });

    it("moves issuing rights to the new owner", async () => {
      await contract.transferOwnership(other.address);
      await expect(contract.addDocument(HASH_A, CID)).to.be.revertedWithCustomError(
        contract,
        "NotOwner",
      );
      await contract.connect(other).addDocument(HASH_A, CID);
      const [, , issuer] = await contract.verifyDocument(HASH_A);
      expect(issuer).to.equal(other.address);
    });

    it("keeps the original issuer on documents issued before the transfer", async () => {
      await contract.addDocument(HASH_A, CID);
      await contract.transferOwnership(other.address);
      const [, , issuer] = await contract.verifyDocument(HASH_A);
      expect(issuer).to.equal(owner.address);
    });

    it("rejects non-owners", async () => {
      await expect(
        contract.connect(other).transferOwnership(other.address),
      ).to.be.revertedWithCustomError(contract, "NotOwner");
    });

    it("rejects the zero address", async () => {
      await expect(contract.transferOwnership(ethers.ZeroAddress)).to.be.revertedWithCustomError(
        contract,
        "InvalidNewOwner",
      );
    });
  });
});
