import type { Address } from '@/types';

const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;

if (!contractAddress) {
  console.warn(
    'WARNING: NEXT_PUBLIC_CONTRACT_ADDRESS is not set in .env. ' +
    'Please deploy the CertificateNFT contract and add the address to your environment variables.'
  );
}

export const CONTRACT_ADDRESS = (contractAddress || '0x0000000000000000000000000000000000000000') as Address;

export const ISSUER_ROLE = '0x114e74f6ea3bd819998f78687bfcb11b140da08e9b7d222fa9c1f1ba1f2aa122' as `0x${string}`;
export const DEFAULT_ADMIN_ROLE = '0x0000000000000000000000000000000000000000000000000000000000000000' as `0x${string}`;

/**
 * ABI for the production CertificateNFT contract.
 * Soulbound ERC-721 + AccessControl + IPFS + SHA-256 document hash verification.
 */
export const CERTIFICATE_ABI = [
  // ============ WRITE FUNCTIONS ============
  {
    name: "issueCertificate",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "recipient", type: "address" },
      { name: "studentName", type: "string" },
      { name: "courseName", type: "string" },
      { name: "ipfsCID", type: "string" },
      { name: "docHash", type: "bytes32" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "revokeCertificate",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [],
  },

  // ============ READ / VERIFY FUNCTIONS ============
  {
    name: "verifyByHash",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "docHash", type: "bytes32" }],
    outputs: [
      { name: "isValid", type: "bool" },
      { name: "tokenId", type: "uint256" },
      { name: "student", type: "address" },
      { name: "studentName", type: "string" },
      { name: "courseName", type: "string" },
      { name: "ipfsCID", type: "string" },
      { name: "issueDate", type: "uint256" },
    ],
  },
  {
    name: "certificates",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [
      { name: "studentName", type: "string" },
      { name: "courseName", type: "string" },
      { name: "ipfsCID", type: "string" },
      { name: "docHash", type: "bytes32" },
      { name: "issueDate", type: "uint256" },
      { name: "revoked", type: "bool" },
    ],
  },
  {
    name: "getStudentCertificates",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "student", type: "address" }],
    outputs: [{ type: "uint256[]" }],
  },
  {
    name: "hashToTokenId",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "docHash", type: "bytes32" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "tokenURI",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ type: "string" }],
  },
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "ownerOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ type: "address" }],
  },
  {
    name: "name",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "string" }],
  },
  {
    name: "symbol",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "string" }],
  },
  {
    name: "supportsInterface",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "interfaceId", type: "bytes4" }],
    outputs: [{ type: "bool" }],
  },

  // ============ ACCESS CONTROL ============
  {
    name: "ISSUER_ROLE",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "bytes32" }],
  },
  {
    name: "DEFAULT_ADMIN_ROLE",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "bytes32" }],
  },
  {
    name: "hasRole",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "role", type: "bytes32" },
      { name: "account", type: "address" },
    ],
    outputs: [{ type: "bool" }],
  },
  {
    name: "grantRole",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "role", type: "bytes32" },
      { name: "account", type: "address" },
    ],
    outputs: [],
  },
  {
    name: "revokeRole",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "role", type: "bytes32" },
      { name: "account", type: "address" },
    ],
    outputs: [],
  },

  // ============ EVENTS ============
  {
    name: "CertificateIssued",
    type: "event",
    inputs: [
      { name: "tokenId", type: "uint256", indexed: true },
      { name: "recipient", type: "address", indexed: true },
      { name: "docHash", type: "bytes32", indexed: true },
      { name: "studentName", type: "string", indexed: false },
      { name: "courseName", type: "string", indexed: false },
      { name: "ipfsCID", type: "string", indexed: false },
    ],
  },
  {
    name: "CertificateRevoked",
    type: "event",
    inputs: [
      { name: "tokenId", type: "uint256", indexed: true },
    ],
  },
  {
    name: "Transfer",
    type: "event",
    inputs: [
      { name: "from", type: "address", indexed: true },
      { name: "to", type: "address", indexed: true },
      { name: "tokenId", type: "uint256", indexed: true },
    ],
  },
  {
    name: "RoleGranted",
    type: "event",
    inputs: [
      { name: "role", type: "bytes32", indexed: true },
      { name: "account", type: "address", indexed: true },
      { name: "sender", type: "address", indexed: true },
    ],
  },
] as const;
