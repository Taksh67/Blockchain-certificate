// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Strings.sol";
import "@openzeppelin/contracts/utils/Base64.sol";

/**
 * @title CertificateNFT
 * @notice Soulbound academic certificate system using IPFS & SHA-256 document hashing.
 */
contract CertificateNFT is ERC721, AccessControl {
    using Strings for uint256;

    // ============ ROLES & CONSTANTS ============
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");
    uint256 private _nextTokenId = 10000000; // 8-digit auto-incrementing ID

    // ============ DATA STRUCTURES ============
    struct Certificate {
        string studentName;
        string courseName;
        string ipfsCID;     // Pointer to PDF on IPFS
        bytes32 docHash;    // SHA-256 fingerprint of the raw PDF file
        uint256 issueDate;
        bool revoked;
    }

    // TokenID => Certificate Struct
    mapping(uint256 => Certificate) public certificates;

    // SHA-256 Hash => TokenID (O(1) instant verification lookup)
    mapping(bytes32 => uint256) public hashToTokenId;

    // Student Address => Array of owned TokenIDs
    mapping(address => uint256[]) private _studentCertificates;

    // ============ EVENTS ============
    event CertificateIssued(
        uint256 indexed tokenId,
        address indexed recipient,
        bytes32 indexed docHash,
        string studentName,
        string courseName,
        string ipfsCID
    );
    event CertificateRevoked(uint256 indexed tokenId);

    // ============ CONSTRUCTOR ============
    constructor(address superAdmin) ERC721("Academic Certificate", "CERT") {
        require(superAdmin != address(0), "Invalid super admin address");
        // Assign Super Admin permissions to website owner
        _grantRole(DEFAULT_ADMIN_ROLE, superAdmin);
        _grantRole(ISSUER_ROLE, superAdmin); // Optional: allows Super Admin to also issue
    }

    // ============ CERTIFICATE ISSUANCE ============

    /**
     * @notice Issue a new non-transferable academic certificate
     */
    function issueCertificate(
        address recipient,
        string memory studentName,
        string memory courseName,
        string memory ipfsCID,
        bytes32 docHash
    ) external onlyRole(ISSUER_ROLE) returns (uint256) {
        require(recipient != address(0), "Invalid recipient address");
        require(bytes(studentName).length > 0, "Student name required");
        require(bytes(courseName).length > 0, "Course name required");
        require(docHash != bytes32(0), "Invalid document hash");
        require(hashToTokenId[docHash] == 0, "Certificate document hash already registered");

        uint256 tokenId = _nextTokenId;
        _nextTokenId++;

        _safeMint(recipient, tokenId);

        certificates[tokenId] = Certificate({
            studentName: studentName,
            courseName: courseName,
            ipfsCID: ipfsCID,
            docHash: docHash,
            issueDate: block.timestamp,
            revoked: false
        });

        hashToTokenId[docHash] = tokenId;
        _studentCertificates[recipient].push(tokenId);

        emit CertificateIssued(tokenId, recipient, docHash, studentName, courseName, ipfsCID);
        return tokenId;
    }

    // ============ REVOCATION ============

    function revokeCertificate(uint256 tokenId) external onlyRole(ISSUER_ROLE) {
        require(_ownerOf(tokenId) != address(0), "Certificate non-existent");
        require(!certificates[tokenId].revoked, "Already revoked");

        certificates[tokenId].revoked = true;
        emit CertificateRevoked(tokenId);
    }

    // ============ LOOKUP & VERIFICATION ============

    /// @notice Fast verification endpoint by document SHA-256 hash
    function verifyByHash(bytes32 docHash)
        external
        view
        returns (
            bool isValid,
            uint256 tokenId,
            address student,
            string memory studentName,
            string memory courseName,
            string memory ipfsCID,
            uint256 issueDate
        )
    {
        tokenId = hashToTokenId[docHash];
        require(tokenId != 0, "Certificate hash not found");

        Certificate memory cert = certificates[tokenId];
        isValid = !cert.revoked;
        student = ownerOf(tokenId);

        return (
            isValid,
            tokenId,
            student,
            cert.studentName,
            cert.courseName,
            cert.ipfsCID,
            cert.issueDate
        );
    }

    function getStudentCertificates(address student) external view returns (uint256[] memory) {
        return _studentCertificates[student];
    }

    /**
     * @notice Generates a rich on-chain dynamic SVG certificate image
     */
    function generateCertificateSVG(
        uint256 tokenId,
        string memory studentName,
        string memory courseName,
        bool isRevoked
    ) public pure returns (string memory) {
        string memory statusBadge = isRevoked
            ? '<rect x="420" y="24" width="140" height="28" rx="6" fill="#ef4444" fill-opacity="0.2" stroke="#ef4444" stroke-width="1"/><text x="490" y="42" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="#f87171" text-anchor="middle" letter-spacing="1">REVOKED</text>'
            : '<rect x="420" y="24" width="140" height="28" rx="6" fill="#10b981" fill-opacity="0.15" stroke="#10b981" stroke-width="1"/><text x="490" y="42" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="#34d399" text-anchor="middle" letter-spacing="1">VERIFIED ON-CHAIN</text>';

        string memory svg = string(
            abi.encodePacked(
                '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" width="100%" height="100%">',
                '<defs>',
                '<linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
                '<stop offset="0%" stop-color="#0a0f1d"/>',
                '<stop offset="100%" stop-color="#030712"/>',
                '</linearGradient>',
                '<linearGradient id="borderGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
                '<stop offset="0%" stop-color="#38bdf8"/>',
                '<stop offset="50%" stop-color="#818cf8"/>',
                '<stop offset="100%" stop-color="#c084fc"/>',
                '</linearGradient>',
                '<pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">',
                '<path d="M 20 0 L 0 0 0 20" fill="none" stroke="#ffffff" stroke-width="0.5" stroke-opacity="0.04"/>',
                '</pattern>',
                '</defs>',
                '<rect width="600" height="400" rx="16" fill="url(#bgGrad)"/>',
                '<rect width="600" height="400" rx="16" fill="url(#grid)"/>',
                '<rect x="12" y="12" width="576" height="376" rx="12" fill="none" stroke="url(#borderGrad)" stroke-width="1.5" stroke-opacity="0.8"/>',
                statusBadge,
                '<text x="40" y="44" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="#38bdf8" letter-spacing="2">ACADEMIC CREDENTIAL</text>',
                '<text x="40" y="115" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="500" fill="#94a3b8">This is to certify that</text>',
                '<text x="40" y="160" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="800" fill="#ffffff">', studentName, '</text>',
                '<text x="40" y="200" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="500" fill="#94a3b8">has successfully completed the curriculum for</text>',
                '<text x="40" y="240" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" fill="#38bdf8">', courseName, '</text>',
                '<line x1="40" y1="280" x2="560" y2="280" stroke="#334155" stroke-width="1"/>',
                '<text x="40" y="325" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" fill="#64748b">CERTIFICATE ID</text>',
                '<text x="40" y="348" font-family="monospace" font-size="13" font-weight="700" fill="#cbd5e1">#', tokenId.toString(), '</text>',
                '<text x="240" y="325" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" fill="#64748b">TOKEN TYPE</text>',
                '<text x="240" y="348" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700" fill="#a855f7">SOULBOUND (NON-TRANSFERABLE)</text>',
                '<text x="560" y="348" font-family="monospace" font-size="11" fill="#475569" text-anchor="end">ARBITRUM SEPOLIA</text>',
                '</svg>'
            )
        );

        return string(abi.encodePacked("data:image/svg+xml;base64,", Base64.encode(bytes(svg))));
    }

    /// @notice Dynamic JSON Metadata output compatible with standard Web3 wallets (MetaMask, OpenSea, etc.)
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "Certificate non-existent");
        Certificate memory cert = certificates[tokenId];

        string memory imageURI = generateCertificateSVG(
            tokenId,
            cert.studentName,
            cert.courseName,
            cert.revoked
        );

        string memory json = string(
            abi.encodePacked(
                '{"name": "Certificate #', tokenId.toString(), '",',
                '"description": "Official Academic Certificate for ', cert.studentName, '",',
                '"image": "', imageURI, '",',
                '"external_url": "https://gateway.pinata.cloud/ipfs/', cert.ipfsCID, '",',
                '"attributes": [',
                    '{"trait_type": "Student", "value": "', cert.studentName, '"},',
                    '{"trait_type": "Course", "value": "', cert.courseName, '"},',
                    '{"trait_type": "Status", "value": "', cert.revoked ? "Revoked" : "Valid", '"}',
                ']}'
            )
        );

        return string(abi.encodePacked("data:application/json;base64,", Base64.encode(bytes(json))));
    }

    // ============ SOULBOUND TOKEN LOGIC ============

    /**
     * @dev Block user-to-user transfers. Permits minting (from == 0) and burning (to == 0).
     */
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            revert("SoulboundToken: Academic certificates cannot be transferred");
        }
        return super._update(to, tokenId, auth);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
