"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { DotGlobeHero } from "@/components/ui/globe-hero";
import { ArrowRight, Zap, ShieldCheck, GraduationCap } from "lucide-react";

export default function Home() {
  return (
    <div className="relative w-full overflow-hidden">
      {/* 3D Dot Globe Hero Section */}
      <DotGlobeHero
        rotationSpeed={0.0035}
        globeRadius={1.35}
        globeColor="#38bdf8"
        className="relative overflow-hidden"
      >
        {/* Ambient Gradient Glows */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/40 pointer-events-none" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl animate-pulse pointer-events-none" />

        {/* Hero Content */}
        <div className="relative z-10 text-center space-y-10 max-w-5xl mx-auto px-6 py-12">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-3 px-5 py-2 rounded-full bg-gradient-to-r from-blue-500/20 via-indigo-500/10 to-blue-500/20 border border-blue-500/30 backdrop-blur-xl shadow-2xl"
          >
            <div className="size-2 bg-blue-400 rounded-full animate-ping" />
            <span className="text-xs font-bold text-blue-300 tracking-wider uppercase">
              GLOBAL DECENTRALIZED VERIFICATION NETWORK
            </span>
            <div className="size-2 bg-indigo-400 rounded-full animate-ping [animation-delay:400ms]" />
          </motion.div>

          {/* Heading */}
          <div className="space-y-4">
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.2 }}
              className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight leading-tight select-none"
            >
              <span className="block font-light text-slate-300/80 text-3xl sm:text-5xl md:text-6xl mb-2">
                Decentralized Trust for
              </span>
              <span className="block relative">
                <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent font-black relative z-10">
                  Academic Credentials
                </span>
                <span
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-r from-blue-500 via-indigo-400 to-purple-500 bg-clip-text text-transparent font-black blur-2xl opacity-40 scale-105"
                >
                  Academic Credentials
                </span>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 1.4, delay: 0.9, ease: "easeOut" }}
                  className="absolute -bottom-3 left-0 h-1.5 bg-gradient-to-r from-blue-500 via-purple-500 to-transparent rounded-full shadow-lg shadow-blue-500/50"
                />
              </span>
            </motion.h1>
          </div>

          {/* Subtitle */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="max-w-2xl mx-auto space-y-3"
          >
            <p className="text-base sm:text-lg md:text-xl text-slate-300 leading-relaxed font-normal">
              Mint non-transferable{" "}
              <span className="text-white font-semibold bg-gradient-to-r from-blue-500/20 to-purple-500/20 px-2 py-0.5 rounded-md border border-blue-500/30">
                Soulbound ERC-721 NFTs
              </span>{" "}
              on Arbitrum Sepolia.
            </p>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Backed by immutable IPFS document storage and zero-gas cryptographic SHA-256 verification.
            </p>
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-2"
          >
            {/* Primary: Verify Certificate */}
            <Link href="/verify">
              <motion.div
                whileHover={{
                  scale: 1.05,
                  boxShadow: "0 20px 40px rgba(59,130,246,0.3)",
                  y: -2,
                }}
                whileTap={{ scale: 0.98 }}
                className="group relative inline-flex items-center gap-3 px-7 py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white rounded-xl font-semibold text-sm shadow-xl shadow-blue-600/20 transition-all duration-300 overflow-hidden border border-blue-400/30 cursor-pointer"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/20 via-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <ShieldCheck className="relative z-10 w-4 h-4 text-blue-200" />
                <span className="relative z-10 tracking-wide font-bold">Verify a Certificate</span>
                <ArrowRight className="relative z-10 w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-300" />
              </motion.div>
            </Link>

            {/* Secondary: Student Portfolio */}
            <Link href="/profile">
              <motion.div
                whileHover={{
                  scale: 1.05,
                  borderColor: "rgba(168,85,247,0.5)",
                  boxShadow: "0 15px 30px rgba(0,0,0,0.3)",
                  y: -2,
                }}
                whileTap={{ scale: 0.98 }}
                className="group relative inline-flex items-center gap-2.5 px-6 py-3.5 border border-slate-700 rounded-xl font-semibold text-sm text-slate-200 hover:text-white transition-all duration-300 backdrop-blur-xl bg-slate-900/80 hover:bg-slate-800/90 shadow-lg cursor-pointer"
              >
                <Zap className="relative z-10 w-4 h-4 text-purple-400 group-hover:rotate-12 transition-transform duration-300" />
                <span className="relative z-10 tracking-wide">Student Credentials</span>
              </motion.div>
            </Link>

            {/* Tertiary: University Issuer */}
            <Link href="/issue">
              <motion.div
                whileHover={{
                  scale: 1.05,
                  borderColor: "rgba(59,130,246,0.5)",
                  y: -2,
                }}
                whileTap={{ scale: 0.98 }}
                className="group relative inline-flex items-center gap-2.5 px-5 py-3.5 border border-slate-800 rounded-xl font-medium text-xs text-slate-400 hover:text-blue-300 transition-all duration-300 backdrop-blur-xl bg-slate-950/60 hover:bg-slate-900/80 cursor-pointer"
              >
                <GraduationCap className="w-4 h-4 text-blue-400" />
                <span>Issuer Portal</span>
              </motion.div>
            </Link>
          </motion.div>
        </div>
      </DotGlobeHero>
    </div>
  );
}