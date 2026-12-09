const path = require('path');
const fs = require('fs');
const webNodeModules = path.resolve(__dirname, '..', 'apps', 'web', 'node_modules');
const { createPublicClient, http, keccak256, stringToBytes } = require(path.join(webNodeModules, 'viem'));
const { arbitrumSepolia } = require(path.join(webNodeModules, 'viem', 'chains'));

const rpcUrl = 'https://sepolia-rollup.arbitrum.io/rpc';
const contractAddress = '0xa17ebaf564ea1a93e9cca0af9c00c7e287961059';
const callerAddress = '0xd4206e7695A8562ED86CCF2AC4301b951A1AC246';
const docHash = '0xdbac642b228cd02b9f441b037aac5fc4cea581c0b449af3e1b98fb76388ffaca';

const publicClient = createPublicClient({
  chain: arbitrumSepolia,
  transport: http(rpcUrl),
});

const abi = [
  {
    name: "hasRole",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "role", type: "bytes32" },
      { name: "account", type: "address" }
    ],
    outputs: [{ type: "bool" }]
  },
  {
    name: "hashToTokenId",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "docHash", type: "bytes32" }],
    outputs: [{ type: "uint256" }]
  },
  {
    name: "DEFAULT_ADMIN_ROLE",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "bytes32" }]
  },
  {
    name: "ISSUER_ROLE",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "bytes32" }]
  },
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
  }
];

async function check() {
  console.log('Contract:', contractAddress);
  console.log('Caller:', callerAddress);

  const issuerRole = await publicClient.readContract({
    address: contractAddress,
    abi,
    functionName: 'ISSUER_ROLE',
  });
  console.log('ISSUER_ROLE on contract:', issuerRole);

  const hasIssuer = await publicClient.readContract({
    address: contractAddress,
    abi,
    functionName: 'hasRole',
    args: [issuerRole, callerAddress],
  });
  console.log('Caller has ISSUER_ROLE:', hasIssuer);

  const existingTokenForHash = await publicClient.readContract({
    address: contractAddress,
    abi,
    functionName: 'hashToTokenId',
    args: [docHash],
  });
  console.log('Token ID for docHash (' + docHash + '):', existingTokenForHash.toString());

  console.log('\n--- Simulating issueCertificate with docHash ---');
  try {
    const sim = await publicClient.simulateContract({
      account: callerAddress,
      address: contractAddress,
      abi,
      functionName: 'issueCertificate',
      args: [
        callerAddress,
        'Taksh Padmani',
        'Web3 Development',
        'QmTestCID',
        docHash,
      ],
    });
    console.log('Simulation success:', sim);
  } catch (err) {
    console.error('SIMULATION FAILED WITH ERROR:');
    console.error(err.message || err);
  }

  console.log('\n--- Simulating issueCertificate with a FRESH docHash ---');
  const freshHash = '0x' + '12'.repeat(32);
  try {
    const sim2 = await publicClient.simulateContract({
      account: callerAddress,
      address: contractAddress,
      abi,
      functionName: 'issueCertificate',
      args: [
        callerAddress,
        'Taksh Padmani',
        'Web3 Development',
        'QmTestCID',
        freshHash,
      ],
    });
    console.log('Fresh hash simulation success! Result tokenId:', sim2.result.toString());

    // Also estimate gas for fresh hash
    const gas = await publicClient.estimateContractGas({
      account: callerAddress,
      address: contractAddress,
      abi,
      functionName: 'issueCertificate',
      args: [
        callerAddress,
        'Taksh Padmani',
        'Web3 Development',
        'QmTestCID',
        freshHash,
      ],
    });
    console.log('Estimated gas for fresh hash:', gas.toString());
  } catch (err) {
    console.error('Fresh hash simulation failed:', err.message || err);
  }
}

check().catch(console.error);
