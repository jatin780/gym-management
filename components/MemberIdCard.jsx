"use client";

import { useEffect, useState } from "react";
import { Download, Printer, CheckCircle2, AlertCircle } from "lucide-react";
import { GymLogoBadge } from "./Navbar";

export default function MemberIdCard({
  member,
  gymName = "FITNESS CLUB",
  logoUrl = "",
  logoIcon = "Dumbbell",
}) {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!member?.memberId) return;
    let active = true;
    setLoading(true);
    fetch(`/api/members/${member.memberId}/qr`)
      .then((res) => res.json())
      .then((data) => {
        if (active && data.qrDataUrl) {
          setQrDataUrl(data.qrDataUrl);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [member?.memberId]);

  if (!member) return null;

  const today = new Date().toISOString().split("T")[0];
  const isActive =
    member.membershipStatus === "active" &&
    (!member.expiryDate || member.expiryDate >= today);

  function handleDownloadQr() {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `${member.memberId}-${member.name.replace(/\s+/g, "_")}-QR.png`;
    link.click();
  }

  function handlePrintCard() {
    window.print();
  }

  return (
    <div className="space-y-4">
      <div className="print-only-card relative overflow-hidden rounded-2xl border border-slate-700 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700/80 pb-4">
          <div className="flex items-center gap-2.5">
            <GymLogoBadge logoUrl={logoUrl} logoIcon={logoIcon} size="sm" />
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
                {gymName}
              </p>
              <p className="text-[11px] text-slate-400">GYM MEMBERSHIP CARD</p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              isActive
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                : "bg-rose-500/20 text-rose-400 border border-rose-500/40"
            }`}
          >
            {isActive ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5" />
            )}
            {isActive ? "ACTIVE" : "EXPIRED"}
          </span>
        </div>

        <div className="mt-5 flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            {member.photoUrl ? (
              <img
                src={member.photoUrl}
                alt={member.name}
                className="h-24 w-24 shrink-0 rounded-2xl border-2 border-orange-500/50 object-cover shadow-lg"
              />
            ) : (
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-slate-700 bg-slate-800 text-2xl font-bold text-orange-400">
                {(member.name || "M").charAt(0).toUpperCase()}
              </div>
            )}
            <div className="space-y-1.5 text-center sm:text-left">
              <h3 className="text-2xl font-bold text-white">{member.name}</h3>
              <p className="font-mono text-sm font-semibold text-orange-400">
                Member ID: {member.memberId}
              </p>
              <div className="space-y-1 pt-1 text-sm text-slate-300">
                <p>
                  <span className="text-slate-400">Plan:</span>{" "}
                  <span className="font-semibold text-white">{member.plan}</span>
                </p>
                <p>
                  <span className="text-slate-400">Valid Until:</span>{" "}
                  <span className="font-semibold text-white">{member.expiryDate}</span>
                </p>
                <p>
                  <span className="text-slate-400">Phone:</span>{" "}
                  <span className="text-slate-200">{member.phone}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center rounded-xl bg-white p-3 shadow-inner">
            {loading ? (
              <div className="flex h-36 w-36 items-center justify-center text-xs text-slate-500">
                Generating QR...
              </div>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code for ${member.memberId}`}
                className="h-36 w-36 object-contain"
              />
            ) : (
              <div className="flex h-36 w-36 items-center justify-center text-xs text-rose-500">
                QR Unavailable
              </div>
            )}
            <span className="mt-1 font-mono text-[10px] font-bold tracking-wider text-slate-700">
              SCAN AT ENTRY
            </span>
          </div>
        </div>
      </div>

      <div className="no-print flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleDownloadQr}
          disabled={!qrDataUrl}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50"
        >
          <Download className="h-4 w-4 text-orange-400" />
          Download QR Card
        </button>
        <button
          type="button"
          onClick={handlePrintCard}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
        >
          <Printer className="h-4 w-4 text-orange-400" />
          Print ID Card
        </button>
      </div>
    </div>
  );
}
