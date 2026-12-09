"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useAccount, useBalance, useDisconnect, useReadContract } from "wagmi";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import {
  IconWallet,
  IconCopy,
  IconCheck,
  IconExternalLink,
  IconLogout,
  IconChevronDown,
  IconSchool,
  IconCertificate,
  IconShieldCheck,
  IconSettings,
} from "@tabler/icons-react";
import { CERTIFICATE_ABI, CONTRACT_ADDRESS, ISSUER_ROLE, DEFAULT_ADMIN_ROLE } from "@/lib/contract";

export function AccountDropdown() {
  const { address, isConnected } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { disconnect } = useDisconnect();
  const { data: balanceData } = useBalance({ address });

  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Check on-chain roles for the connected wallet
  const isContractConfigured = Boolean(
    CONTRACT_ADDRESS && CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000"
  );

  const { data: hasAdminRole } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "hasRole",
    args: [DEFAULT_ADMIN_ROLE, (address || "0x0000000000000000000000000000000000000000") as `0x${string}`],
    query: { enabled: Boolean(isContractConfigured && address) },
  });

  const { data: hasIssuerRole } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "hasRole",
    args: [ISSUER_ROLE, (address || "0x0000000000000000000000000000000000000000") as `0x${string}`],
    query: { enabled: Boolean(isContractConfigured && address) },
  });

  const configuredAdmin = process.env.NEXT_PUBLIC_ADMIN_ADDRESS?.toLowerCase();
  const userAddress = address?.toLowerCase();
  const isSuperAdmin = Boolean(
    (userAddress && configuredAdmin && userAddress === configuredAdmin) ||
    hasAdminRole
  );
  const canIssue = Boolean(isSuperAdmin || hasIssuerRole);

  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!mounted) {
    return (
      <div className="h-10 w-28 rounded-full bg-slate-900 border border-slate-800 animate-pulse" />
    );
  }

  // Not Connected State
  if (!isConnected || !address) {
    return (
      <button
        onClick={() => openConnectModal?.()}
        className="group relative inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 shadow-md shadow-blue-500/20 hover:shadow-blue-500/40 transition-all duration-200"
      >
        <IconWallet size={16} className="group-hover:rotate-12 transition-transform" />
        <span>Connect Wallet</span>
      </button>
    );
  }

  const shortAddress = `${address.slice(0, 6)}...${address.slice(-4)}`;
  const balanceStr = balanceData
    ? `${parseFloat(balanceData.formatted).toFixed(4)} ${balanceData.symbol}`
    : "0.0000 ETH";

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-800/90 border border-slate-700/80 hover:border-blue-500/50 shadow-md transition-all duration-150 group"
      >
        {/* Status Dot */}
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>

        {/* Identicon/Gradient Avatar */}
        <div className="size-6 rounded-full bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-500 flex items-center justify-center text-[10px] font-bold text-white shadow-inner">
          {address.slice(2, 4).toUpperCase()}
        </div>

        {/* Address & Role Tag */}
        <div className="flex flex-col text-left">
          <span className="font-mono text-xs font-medium text-white group-hover:text-blue-300 transition-colors">
            {shortAddress}
          </span>
        </div>

        <IconChevronDown
          size={14}
          className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {/* Account Popover Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#0b0f19] border border-slate-700/80 shadow-[0_20px_50px_rgba(0,0,0,0.95)] backdrop-blur-2xl p-4 z-50 text-white animate-in fade-in zoom-in-95 duration-150">
          {/* Header Card */}
          <div className="flex items-start gap-3 p-3 bg-slate-900/80 rounded-xl border border-slate-800 mb-3">
            <div className="size-11 rounded-xl bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center text-base font-bold text-white shadow-lg shrink-0">
              🎓
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-white truncate">
                  {shortAddress}
                </span>
                <button
                  onClick={copyAddress}
                  className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition"
                  title="Copy full address"
                >
                  {copied ? (
                    <IconCheck size={13} className="text-emerald-400" />
                  ) : (
                    <IconCopy size={13} />
                  )}
                </button>
              </div>

              {/* Dynamic Role Badge */}
              <div className="mt-1">
                {isSuperAdmin ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                    👑 Super Admin
                  </span>
                ) : hasIssuerRole ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-300 bg-blue-500/15 border border-blue-500/30 px-2 py-0.5 rounded-full">
                    🏛️ Authorized Issuer
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 rounded-full">
                    🎓 Student / Alumni
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Network & Balance Stats */}
          <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 text-xs mb-3">
            <div>
              <span className="text-[10px] text-slate-500 block uppercase tracking-wider">Network</span>
              <span className="font-medium text-slate-300">Arbitrum Sepolia</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 block uppercase tracking-wider">Balance</span>
              <span className="font-mono text-xs font-semibold text-emerald-400">{balanceStr}</span>
            </div>
          </div>

          {/* Quick Navigation Items */}
          <div className="space-y-1 mb-3">
            <Link
              href="/profile"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800/70 transition"
            >
              <IconSchool size={16} className="text-purple-400" />
              <span>My Profile & Certificates</span>
            </Link>

            {canIssue && (
              <Link
                href="/issue"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800/70 transition"
              >
                <IconCertificate size={16} className="text-blue-400" />
                <span>Issue New Certificate</span>
              </Link>
            )}

            <Link
              href="/verify"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800/70 transition"
            >
              <IconShieldCheck size={16} className="text-emerald-400" />
              <span>Verify Document (Zero Gas)</span>
            </Link>

            {isSuperAdmin && (
              <Link
                href="/admin"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-amber-300 hover:bg-amber-500/10 transition"
              >
                <IconSettings size={16} className="text-amber-400" />
                <span>Admin Governance & Roles</span>
              </Link>
            )}
          </div>

          {/* Divider */}
          <div className="h-px bg-slate-800 my-2" />

          {/* Footer Actions */}
          <div className="flex items-center justify-between text-xs pt-1">
            <a
              href={`https://sepolia.arbiscan.io/address/${address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-400 hover:text-blue-400 transition"
            >
              <span>Arbiscan</span>
              <IconExternalLink size={12} />
            </a>

            <button
              onClick={() => {
                disconnect();
                setIsOpen(false);
              }}
              className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 px-2 py-1 rounded-lg transition"
            >
              <IconLogout size={13} />
              <span>Disconnect</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
