"use client";

import Link from "next/link";
import { useAccount, useReadContract } from "wagmi";
import { useState } from "react";
import { CERTIFICATE_ABI, CONTRACT_ADDRESS } from "@/lib/contract";
import { getIPFSUrl } from "@/lib/pinata";

function CertificateCard({ tokenId }: { tokenId: bigint }) {
  const { data: certData, isLoading } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "certificates",
    args: [tokenId],
  });

  const { data: uriData } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "tokenURI",
    args: [tokenId],
  });

  type CertTuple = readonly [string, string, string, `0x${string}`, bigint, boolean];
  const cert = certData as CertTuple | undefined;

  let imageUri: string | null = null;
  if (typeof uriData === "string" && uriData.startsWith("data:application/json;base64,")) {
    try {
      const jsonStr = atob(uriData.replace("data:application/json;base64,", ""));
      const parsed = JSON.parse(jsonStr);
      if (parsed.image) {
        imageUri = parsed.image;
      }
    } catch {
      // fallback
    }
  }

  if (isLoading) {
    return (
      <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl animate-pulse">
        <div className="h-4 bg-slate-800 rounded w-1/3 mb-2"></div>
        <div className="h-3 bg-slate-800 rounded w-1/2"></div>
      </div>
    );
  }

  if (!cert || !cert[0]) {
    return null;
  }

  const [studentName, courseName, ipfsCID, docHash, issueDate, revoked] = cert;
  const dateStr = Number(issueDate) > 0 ? new Date(Number(issueDate) * 1000).toLocaleDateString(undefined, { dateStyle: "medium" }) : "N/A";

  return (
    <div className="p-6 bg-slate-900/80 border border-slate-800 rounded-2xl backdrop-blur-md shadow-xl hover:border-blue-500/40 transition space-y-4">
      {/* On-Chain Dynamic SVG Visual Badge */}
      {imageUri && (
        <div className="relative rounded-xl overflow-hidden border border-slate-800/80 shadow-lg bg-slate-950/80 group">
          <img
            src={imageUri}
            alt={`Certificate #${tokenId}`}
            className="w-full h-auto object-contain transition duration-300 group-hover:scale-[1.01]"
          />
        </div>
      )}

      <div className="flex items-start justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400 bg-purple-500/10 px-2.5 py-0.5 rounded-full border border-purple-500/20">
            Soulbound Credential
          </span>
          <h3 className="text-lg font-bold text-white mt-2">{courseName}</h3>
          <p className="text-xs text-slate-400">Awarded to <span className="text-slate-200 font-semibold">{studentName}</span></p>
        </div>
        <div className="text-right">
          <span className="font-mono text-xs text-slate-400 block">Token ID</span>
          <span className="font-mono text-emerald-400 font-bold text-sm">#{tokenId.toString()}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800/80">
        <div>
          <span className="text-slate-500 block">Status</span>
          <span className={`font-semibold ${revoked ? "text-red-400" : "text-emerald-400"}`}>
            {revoked ? "Revoked" : "Authentic (Locked)"}
          </span>
        </div>
        <div>
          <span className="text-slate-500 block">Issue Date</span>
          <span className="text-slate-300">{dateStr}</span>
        </div>
      </div>

      {docHash && (
        <div className="text-xs">
          <span className="text-slate-500 block mb-0.5">SHA-256 Fingerprint:</span>
          <p className="font-mono text-[11px] text-slate-400 truncate">{docHash}</p>
        </div>
      )}

      <div className="flex items-center gap-3 pt-2">
        {ipfsCID && (
          <a
            href={getIPFSUrl(ipfsCID)}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition"
          >
            Download Official PDF ↗
          </a>
        )}
        <Link
          href={`/verify?tokenId=${tokenId.toString()}`}
          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
        >
          Verify Authenticity ↗
        </Link>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { address, isConnected, isConnecting } = useAccount();
  const [copied, setCopied] = useState(false);

  // Fetch student certificates
  const { data: certificateIds, isLoading: isCertsLoading } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "getStudentCertificates",
    args: address ? [address] : undefined,
    query: {
      enabled: Boolean(
        isConnected &&
        !!address &&
        CONTRACT_ADDRESS &&
        CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000"
      ),
    },
  });

  const copyToClipboard = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-800 p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mx-auto mb-4 text-3xl">
            🎓
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Student Credential Portal</h2>
          <p className="text-slate-400 text-sm mb-6">
            Connect your MetaMask wallet to view your soulbound academic credentials and certificates.
          </p>
          {isConnecting && <p className="text-blue-400 text-sm">Connecting...</p>}
        </div>
      </div>
    );
  }

  const tokenList = (certificateIds as readonly bigint[]) || [];

  return (
    <div className="min-h-screen p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <span className="inline-block text-xs font-semibold uppercase tracking-wider text-purple-400 bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/20 mb-3">
          Student Portal
        </span>
        <h1 className="text-3xl font-bold text-white tracking-tight">My Credentials & Profile</h1>
        <p className="text-slate-400 text-sm mt-1">
          Your permanent, non-transferable academic certificates secured on Ethereum.
        </p>
      </div>

      {/* Wallet Summary Card */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-2xl font-bold text-white shadow-lg">
              🎓
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Connected Student Wallet</span>
              <p className="font-mono text-sm text-white break-all">{address}</p>
            </div>
          </div>
          <button
            onClick={copyToClipboard}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition border border-slate-700"
          >
            {copied ? "✓ Copied!" : "📋 Copy Address"}
          </button>
        </div>
      </div>

      {/* Certificate Collection */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">
            My Soulbound Certificates ({tokenList.length})
          </h2>
        </div>

        {isCertsLoading && (
          <div className="p-8 text-center bg-slate-900/60 border border-slate-800 rounded-2xl backdrop-blur-md">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-400 mx-auto mb-3"></div>
            <p className="text-slate-400 text-xs">Querying your credentials on-chain...</p>
          </div>
        )}

        {!isCertsLoading && tokenList.length === 0 && (
          <div className="p-10 text-center bg-slate-900/50 border border-slate-800 rounded-2xl backdrop-blur-md space-y-3">
            <div className="text-3xl">📂</div>
            <h3 className="text-base font-semibold text-white">No Certificates Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No soulbound certificates have been issued to this wallet address yet. Once your university mints your credential, it will appear here permanently.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4">
          {tokenList.map((id) => (
            <CertificateCard key={id.toString()} tokenId={id} />
          ))}
        </div>
      </div>
    </div>
  );
}
