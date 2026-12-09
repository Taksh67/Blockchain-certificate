"use client";

import { useState, useEffect, useRef } from "react";
import { useWriteContract, useAccount, useReadContract, useWaitForTransactionReceipt } from "wagmi";
import { CERTIFICATE_ABI, CONTRACT_ADDRESS, ISSUER_ROLE, DEFAULT_ADMIN_ROLE } from "@/lib/contract";
import { uploadToIPFS, computeFileHash, getIPFSUrl } from "@/lib/pinata";
import Link from "next/link";
import ErrorBlock from "@/components/ui/error-4";

export default function IssueCertificatePage() {
  const { isConnected, address, isConnecting } = useAccount();
  const { writeContract, isPending, data: hash, error: writeError } = useWriteContract();
  const [isMounted, setIsMounted] = useState(false);

  // File upload & IPFS state
  const [file, setFile] = useState<File | null>(null);
  const [docHash, setDocHash] = useState<`0x${string}` | "">("");
  const [isHashing, setIsHashing] = useState(false);
  const [isUploadingIPFS, setIsUploadingIPFS] = useState(false);
  const [uploadedCid, setUploadedCid] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form inputs
  const [form, setForm] = useState({
    recipient: "",
    studentName: "",
    courseName: "",
  });

  // Wait for transaction confirmation
  const { data: receipt, isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  // Check roles on-chain
  const isContractConfigured = Boolean(
    CONTRACT_ADDRESS && CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000"
  );

  const { data: hasIssuerRole, isLoading: isCheckingIssuer } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "hasRole",
    args: [ISSUER_ROLE, (address || "0x0000000000000000000000000000000000000000") as `0x${string}`],
    query: { enabled: Boolean(isContractConfigured && address) },
  });

  const { data: hasAdminRole, isLoading: isCheckingAdmin } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "hasRole",
    args: [DEFAULT_ADMIN_ROLE, (address || "0x0000000000000000000000000000000000000000") as `0x${string}`],
    query: { enabled: Boolean(isContractConfigured && address) },
  });

  const userAddress = address?.toLowerCase();
  const configuredAdmin = process.env.NEXT_PUBLIC_ADMIN_ADDRESS?.toLowerCase();
  const isSuperAdminByConfig = Boolean(userAddress && configuredAdmin && userAddress === configuredAdmin);

  const isAuthorized = Boolean(
    !isContractConfigured ||
    isSuperAdminByConfig ||
    hasAdminRole ||
    hasIssuerRole
  );

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Handle PDF file selection
  const handleFileChange = async (selectedFile: File) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    setIsHashing(true);
    setStatusMessage("Calculating SHA-256 document fingerprint...");
    try {
      const calculatedHash = await computeFileHash(selectedFile);
      setDocHash(calculatedHash);
      setStatusMessage("SHA-256 hash computed successfully!");
    } catch (err: unknown) {
      console.error("Hash calculation failed", err);
      setStatusMessage("Error calculating document hash.");
    } finally {
      setIsHashing(false);
    }
  };

  // Submit flow: IPFS upload -> issueCertificate
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected || !address) {
      alert("Please connect your wallet first");
      return;
    }

    if (!form.recipient || !form.studentName || !form.courseName) {
      alert("Please fill in student name, recipient wallet address, and course name.");
      return;
    }

    if (!file || !docHash) {
      alert("Please select and upload a Certificate PDF document.");
      return;
    }

    try {
      setIsUploadingIPFS(true);
      setStatusMessage("Pinning certificate document to IPFS via Pinata...");

      // 1. Upload to IPFS
      let cid = uploadedCid;
      if (!cid) {
        cid = await uploadToIPFS(file, `${form.studentName}_${form.courseName}_Certificate.pdf`);
        setUploadedCid(cid);
      }

      setStatusMessage("File pinned to IPFS! Prompting MetaMask for issuance transaction...");

      // 2. Call issueCertificate on the smart contract
      writeContract({
        account: address,
        address: CONTRACT_ADDRESS,
        abi: CERTIFICATE_ABI,
        functionName: "issueCertificate",
        args: [
          form.recipient as `0x${string}`,
          form.studentName,
          form.courseName,
          cid,
          docHash as `0x${string}`,
        ],
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload or issuance failed";
      console.error("Issuance error:", err);
      alert(`Error: ${message}`);
      setStatusMessage(`Error: ${message}`);
    } finally {
      setIsUploadingIPFS(false);
    }
  };

  // Extract Token ID from event logs
  const mintedLog = receipt?.logs?.find(
    (log) =>
      log.topics[0]?.toLowerCase() ===
      "0x50d1714742256e44b8023c9fd69ab58941af1b1426e7a34224fcca94dd5fd913"
  );
  const mintedTokenId = mintedLog?.topics[1] ? BigInt(mintedLog.topics[1]).toString() : null;

  if (!isMounted || isConnecting || (isContractConfigured && (isCheckingIssuer || isCheckingAdmin))) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center bg-slate-900/80 backdrop-blur-md p-8 rounded-2xl border border-slate-800 shadow-2xl">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto mb-4"></div>
          <p className="text-slate-300 font-medium">Verifying institutional credentials...</p>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-8 text-center shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-6 text-3xl">
            🎓
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Connect Authorized Wallet</h1>
          <p className="text-slate-400 text-sm mb-6">
            Connecting with your institution wallet is required to issue cryptographically signed, soulbound certificates.
          </p>
          <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/50 text-xs text-slate-300">
            Click <strong className="text-blue-400">Connect Wallet</strong> in the top-right corner to proceed.
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return <ErrorBlock backHref="/" backLabel="Return to Home" />;
  }

  return (
    <div className="min-h-screen p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <span className="inline-block text-xs font-semibold uppercase tracking-wider text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full border border-blue-500/20 mb-3">
          Institution Portal
        </span>
        <h1 className="text-3xl font-bold text-white tracking-tight">Issue Academic Certificate</h1>
        <p className="text-slate-400 text-sm mt-1">
          Mint a permanent, soulbound ERC-721 credential linked directly to an immutable IPFS document hash.
        </p>
      </div>

      {/* Confirmation Banner */}
      {isConfirmed && (
        <div className="mb-8 p-6 bg-emerald-950/40 border border-emerald-500/50 rounded-2xl shadow-xl backdrop-blur-md">
          <div className="flex items-start gap-4">
            <div className="text-3xl">🎉</div>
            <div className="flex-1 space-y-3">
              <div>
                <h3 className="text-lg font-bold text-emerald-300">Certificate Minted Successfully!</h3>
                <p className="text-xs text-emerald-400/80">
                  Transaction confirmed on-chain. The certificate is now permanently bound to the student wallet.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {mintedTokenId && (
                  <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-1">Token ID</span>
                    <span className="font-mono text-emerald-300 font-bold text-sm">#{mintedTokenId}</span>
                  </div>
                )}
                {uploadedCid && (
                  <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-1">IPFS Storage</span>
                    <a
                      href={getIPFSUrl(uploadedCid)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-blue-400 hover:underline break-all block"
                    >
                      {uploadedCid.slice(0, 16)}... (View PDF ↗)
                    </a>
                  </div>
                )}
                {docHash && (
                  <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 md:col-span-2">
                    <span className="text-slate-400 block mb-1">SHA-256 Document Fingerprint</span>
                    <span className="font-mono text-slate-300 break-all">{docHash}</span>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <Link
                  href="/verify"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition"
                >
                  Verify Now ↗
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setForm({ recipient: "", studentName: "", courseName: "" });
                    setFile(null);
                    setDocHash("");
                    setUploadedCid("");
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
                >
                  Issue Another
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl space-y-5">
          <h2 className="text-base font-semibold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
            <span>👤</span> Student & Credential Details
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Student Full Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                placeholder="Student Full Name (Official Registry)"
                value={form.studentName}
                onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Course / Degree Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                placeholder="Degree, Program, or Course Title"
                value={form.courseName}
                onChange={(e) => setForm({ ...form, courseName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Student Wallet Address (Recipient) <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              placeholder="0x..."
              value={form.recipient}
              onChange={(e) => setForm({ ...form, recipient: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm font-mono text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition"
              required
            />
            <p className="text-xs text-slate-500 mt-1">
              The Soulbound token will be permanently locked to this wallet address.
            </p>
          </div>
        </div>

        {/* PDF File Upload & Fingerprint Section */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl space-y-4">
          <h2 className="text-base font-semibold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
            <span>📄</span> Official Certificate Document (PDF)
          </h2>

          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFileChange(e.dataTransfer.files[0]);
              }
            }}
            className="border-2 border-dashed border-slate-700 hover:border-blue-500/70 bg-slate-950/60 rounded-2xl p-8 text-center cursor-pointer transition group"
          >
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileChange(e.target.files[0]);
                }
              }}
            />
            <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mx-auto mb-3 text-2xl group-hover:scale-105 transition">
              📑
            </div>
            {file ? (
              <div>
                <p className="text-sm font-semibold text-white">{file.name}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {(file.size / 1024).toFixed(1)} KB — Click or drag to replace
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-slate-300">
                  Drag and drop the official certificate PDF here, or <span className="text-blue-400 underline">browse</span>
                </p>
                <p className="text-xs text-slate-500 mt-1">Supported format: PDF up to 25MB</p>
              </div>
            )}
          </div>

          {/* Fingerprint Display */}
          {isHashing && (
            <div className="p-3 bg-blue-950/30 border border-blue-800/40 rounded-xl text-xs text-blue-300 flex items-center gap-2">
              <span className="animate-spin">⏳</span> Computing cryptographic document hash...
            </div>
          )}

          {docHash && (
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Calculated SHA-256 Document Fingerprint
              </span>
              <p className="font-mono text-xs text-emerald-400 break-all">{docHash}</p>
              <p className="text-[11px] text-slate-500 pt-1">
                This exact hash will be anchored to the blockchain for zero-gas instant verification.
              </p>
            </div>
          )}
        </div>

        {/* Status and Action */}
        {statusMessage && (
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 flex items-center gap-2">
            <span>ℹ️</span> {statusMessage}
          </div>
        )}

        {writeError && (
          <div className="p-4 bg-red-950/40 border border-red-800/50 rounded-xl text-xs text-red-300">
            <strong>Transaction Error:</strong> {writeError.message}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending || isConfirming || isUploadingIPFS || !docHash}
          className="w-full py-4 rounded-xl font-semibold text-sm bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
        >
          {isUploadingIPFS ? (
            <>
              <span className="animate-spin">⏳</span> Pinning Document to IPFS...
            </>
          ) : isPending ? (
            <>
              <span className="animate-spin">⏳</span> Confirm Transaction in Wallet...
            </>
          ) : isConfirming ? (
            <>
              <span className="animate-spin">⏳</span> Minting Soulbound NFT on Blockchain...
            </>
          ) : (
            <>
              <span>🚀</span> Issue & Mint Certificate NFT
            </>
          )}
        </button>
      </form>
    </div>
  );
}
