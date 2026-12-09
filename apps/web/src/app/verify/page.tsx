"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useReadContract } from "wagmi";
import { CERTIFICATE_ABI, CONTRACT_ADDRESS } from "@/lib/contract";
import { computeFileHash, getIPFSUrl } from "@/lib/pinata";

function VerifyCertificateContent() {
  const searchParams = useSearchParams();

  // Mode: "file" or "manual"
  const [activeTab, setActiveTab] = useState<"file" | "manual">("file");

  // File state
  const [file, setFile] = useState<File | null>(null);
  const [computedHash, setComputedHash] = useState<`0x${string}` | null>(null);
  const [isHashing, setIsHashing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Manual input state (Hash or Token ID)
  const [manualInput, setManualInput] = useState("");
  const [activeSearchHash, setActiveSearchHash] = useState<`0x${string}` | null>(null);
  const [activeSearchTokenId, setActiveSearchTokenId] = useState<bigint | null>(null);

  // Check URL query parameters
  useEffect(() => {
    const urlTokenId = searchParams.get("tokenId");
    const urlHash = searchParams.get("hash");
    if (urlHash && urlHash.startsWith("0x") && urlHash.length === 66) {
      setActiveTab("manual");
      setManualInput(urlHash);
      setActiveSearchHash(urlHash as `0x${string}`);
      setActiveSearchTokenId(null);
    } else if (urlTokenId && /^\d+$/.test(urlTokenId)) {
      setActiveTab("manual");
      setManualInput(urlTokenId);
      setActiveSearchTokenId(BigInt(urlTokenId));
      setActiveSearchHash(null);
    }
  }, [searchParams]);

  // Handle PDF file selection & instant SHA-256 calculation
  const handleFileDrop = async (selectedFile: File) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    setIsHashing(true);
    try {
      const hash = await computeFileHash(selectedFile);
      setComputedHash(hash);
      setActiveSearchHash(hash);
      setActiveSearchTokenId(null);
    } catch (err) {
      console.error("Failed to hash file", err);
    } finally {
      setIsHashing(false);
    }
  };

  // Handle manual input search
  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = manualInput.trim();
    if (clean.startsWith("0x") && clean.length === 66) {
      setActiveSearchHash(clean as `0x${string}`);
      setActiveSearchTokenId(null);
      setComputedHash(null);
    } else if (/^\d+$/.test(clean)) {
      setActiveSearchTokenId(BigInt(clean));
      setActiveSearchHash(null);
      setComputedHash(null);
    } else {
      alert("Please enter a valid 64-char hex document hash (0x...) or a numerical Token ID.");
    }
  };

  // 1. Query by Document Hash: verifyByHash(bytes32)
  const {
    data: hashVerifyData,
    isLoading: isHashLoading,
    isError: isHashError,
  } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "verifyByHash",
    args: activeSearchHash ? [activeSearchHash] : undefined,
    query: {
      enabled: Boolean(
        CONTRACT_ADDRESS &&
        CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000" &&
        activeSearchHash
      ),
    },
  });

  // 2. Query by Token ID: getCertificate(uint256)
  const {
    data: tokenVerifyData,
    isLoading: isTokenLoading,
    isError: isTokenError,
  } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "certificates",
    args: activeSearchTokenId !== null ? [activeSearchTokenId] : undefined,
    query: {
      enabled: Boolean(
        CONTRACT_ADDRESS &&
        CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000" &&
        activeSearchTokenId !== null
      ),
    },
  });

  const isLoading = isHashing || isHashLoading || isTokenLoading;

  // Format hash result tuple: [isValid, tokenId, student, studentName, courseName, ipfsCID, issueDate]
  type HashResult = readonly [boolean, bigint, string, string, string, string, bigint];
  const hashResult = hashVerifyData as HashResult | undefined;

  // Format token result tuple: [studentName, courseName, ipfsCID, docHash, issueDate, revoked]
  type TokenResult = readonly [string, string, string, `0x${string}`, bigint, boolean];
  const tokenResult = tokenVerifyData as TokenResult | undefined;

  const hasSearched = Boolean(activeSearchHash || activeSearchTokenId !== null);

  // Determine certificate fields from whichever query succeeded
  let certFound = false;
  let isValid = false;
  let studentName = "";
  let courseName = "";
  let ipfsCID = "";
  let docHash = "";
  let tokenId = "";
  let issueDateStr = "";

  if (hashResult && hashResult[1] && hashResult[1] > 0n) {
    certFound = true;
    isValid = hashResult[0];
    tokenId = hashResult[1].toString();
    studentName = hashResult[3];
    courseName = hashResult[4];
    ipfsCID = hashResult[5];
    const ts = Number(hashResult[6]);
    issueDateStr = ts > 0 ? new Date(ts * 1000).toLocaleDateString(undefined, { dateStyle: "long" }) : "N/A";
    docHash = activeSearchHash || "";
  } else if (tokenResult && tokenResult[0]) {
    certFound = true;
    isValid = !tokenResult[5];
    tokenId = activeSearchTokenId ? activeSearchTokenId.toString() : "";
    studentName = tokenResult[0];
    courseName = tokenResult[1];
    ipfsCID = tokenResult[2];
    docHash = tokenResult[3];
    const ts = Number(tokenResult[4]);
    issueDateStr = ts > 0 ? new Date(ts * 1000).toLocaleDateString(undefined, { dateStyle: "long" }) : "N/A";
  }

  const isContractConfigured = CONTRACT_ADDRESS && CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000";

  // Query tokenURI to get on-chain SVG image badge
  const tokenIdBigInt = tokenId ? BigInt(tokenId) : undefined;
  const { data: uriData } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "tokenURI",
    args: tokenIdBigInt ? [tokenIdBigInt] : undefined,
    query: {
      enabled: Boolean(isContractConfigured && tokenIdBigInt),
    },
  });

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

  return (
    <div className="min-h-screen p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <span className="inline-block text-xs font-semibold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 mb-3">
          Zero-Gas Public Verifier
        </span>
        <h1 className="text-3xl font-bold text-white tracking-tight">Cryptographic Certificate Verification</h1>
        <p className="text-slate-400 text-sm mt-1">
          Verify digital credentials directly on the Ethereum blockchain. No wallet connection or gas fees required.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 bg-slate-900/80 backdrop-blur border border-slate-800 rounded-2xl mb-8 w-fit">
        <button
          onClick={() => setActiveTab("file")}
          className={`px-5 py-2.5 rounded-xl text-xs font-semibold transition ${
            activeTab === "file"
              ? "bg-emerald-500 text-black shadow-lg"
              : "text-slate-400 hover:text-white"
          }`}
        >
          📄 Drop Certificate PDF (Zero Gas)
        </button>
        <button
          onClick={() => setActiveTab("manual")}
          className={`px-5 py-2.5 rounded-xl text-xs font-semibold transition ${
            activeTab === "manual"
              ? "bg-emerald-500 text-black shadow-lg"
              : "text-slate-400 hover:text-white"
          }`}
        >
          🔍 Search by Token ID / Hash
        </button>
      </div>

      {/* Mode 1: Drag & Drop PDF */}
      {activeTab === "file" && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl mb-8 space-y-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFileDrop(e.dataTransfer.files[0]);
              }
            }}
            className="border-2 border-dashed border-slate-700 hover:border-emerald-500/70 bg-slate-950/60 rounded-2xl p-10 text-center cursor-pointer transition group"
          >
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileDrop(e.target.files[0]);
                }
              }}
            />
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-4 text-3xl group-hover:scale-105 transition">
              🛡️
            </div>
            {file ? (
              <div>
                <p className="text-base font-semibold text-white">{file.name}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {(file.size / 1024).toFixed(1)} KB — Drop a different PDF to re-verify
                </p>
              </div>
            ) : (
              <div>
                <p className="text-base font-medium text-slate-200">
                  Drag and drop the official candidate PDF certificate here
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Or <span className="text-emerald-400 underline font-medium">browse local files</span>. The file never leaves your browser; its SHA-256 fingerprint is calculated locally.
                </p>
              </div>
            )}
          </div>

          {computedHash && (
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Locally Computed SHA-256 Fingerprint
              </span>
              <p className="font-mono text-xs text-emerald-400 break-all">{computedHash}</p>
            </div>
          )}
        </div>
      )}

      {/* Mode 2: Manual Search Input */}
      {activeTab === "manual" && (
        <form onSubmit={handleManualSearch} className="mb-8">
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl flex flex-col md:flex-row gap-3">
            <input
              type="text"
              placeholder="Enter 8-digit Token ID or Document SHA-256 Hash (0x...)"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm font-mono text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition"
              required
            />
            <button
              type="submit"
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm rounded-xl transition shadow-lg shadow-emerald-500/20"
            >
              Verify Record
            </button>
          </div>
        </form>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <div className="p-8 text-center bg-slate-900/60 border border-slate-800 rounded-2xl backdrop-blur-md mb-8">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-400 mx-auto mb-3"></div>
          <p className="text-slate-300 text-sm font-medium">
            {isHashing ? "Hashing document locally..." : "Querying smart contract on-chain ledger..."}
          </p>
        </div>
      )}

      {/* Result Card: AUTHENTIC */}
      {!isLoading && certFound && isValid && (
        <div className="p-8 bg-emerald-950/30 border border-emerald-500/40 rounded-2xl backdrop-blur-md shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-2xl">
              ✓
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Authentic Credential Verified
                <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30 font-semibold">
                  ON-CHAIN
                </span>
              </h2>
              <p className="text-xs text-emerald-400/80">
                The cryptographic document fingerprint matches the immutable blockchain record.
              </p>
            </div>
          </div>

          {/* On-Chain Dynamic SVG Visual Badge */}
          {imageUri && (
            <div className="rounded-xl overflow-hidden border border-emerald-500/30 bg-slate-950/80 shadow-2xl max-w-lg mx-auto">
              <img
                src={imageUri}
                alt={`Certificate #${tokenId}`}
                className="w-full h-auto object-contain"
              />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-500 block">Student Name</span>
              <p className="text-white font-semibold text-sm">{studentName}</p>
            </div>

            <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-500 block">Course / Qualification</span>
              <p className="text-white font-semibold text-sm">{courseName}</p>
            </div>

            <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-500 block">Token ID</span>
              <p className="font-mono text-emerald-400 font-bold text-sm">#{tokenId}</p>
            </div>

            <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 space-y-1">
              <span className="text-slate-500 block">Issue Date</span>
              <p className="text-slate-300 font-semibold text-sm">{issueDateStr}</p>
            </div>

            {ipfsCID && (
              <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 space-y-1 md:col-span-2">
                <span className="text-slate-500 block">Original Document on IPFS</span>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="font-mono text-slate-300 truncate text-xs">{ipfsCID}</span>
                  <a
                    href={getIPFSUrl(ipfsCID)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 rounded-lg font-semibold text-xs border border-blue-500/40 transition whitespace-nowrap"
                  >
                    View Official PDF ↗
                  </a>
                </div>
              </div>
            )}

            {docHash && (
              <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 space-y-1 md:col-span-2">
                <span className="text-slate-500 block">SHA-256 Document Fingerprint</span>
                <p className="font-mono text-slate-400 break-all">{docHash}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Result Card: REVOKED */}
      {!isLoading && certFound && !isValid && (
        <div className="p-8 bg-red-950/30 border border-red-500/40 rounded-2xl backdrop-blur-md shadow-2xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center text-2xl">
              ⚠️
            </div>
            <div>
              <h2 className="text-xl font-bold text-red-300">Certificate Revoked</h2>
              <p className="text-xs text-red-400/80">
                This credential was officially revoked by the issuing institution.
              </p>
            </div>
          </div>
          <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 text-xs space-y-2">
            <p><strong className="text-slate-400">Student:</strong> {studentName}</p>
            <p><strong className="text-slate-400">Course:</strong> {courseName}</p>
            <p><strong className="text-slate-400">Token ID:</strong> #{tokenId}</p>
          </div>
        </div>
      )}

      {/* Result Card: NOT FOUND */}
      {!isLoading && hasSearched && !certFound && (isHashError || isTokenError || true) && (
        <div className="p-8 bg-amber-950/30 border border-amber-500/40 rounded-2xl backdrop-blur-md shadow-2xl text-center space-y-3">
          <div className="text-3xl">❌</div>
          <h2 className="text-lg font-bold text-amber-300">No Matching Certificate Found</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            The provided document hash or token ID was not found on the smart contract. This document may be fraudulent, altered, or issued on a different contract.
          </p>
          {!isContractConfigured && (
            <p className="text-xs text-amber-400/90 pt-2">
              Note: <code className="bg-slate-900 px-1 rounded">NEXT_PUBLIC_CONTRACT_ADDRESS</code> is not configured or contract has not been deployed yet.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="p-8 text-white">Loading verification interface...</div>}>
      <VerifyCertificateContent />
    </Suspense>
  );
}
