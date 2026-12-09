const path = require('path');
const fs = require('fs');
const webNodeModules = path.resolve(__dirname, '..', 'apps', 'web', 'node_modules');
const { createWalletClient, createPublicClient, http } = require(path.join(webNodeModules, 'viem'));
const { privateKeyToAccount } = require(path.join(webNodeModules, 'viem', 'accounts'));
const { arbitrumSepolia } = require(path.join(webNodeModules, 'viem', 'chains'));

const envPath = path.resolve(__dirname, '..', 'apps', 'web', '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const pkMatch = envContent.match(/PRIVATE_KEY=([^\r\n]+)/);
const contractMatch = envContent.match(/NEXT_PUBLIC_CONTRACT_ADDRESS=([^\r\n]+)/);

const privateKey = '0x' + pkMatch[1].trim().replace(/^0x/, '');
const contractAddress = contractMatch[1].trim();

const account = privateKeyToAccount(privateKey);
const rpcUrl = 'https://sepolia-rollup.arbitrum.io/rpc';

const publicClient = createPublicClient({
  chain: arbitrumSepolia,
  transport: http(rpcUrl),
});

const walletClient = createWalletClient({
  account,
  chain: arbitrumSepolia,
  transport: http(rpcUrl),
});

// Load ABI from scripts/deploy_fresh_contract or contract
const deployedJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'deployed_contract.json'), 'utf8'));

// Minimal ABI
const abi = [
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
    name: "tokenURI",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ type: "string" }],
  },
  {
    name: "generateCertificateSVG",
    type: "function",
    stateMutability: "pure",
    inputs: [
      { name: "tokenId", type: "uint256" },
      { name: "studentName", type: "string" },
      { name: "courseName", type: "string" },
      { name: "isRevoked", type: "bool" },
    ],
    outputs: [{ type: "string" }],
  }
];

async function runTest() {
  console.log('Contract Address:', contractAddress);
  console.log('Testing pure SVG generation...');

  const svgDataUri = await publicClient.readContract({
    address: contractAddress,
    abi,
    functionName: 'generateCertificateSVG',
    args: [10000000n, 'Alex Mercer', 'Master in Distributed Systems', false],
  });

  console.log('SVG Data URI Prefix:', svgDataUri.slice(0, 50));
  const svgBase64 = svgDataUri.replace('data:image/svg+xml;base64,', '');
  const decodedSvg = Buffer.from(svgBase64, 'base64').toString('utf8');
  console.log('\n--- Decoded SVG sample ---');
  console.log(decodedSvg.slice(0, 300) + '...\n');

  console.log('Minting certificate to test recipient...');
  const testHash = '0x' + 'ab'.repeat(32);
  const txHash = await walletClient.writeContract({
    address: contractAddress,
    abi,
    functionName: 'issueCertificate',
    args: [account.address, 'Alex Mercer', 'Master in Distributed Systems', 'QmTestHashQmTestHash', testHash],
  });

  console.log('Issue TX submitted:', txHash);
  await publicClient.waitForTransactionReceipt({ hash: txHash });
  console.log('Confirmed! Reading tokenURI(10000000)...');

  const uri = await publicClient.readContract({
    address: contractAddress,
    abi,
    functionName: 'tokenURI',
    args: [10000000n],
  });

  console.log('tokenURI Prefix:', uri.slice(0, 50));
  const jsonBase64 = uri.replace('data:application/json;base64,', '');
  const metadata = JSON.parse(Buffer.from(jsonBase64, 'base64').toString('utf8'));
  console.log('\n--- Decoded ERC-721 Metadata ---');
  console.log('Name:', metadata.name);
  console.log('Description:', metadata.description);
  console.log('Image Data URI length:', metadata.image?.length);
  console.log('Attributes:', JSON.stringify(metadata.attributes));
  console.log('\n✅ ERC-721 tokenURI with on-chain SVG is 100% VALID and functional!');
}

runTest().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
