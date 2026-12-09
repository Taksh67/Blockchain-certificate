/**
 * Pinata IPFS upload helper for certificate PDF files.
 * Uses the Pinata API to pin files to IPFS and returns the CID.
 */

const PINATA_JWT = process.env.NEXT_PUBLIC_PINATA_JWT || '';
const PINATA_GATEWAY = 'https://gateway.pinata.cloud/ipfs/';

/**
 * Upload a file to IPFS via Pinata API
 * @param file - The File object to upload
 * @param fileName - Optional custom filename
 * @returns The IPFS CID (Content Identifier)
 */
export async function uploadToIPFS(file: File, fileName?: string): Promise<string> {
  if (!PINATA_JWT) {
    throw new Error('NEXT_PUBLIC_PINATA_JWT is not configured in .env');
  }

  const formData = new FormData();
  formData.append('file', file);

  const metadata = JSON.stringify({
    name: fileName || file.name,
    keyvalues: {
      type: 'certificate',
      uploadedAt: new Date().toISOString(),
    },
  });
  formData.append('pinataMetadata', metadata);

  const options = JSON.stringify({ cidVersion: 1 });
  formData.append('pinataOptions', options);

  const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${PINATA_JWT}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`Pinata upload failed: ${response.status} - ${errorData}`);
  }

  const data = await response.json();
  return data.IpfsHash as string;
}

/**
 * Compute SHA-256 hash of a file using the Web Crypto API.
 * Returns a bytes32-compatible hex string (0x-prefixed, 64 hex chars).
 */
export async function computeFileHash(file: File): Promise<`0x${string}`> {
  const arrayBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return `0x${hashHex}` as `0x${string}`;
}

/**
 * Get the public IPFS gateway URL for a CID
 */
export function getIPFSUrl(cid: string): string {
  if (!cid) return '';
  return `${PINATA_GATEWAY}${cid}`;
}
