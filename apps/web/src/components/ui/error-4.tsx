"use client";

import Link from "next/link";
import { Lock, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorBlockProps {
  title?: string;
  description?: string;
  errorCode?: string;
  backHref?: string;
  backLabel?: string;
}

export default function ErrorBlock({
  title = "Access denied",
  description = "You don't have permission to view this page. If you think this is a mistake, ask a workspace admin to grant you access.",
  errorCode = "Error 403",
  backHref = "/",
  backLabel = "Return to Home",
}: ErrorBlockProps) {
  return (
    <section className="flex min-h-[75vh] w-full items-center justify-center px-6 py-16">
      <div className="mx-auto flex max-w-md flex-col items-center text-center">
        <span
          className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/80 text-amber-400 shadow-xl"
          aria-hidden="true"
        >
          <Lock className="h-6 w-6" />
        </span>
        <p className="mt-6 text-xs font-semibold tracking-widest text-slate-500 uppercase">
          {errorCode}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {title}
        </h1>
        <p className="mt-3 text-sm text-slate-400 leading-relaxed">
          {description}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button render={<Link href={backHref} />}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {backLabel}
          </Button>
        </div>
      </div>
    </section>
  );
}
