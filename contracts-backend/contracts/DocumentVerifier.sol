// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title DocumentVerifier
/// @notice Stores SHA-256 fingerprints of official documents so anyone can check
///         whether a file is authentic, when it was issued and who issued it.
/// @dev Only the owner (the issuing authority) can register or revoke documents.
///      Verification is a free, public read.
contract DocumentVerifier {
    /// @notice Upper bound on the length of the optional IPFS CID string.
    uint256 public constant MAX_IPFS_HASH_LENGTH = 128;

    address public owner;

    struct Document {
        string ipfsHash;
        address issuer;
        uint256 timestamp;
        bool exists;
        bool revoked;
    }

    // Maps SHA-256 hash -> document metadata
    mapping(bytes32 => Document) private documents;

    event DocumentAdded(bytes32 indexed docHash, string ipfsHash, address indexed issuer);
    event DocumentRevoked(bytes32 indexed docHash, address indexed revokedBy);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    error NotOwner();
    error InvalidHash();
    error IpfsHashTooLong();
    error DocumentAlreadyExists();
    error DocumentNotFound();
    error DocumentAlreadyRevoked();
    error InvalidNewOwner();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor() {
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    /// @notice Register a document hash on the blockchain.
    /// @param _docHash SHA-256 digest of the document (must be non-zero).
    /// @param _ipfsHash Optional IPFS CID of the stored copy (may be empty).
    function addDocument(bytes32 _docHash, string calldata _ipfsHash) external onlyOwner {
        if (_docHash == bytes32(0)) revert InvalidHash();
        if (bytes(_ipfsHash).length > MAX_IPFS_HASH_LENGTH) revert IpfsHashTooLong();
        if (documents[_docHash].exists) revert DocumentAlreadyExists();

        documents[_docHash] = Document({
            ipfsHash: _ipfsHash,
            issuer: msg.sender,
            timestamp: block.timestamp,
            exists: true,
            revoked: false
        });

        emit DocumentAdded(_docHash, _ipfsHash, msg.sender);
    }

    /// @notice Permanently mark a previously registered document as revoked.
    /// @dev The record is kept for auditability; a revoked hash cannot be re-added.
    function revokeDocument(bytes32 _docHash) external onlyOwner {
        Document storage doc = documents[_docHash];
        if (!doc.exists) revert DocumentNotFound();
        if (doc.revoked) revert DocumentAlreadyRevoked();

        doc.revoked = true;
        emit DocumentRevoked(_docHash, msg.sender);
    }

    /// @notice Hand the issuing authority over to a new address.
    function transferOwnership(address _newOwner) external onlyOwner {
        if (_newOwner == address(0)) revert InvalidNewOwner();

        address previousOwner = owner;
        owner = _newOwner;
        emit OwnershipTransferred(previousOwner, _newOwner);
    }

    /// @notice Check a document hash against the on-chain registry.
    /// @return isAuthentic True only if the hash is registered AND not revoked.
    /// @return ipfsHash Stored IPFS CID (empty if none or unknown hash).
    /// @return issuer Address that registered the document.
    /// @return timestamp Block timestamp of registration (0 if unknown).
    /// @return revoked True if the document was registered but later revoked.
    function verifyDocument(bytes32 _docHash)
        external
        view
        returns (
            bool isAuthentic,
            string memory ipfsHash,
            address issuer,
            uint256 timestamp,
            bool revoked
        )
    {
        Document storage doc = documents[_docHash];
        if (!doc.exists) {
            return (false, "", address(0), 0, false);
        }
        return (!doc.revoked, doc.ipfsHash, doc.issuer, doc.timestamp, doc.revoked);
    }
}
