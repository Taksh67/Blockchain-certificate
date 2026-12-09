"use client";

import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import {
  IconCrown,
  IconBuildingBank,
  IconUserX,
  IconCopy,
  IconCheck,
  IconExternalLink,
  IconSearch,
  IconShieldCheck,
  IconFlame,
} from "@tabler/icons-react";
import { CERTIFICATE_ABI, CONTRACT_ADDRESS, ISSUER_ROLE, DEFAULT_ADMIN_ROLE } from "@/lib/contract";
import Link from "next/link";
import ErrorBlock from "@/components/ui/error-4";

interface InstitutionRecord {
  address: string;
  name?: string;
  timestamp: number;
}

export default function AdminPage() {
  const { address, isConnected } = useAccount();
  const { writeContract, isPending, data: hash, error: writeError } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  const [targetAddress, setTargetAddress] = useState("");
  const [actionType, setActionType] = useState<"grant" | "revoke">("grant");
  const [institutionName, setInstitutionName] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Institution roster persisted in localStorage
  const [roster, setRoster] = useState<InstitutionRecord[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cert_admin_roster");
      if (saved) {
        setRoster(JSON.parse(saved));
      }
    } catch {
      // Ignore JSON error
    }
  }, []);

  const saveToRoster = (addr: string, name?: string) => {
    try {
      const updated = [
        { address: addr, name: name?.trim() || "University Issuer", timestamp: Date.now() },
        ...roster.filter((r) => r.address.toLowerCase() !== addr.toLowerCase()),
      ];
      setRoster(updated);
      localStorage.setItem("cert_admin_roster", JSON.stringify(updated));
    } catch {
      // Ignore storage error
    }
  };

  const removeFromRoster = (addr: string) => {
    try {
      const updated = roster.filter((r) => r.address.toLowerCase() !== addr.toLowerCase());
      setRoster(updated);
      localStorage.setItem("cert_admin_roster", JSON.stringify(updated));
    } catch {
      // Ignore storage error
    }
  };

  const isValidTarget = targetAddress.trim().startsWith("0x") && targetAddress.trim().length === 42;
  const isContractConfigured = Boolean(
    CONTRACT_ADDRESS && CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000"
  );

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Check if current user is Super Admin
  const { data: isAdminOnChain, isLoading: isCheckingAdmin } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "hasRole",
    args: [DEFAULT_ADMIN_ROLE, (address || "0x0000000000000000000000000000000000000000") as `0x${string}`],
    query: { enabled: Boolean(isContractConfigured && address) },
  });

  const configuredAdmin = process.env.NEXT_PUBLIC_ADMIN_ADDRESS?.toLowerCase();
  const userAddress = address?.toLowerCase();
  const isSuperAdmin = mounted && Boolean(
    (userAddress && configuredAdmin && userAddress === configuredAdmin) || isAdminOnChain
  );

  // Real-time probe: Does targetAddress currently have ISSUER_ROLE?
  const { data: targetHasIssuerRole, isLoading: isProbingTarget } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "hasRole",
    args: [ISSUER_ROLE, (isValidTarget ? targetAddress.trim() : "0x0000000000000000000000000000000000000000") as `0x${string}`],
    query: { enabled: Boolean(isContractConfigured && isValidTarget) },
  });

  // Dedicated Inspector Query Tool
  const [searchAddress, setSearchAddress] = useState("");
  const [probedAddress, setProbedAddress] = useState<`0x${string}` | null>(null);

  const { data: searchRoleStatus, isLoading: isSearchingStatus } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "hasRole",
    args: [ISSUER_ROLE, (probedAddress || "0x0000000000000000000000000000000000000000") as `0x${string}`],
    query: { enabled: Boolean(isContractConfigured && probedAddress) },
  });

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleRoleAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected || !address) {
      alert("Please connect the Super Admin wallet.");
      return;
    }
    const cleanAddr = targetAddress.trim();
    if (!cleanAddr.startsWith("0x") || cleanAddr.length !== 42) {
      alert("Please enter a valid 42-character Ethereum address.");
      return;
    }

    if (actionType === "grant") {
      writeContract({
        account: address,
        address: CONTRACT_ADDRESS,
        abi: CERTIFICATE_ABI,
        functionName: "grantRole",
        args: [ISSUER_ROLE, cleanAddr as `0x${string}`],
      });
      saveToRoster(cleanAddr, institutionName);
    } else {
      writeContract({
        account: address,
        address: CONTRACT_ADDRESS,
        abi: CERTIFICATE_ABI,
        functionName: "revokeRole",
        args: [ISSUER_ROLE, cleanAddr as `0x${string}`],
      });
      removeFromRoster(cleanAddr);
    }
  };

  const handleSearchRole = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchAddress.trim();
    if (clean.startsWith("0x") && clean.length === 42) {
      setProbedAddress(clean as `0x${string}`);
    } else {
      alert("Please enter a valid Ethereum address.");
    }
  };

  // 1. Loading / Hydrating State
  if (!mounted || (isConnected && isCheckingAdmin)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="text-center bg-slate-900/80 backdrop-blur-md p-8 rounded-2xl border border-slate-800 shadow-2xl">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-400 mx-auto mb-4" />
          <p className="text-slate-300 text-xs font-medium">Verifying Super Admin authority...</p>
        </div>
      </div>
    );
  }

  // 2. Disconnected State
  if (!isConnected || !address) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 text-center shadow-2xl space-y-4">
          <div className="size-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto text-3xl shadow-inner">
            <IconCrown size={32} />
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">Super Admin Portal</h2>
          <p className="text-slate-400 text-xs leading-relaxed">
            Please connect your authorized Super Admin wallet to access decentralized governance and manage institution permissions.
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-block px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition"
            >
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Unauthorized / Non-Admin Wallet State
  if (!isSuperAdmin) {
    return <ErrorBlock backHref="/" backLabel="Return to Home" />;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 space-y-4">
      {/* Sleek Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl px-5 py-3.5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
            <IconCrown size={18} />
          </div>
          <div>
            <h1 className="text-base font-bold text-white flex items-center gap-2">
              Super Admin Governance
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                RBAC
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Grant or revoke <code className="text-amber-400 font-mono text-[11px]">ISSUER_ROLE</code> for academic institutions
            </p>
          </div>
        </div>

        {/* Compact Status Badges */}
        <div className="flex items-center gap-2">
          {/* Contract pill */}
          <a
            href={`https://sepolia.arbiscan.io/address/${CONTRACT_ADDRESS}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-blue-400 transition"
            title="View Contract on Arbiscan"
          >
            <span className="size-1.5 rounded-full bg-blue-400" />
            <span className="font-mono text-[11px]">
              {CONTRACT_ADDRESS ? `${CONTRACT_ADDRESS.slice(0, 6)}...${CONTRACT_ADDRESS.slice(-4)}` : "No Contract"}
            </span>
            <IconExternalLink size={11} className="opacity-70" />
          </a>

          {/* Admin status badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs">
            <span
              className={`size-2 rounded-full ${
                isSuperAdmin
                  ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                  : "bg-amber-400"
              }`}
            />
            <span className="font-medium text-slate-200">
              {isSuperAdmin ? "Authorized Admin" : isConnected ? "Non-Admin Wallet" : "Wallet Disconnected"}
            </span>
          </div>
        </div>
      </div>

      {/* Confirmation Banner */}
      {isConfirmed && (
        <div className="px-4 py-2.5 bg-emerald-950/40 border border-emerald-500/40 rounded-xl flex items-center justify-between text-xs text-emerald-300 animate-in fade-in">
          <div className="flex items-center gap-2">
            <span className="font-bold text-emerald-400">✓ On-Chain Role Updated!</span>
            <span className="text-emerald-400/80 hidden sm:inline">Arbitrum Sepolia confirmed the transaction.</span>
          </div>
          {hash && (
            <a
              href={`https://sepolia.arbiscan.io/tx/${hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-blue-400 hover:underline"
            >
              <span>View Tx</span>
              <IconExternalLink size={11} />
            </a>
          )}
        </div>
      )}

      {/* Main 2-Column Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Permission Studio (7 Cols) */}
        <div className="lg:col-span-7 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 backdrop-blur-md shadow-xl space-y-4">
          {/* Action Segmented Pill Switcher */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <IconShieldCheck size={15} className="text-amber-400" />
              Manage Permissions
            </span>

            {/* Segmented Switch */}
            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex gap-1">
              <button
                type="button"
                onClick={() => setActionType("grant")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  actionType === "grant"
                    ? "bg-amber-500 text-black shadow-sm shadow-amber-500/30"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Grant Role
              </button>
              <button
                type="button"
                onClick={() => setActionType("revoke")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  actionType === "revoke"
                    ? "bg-rose-500 text-white shadow-sm shadow-rose-500/30"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Revoke Role
              </button>
            </div>
          </div>

          <form onSubmit={handleRoleAction} className="space-y-3.5">
            {/* Institution Name */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Institution Name <span className="text-slate-500 font-normal">(Optional Label)</span>
              </label>
              <input
                type="text"
                placeholder="Official Academic Institution Name"
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 transition"
              />
            </div>

            {/* Target Address */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-semibold text-slate-300">
                  Institution Wallet Address <span className="text-amber-400">*</span>
                </label>
                {/* Real-time Probe Tag */}
                {isValidTarget && (
                  <span className="text-[10px]">
                    {isProbingTarget ? (
                      <span className="text-slate-400 animate-pulse">Checking status...</span>
                    ) : targetHasIssuerRole ? (
                      <span className="text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        ✓ Has ISSUER_ROLE
                      </span>
                    ) : (
                      <span className="text-slate-400 font-semibold bg-slate-800 px-2 py-0.5 rounded-full">
                        ○ No ISSUER_ROLE
                      </span>
                    )}
                  </span>
                )}
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="0x... (Institution Wallet Address)"
                  value={targetAddress}
                  onChange={(e) => setTargetAddress(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3.5 pr-16 py-2 font-mono text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 transition"
                  required
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const text = await navigator.clipboard.readText();
                      if (text.startsWith("0x")) setTargetAddress(text.trim());
                    } catch {
                      // ignore
                    }
                  }}
                  className="absolute right-1.5 top-1.5 px-2.5 py-0.5 rounded-md text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition"
                >
                  Paste
                </button>
              </div>
            </div>

            {/* Real Address Suggestions */}
            {(address || configuredAdmin || roster.length > 0) && (
              <div className="pt-1 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                  Quick Select:
                </span>
                {address && (
                  <button
                    key="my-wallet"
                    type="button"
                    onClick={() => {
                      setTargetAddress(address);
                      if (!institutionName) setInstitutionName("Connected Institution Wallet");
                    }}
                    className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-[10px] text-slate-300 hover:text-white transition flex items-center gap-1"
                  >
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    <span>My Wallet ({address.slice(0, 6)}...{address.slice(-4)})</span>
                  </button>
                )}
                {configuredAdmin && configuredAdmin !== address?.toLowerCase() && (
                  <button
                    key="super-admin"
                    type="button"
                    onClick={() => {
                      setTargetAddress(configuredAdmin);
                      setInstitutionName("Super Admin Deployer");
                    }}
                    className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-[10px] text-slate-300 hover:text-white transition flex items-center gap-1"
                  >
                    <span className="size-1.5 rounded-full bg-amber-400" />
                    <span>Super Admin ({configuredAdmin.slice(0, 6)}...{configuredAdmin.slice(-4)})</span>
                  </button>
                )}
                {roster.slice(0, 2).map((item) => (
                  <button
                    key={item.address}
                    type="button"
                    onClick={() => {
                      setTargetAddress(item.address);
                      setInstitutionName(item.name || "");
                    }}
                    className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-[10px] text-slate-400 hover:text-white transition"
                  >
                    {item.name || `${item.address.slice(0, 6)}...${item.address.slice(-4)}`}
                  </button>
                ))}
              </div>
            )}

            {writeError && (
              <div className="p-3 bg-red-950/40 border border-red-800/50 rounded-xl text-[11px] text-red-300">
                <strong>Error:</strong> {writeError.message.slice(0, 120)}...
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isPending || isConfirming || !isSuperAdmin || !isValidTarget}
              className={`w-full py-2.5 rounded-xl font-bold text-xs transition shadow-lg ${
                actionType === "grant"
                  ? "bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black shadow-amber-500/10"
                  : "bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-rose-600/10"
              } disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
            >
              {isPending ? (
                <>
                  <span className="animate-spin">⏳</span> Confirm in MetaMask...
                </>
              ) : isConfirming ? (
                <>
                  <span className="animate-spin">⏳</span> Executing on Arbitrum...
                </>
              ) : actionType === "grant" ? (
                <>
                  <IconBuildingBank size={15} />
                  <span>Grant ISSUER_ROLE to Institution</span>
                </>
              ) : (
                <>
                  <IconUserX size={15} />
                  <span>Revoke ISSUER_ROLE from Institution</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right: Roster & Status Inspector (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Quick Status Inspector */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 backdrop-blur-md shadow-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <IconSearch size={14} className="text-blue-400" />
                Role Status Inspector
              </span>
              <span className="text-[10px] text-slate-500">Live on-chain check</span>
            </div>

            <form onSubmit={handleSearchRole} className="flex gap-1.5">
              <input
                type="text"
                placeholder="Check Address (0x...)"
                value={searchAddress}
                onChange={(e) => setSearchAddress(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 font-mono text-[11px] text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition"
                required
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition"
              >
                Probe
              </button>
            </form>

            {isSearchingStatus && (
              <p className="text-[11px] text-slate-400 animate-pulse">Querying AccessControl state...</p>
            )}

            {probedAddress && !isSearchingStatus && (
              <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                <span className="font-mono text-[11px] text-slate-300 truncate mr-2">
                  {`${probedAddress.slice(0, 6)}...${probedAddress.slice(-4)}`}
                </span>
                <span
                  className={`font-semibold px-2 py-0.5 rounded-full text-[10px] ${
                    searchRoleStatus
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      : "bg-red-500/20 text-red-300 border border-red-500/30"
                  }`}
                >
                  {searchRoleStatus ? "✓ Authorized Issuer" : "✗ No Issuer Role"}
                </span>
              </div>
            )}
          </div>

          {/* Managed Institutions Roster */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 backdrop-blur-md shadow-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <IconFlame size={14} className="text-emerald-400" />
                Managed Roster
              </span>
              <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded-full border border-slate-800">
                {roster.length} active
              </span>
            </div>

            {roster.length === 0 ? (
              <div className="py-6 text-center bg-slate-950/40 rounded-xl border border-slate-800/60 text-slate-500 text-xs">
                <p>No institutions in local roster.</p>
                <p className="text-[10px] text-slate-600 mt-0.5">Granted institutions will appear here.</p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {roster.map((inst) => (
                  <div
                    key={inst.address}
                    className="p-2 bg-slate-950 rounded-xl border border-slate-800/80 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate text-[11px]">{inst.name}</p>
                      <p className="font-mono text-[10px] text-slate-400 truncate">
                        {`${inst.address.slice(0, 6)}...${inst.address.slice(-4)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setTargetAddress(inst.address);
                          setInstitutionName(inst.name || "");
                          setActionType("revoke");
                        }}
                        className="px-2 py-0.5 bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 rounded-md text-[10px] font-medium transition"
                      >
                        Revoke
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(inst.address, inst.address)}
                        className="p-1 text-slate-400 hover:text-white transition"
                        title="Copy Address"
                      >
                        {copiedKey === inst.address ? (
                          <IconCheck size={12} className="text-emerald-400" />
                        ) : (
                          <IconCopy size={12} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
