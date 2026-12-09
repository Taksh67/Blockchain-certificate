"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { useAccount, useReadContract } from "wagmi";
import { CERTIFICATE_ABI, CONTRACT_ADDRESS, DEFAULT_ADMIN_ROLE, ISSUER_ROLE } from "@/lib/contract";
import {
  IconCertificate,
  IconMenu2,
  IconX,
} from "@tabler/icons-react";
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuLink,
} from "@/components/ui/navigation-menu";
import { AccountDropdown } from "@/components/account-dropdown";

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { address } = useAccount();

  useEffect(() => {
    setMounted(true);
  }, []);

  const configuredAdmin = process.env.NEXT_PUBLIC_ADMIN_ADDRESS?.toLowerCase();
  const userAddress = address?.toLowerCase();
  const isContractConfigured = Boolean(
    CONTRACT_ADDRESS && CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000"
  );

  const { data: isAdminOnChain } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "hasRole",
    args: [DEFAULT_ADMIN_ROLE, (address || "0x0000000000000000000000000000000000000000") as `0x${string}`],
    query: { enabled: Boolean(isContractConfigured && address) },
  });

  const { data: isIssuerOnChain } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CERTIFICATE_ABI,
    functionName: "hasRole",
    args: [ISSUER_ROLE, (address || "0x0000000000000000000000000000000000000000") as `0x${string}`],
    query: { enabled: Boolean(isContractConfigured && address) },
  });

  const isSuperAdmin = mounted && Boolean(
    (userAddress && configuredAdmin && userAddress === configuredAdmin) || isAdminOnChain
  );

  const canIssue = mounted && Boolean(isSuperAdmin || isIssuerOnChain);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand / Logo */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="size-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 group-hover:scale-105 transition">
              <IconCertificate size={20} stroke={2} />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold text-white tracking-tight group-hover:text-blue-300 transition">
                CertNFT
              </span>
              <span className="text-[10px] text-slate-400 font-medium tracking-wide -mt-1">
                Academic Verification
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links (Single Direct Links) */}
          <nav className="hidden md:flex">
            <NavigationMenu>
              <NavigationMenuList className="gap-1">
                {/* Home */}
                <NavigationMenuItem>
                  <NavigationMenuLink
                    href="/"
                    active={pathname === "/"}
                    className={`px-3 py-2 text-sm font-medium transition rounded-xl ${
                      pathname === "/"
                        ? "text-blue-400 bg-blue-500/10 border border-blue-500/20"
                        : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                    }`}
                  >
                    Home
                  </NavigationMenuLink>
                </NavigationMenuItem>

                {/* Issue Certificate (Visible only if granted ISSUER_ROLE or Super Admin) */}
                {canIssue && (
                  <NavigationMenuItem>
                    <NavigationMenuLink
                      href="/issue"
                      active={pathname === "/issue"}
                      className={`px-3 py-2 text-sm font-medium transition rounded-xl ${
                        pathname === "/issue"
                          ? "text-blue-400 bg-blue-500/10 border border-blue-500/20"
                          : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                      }`}
                    >
                      Issue Certificate
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                )}

                {/* Verification (Single direct link) */}
                <NavigationMenuItem>
                  <NavigationMenuLink
                    href="/verify"
                    active={pathname === "/verify"}
                    className={`px-3 py-2 text-sm font-medium transition rounded-xl ${
                      pathname === "/verify"
                        ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/20"
                        : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                    }`}
                  >
                    Verification
                  </NavigationMenuLink>
                </NavigationMenuItem>

                {/* Student Profile / Credentials (Separate single link) */}
                <NavigationMenuItem>
                  <NavigationMenuLink
                    href="/profile"
                    active={pathname === "/profile"}
                    className={`px-3 py-2 text-sm font-medium transition rounded-xl ${
                      pathname === "/profile"
                        ? "text-purple-400 bg-purple-500/10 border border-purple-500/20"
                        : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                    }`}
                  >
                    My Credentials
                  </NavigationMenuLink>
                </NavigationMenuItem>

                {/* Admin Panel (Visible only to Super Admin) */}
                {isSuperAdmin && (
                  <NavigationMenuItem>
                    <NavigationMenuLink
                      href="/admin"
                      active={pathname === "/admin"}
                      className={`px-3 py-2 text-sm font-medium transition rounded-xl ${
                        pathname === "/admin"
                          ? "text-amber-400 bg-amber-500/10 border border-amber-500/20"
                          : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                      }`}
                    >
                      Admin
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                )}
              </NavigationMenuList>
            </NavigationMenu>
          </nav>
        </div>

        {/* Right side: Interactive Account Details Widget & Mobile Toggle */}
        <div className="flex items-center gap-3">
          <AccountDropdown />

          {/* Mobile hamburger button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <IconX size={22} /> : <IconMenu2 size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950/95 px-4 py-4 space-y-2 backdrop-blur-xl">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-3 py-2.5 rounded-xl text-sm font-medium transition ${
              pathname === "/" ? "bg-blue-600/20 text-blue-300" : "text-slate-300 hover:bg-slate-800/60"
            }`}
          >
            Home
          </Link>
          {canIssue && (
            <Link
              href="/issue"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                pathname === "/issue" ? "bg-blue-600/20 text-blue-300" : "text-slate-300 hover:bg-slate-800/60"
              }`}
            >
              Issue Certificate
            </Link>
          )}
          <Link
            href="/verify"
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-3 py-2.5 rounded-xl text-sm font-medium transition ${
              pathname === "/verify" ? "bg-emerald-600/20 text-emerald-300" : "text-slate-300 hover:bg-slate-800/60"
            }`}
          >
            Verification
          </Link>
          <Link
            href="/profile"
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-3 py-2.5 rounded-xl text-sm font-medium transition ${
              pathname === "/profile" ? "bg-purple-600/20 text-purple-300" : "text-slate-300 hover:bg-slate-800/60"
            }`}
          >
            My Credentials
          </Link>
          {isSuperAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                pathname === "/admin" ? "bg-amber-600/20 text-amber-300" : "text-slate-300 hover:bg-slate-800/60"
              }`}
            >
              Admin
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
