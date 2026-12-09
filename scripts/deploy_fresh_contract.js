const fs = require('fs');
const path = require('path');
const webNodeModules = path.resolve(__dirname, '..', 'apps', 'web', 'node_modules');
const solc = require(path.join(webNodeModules, 'solc'));
const { createWalletClient, createPublicClient, http } = require(path.join(webNodeModules, 'viem'));
const { privateKeyToAccount } = require(path.join(webNodeModules, 'viem', 'accounts'));
const { arbitrumSepolia } = require(path.join(webNodeModules, 'viem', 'chains'));

// 1. Read contract source
const contractPath = path.resolve(__dirname, '..', 'contracts', 'erc721', 'CertificateNFT.sol');
const contractSource = fs.readFileSync(contractPath, 'utf8');

// 2. Custom import resolver for solc
function findImports(importPath) {
  try {
    let resolvedPath;
    if (importPath.startsWith('@openzeppelin/contracts')) {
      resolvedPath = path.resolve(__dirname, '..', 'apps', 'web', 'node_modules', importPath);
    } else {
      resolvedPath = path.resolve(path.dirname(contractPath), importPath);
    }
    return { contents: fs.readFileSync(resolvedPath, 'utf8') };
  } catch (e) {
    return { error: 'File not found: ' + importPath };
  }
}

console.log('Compiling CertificateNFT.sol with solc...');
const input = {
  language: 'Solidity',
  sources: {
    'CertificateNFT.sol': { content: contractSource },
  },
  settings: {
    viaIR: true,
    optimizer: { enabled: true, runs: 200 },
    outputSelection: {
      '*': {
        '*': ['abi', 'evm.bytecode.object'],
      },
    },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));

if (output.errors) {
  const fatalErrors = output.errors.filter(e => e.severity === 'error');
  if (fatalErrors.length > 0) {
    console.error('Compilation errors:', fatalErrors);
    process.exit(1);
  }
}

const contract = output.contracts['CertificateNFT.sol']['CertificateNFT'];
const abi = contract.abi;
const bytecode = '0x' + contract.evm.bytecode.object;

console.log('✓ Compilation successful!');
console.log('Bytecode size:', bytecode.length, 'chars');

// 3. Setup Wallet & Network
const envPath = path.resolve(__dirname, '..', 'apps', 'web', '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const pkMatch = envContent.match(/PRIVATE_KEY=([^\r\n]+)/);
const adminMatch = envContent.match(/NEXT_PUBLIC_ADMIN_ADDRESS=([^\r\n]+)/);

const privateKey = '0x' + pkMatch[1].trim().replace(/^0x/, '');
const superAdmin = (adminMatch ? adminMatch[1].trim() : '0xd4206e7695A8562ED86CCF2AC4301b951A1AC246');

const account = privateKeyToAccount(privateKey);
console.log('Deployer Wallet:', account.address);
console.log('Constructor superAdmin:', superAdmin);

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

async function deploy() {
  console.log('Submitting deployment transaction to Arbitrum Sepolia...');
  const txHash = await walletClient.deployContract({
    abi,
    bytecode,
    args: [superAdmin],
  });

  console.log('Deployment TX submitted:', txHash);
  console.log('Waiting for transaction confirmation...');

  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  const contractAddress = receipt.contractAddress;

  console.log('\n🎉 NEW CONTRACT DEPLOYED SUCCESSFULLY!');
  console.log('Contract Address:', contractAddress);
  console.log('Block Number:', receipt.blockNumber);

  // Update apps/web/.env
  let updatedEnv = envContent.replace(
    /NEXT_PUBLIC_CONTRACT_ADDRESS=[^\r\n]+/,
    `NEXT_PUBLIC_CONTRACT_ADDRESS=${contractAddress}`
  );
  fs.writeFileSync(envPath, updatedEnv, 'utf8');
  console.log('✓ Updated apps/web/.env with new contract address');

  // Also write to an artifact or json for reference
  fs.writeFileSync(
    path.resolve(__dirname, 'deployed_contract.json'),
    JSON.stringify({ address: contractAddress, txHash, network: 'arbitrum-sepolia', deployedAt: new Date().toISOString() }, null, 2)
  );
}

deploy().catch(err => {
  console.error('Deployment failed:', err);
  process.exit(1);
});
