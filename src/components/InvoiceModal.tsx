"use client";

import React, { useRef } from "react";
import { Booking } from "@/types";
import {
  X,
  Printer,
  CheckCircle,
  ShieldCheck,
  Calendar,
  Clock,
  Users,
  MapPin,
  Home,
  Compass,
  Sparkles,
  DollarSign
} from "lucide-react";

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking | null;
  mode?: "guest" | "host";
}

export default function InvoiceModal({
  isOpen,
  onClose,
  booking,
  mode = "guest"
}: InvoiceModalProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !booking) return null;

  const invoiceNumber = `INV-${booking.bookingNumber}`;
  const issuedDate = new Date(booking.confirmedAt || booking.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  const isStay = booking.serviceType === "Homes";
  const isExperience = booking.serviceType === "Experiences";
  const isService = booking.serviceType === "Services";
  const isHostMode = mode === "host";

  // Specialized Invoice Metadata
  const invoiceTitle = isHostMode
    ? "Host Disbursement & Earnings Statement"
    : isStay
    ? "Accommodation Stay Tax Invoice"
    : isExperience
    ? "Experience Activity Pass & Tax Invoice"
    : "Bespoke Service Tax Invoice";

  const invoiceBadge = isHostMode
    ? "HOST DISBURSEMENT"
    : isStay
    ? "STAY RESERVATION"
    : isExperience
    ? "EXPERIENCE PASS"
    : "SERVICE BOOKING";

  /**
   * Dedicated Isolated Iframe Print:
   * Copies the exact invoice HTML into an isolated invisible iframe with self-contained
   * high-contrast styles. This guarantees that Brave, Chrome, and Safari print engines
   * render a clean, complete 1-page A4 PDF without modal clipping or blank pages.
   */
  const handlePrint = () => {
    const iframe = document.createElement("iframe");
    iframe.id = "invoice-print-frame";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    const itemsHtml = booking.pricing.items.map(item => `
      <tr>
        <td style="padding: 7px 10px; border-bottom: 1px solid #f1f5f9; font-weight: 500; color: #1e293b;">${item.description}</td>
        <td style="padding: 7px 10px; border-bottom: 1px solid #f1f5f9; text-align: center; color: #64748b;">${item.quantity}</td>
        <td style="padding: 7px 10px; border-bottom: 1px solid #f1f5f9; text-align: right; font-family: monospace; color: #64748b;">₹${Math.abs(item.unitPrice).toLocaleString("en-IN")}</td>
        <td style="padding: 7px 10px; border-bottom: 1px solid #f1f5f9; text-align: right; font-family: monospace; font-weight: 700; ${item.totalPrice < 0 ? "color: #047857;" : "color: #0f172a;"}">
          ${item.totalPrice < 0 ? "-" : ""}₹${Math.abs(item.totalPrice).toLocaleString("en-IN")}
        </td>
      </tr>
    `).join("");

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <title>${invoiceTitle} - ${booking.bookingNumber}</title>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm 12mm;
            }
            * {
              box-sizing: border-box;
              margin: 0;
              padding: 0;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              color: #0f172a;
              background: #ffffff;
              padding: 0;
              margin: 0;
              font-size: 11.5px;
              line-height: 1.4;
            }
            .invoice-wrapper {
              width: 100%;
              max-width: 780px;
              margin: 0 auto;
              background: #ffffff;
              border: 1px solid #e2e8f0;
              border-radius: 12px;
              padding: 24px;
            }
            .header-row {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              padding-bottom: 14px;
              border-bottom: 1px solid #e2e8f0;
              margin-bottom: 14px;
            }
            .brand-title {
              font-size: 22px;
              font-weight: 900;
              letter-spacing: -0.5px;
              color: #0f172a;
            }
            .brand-coral {
              color: #E84F3A;
            }
            .badge {
              display: inline-block;
              padding: 2px 8px;
              font-size: 9px;
              font-weight: 800;
              border-radius: 9999px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              margin-left: 6px;
              background: #f1f5f9;
              color: #334155;
            }
            .badge-paid {
              background: #ecfdf5;
              color: #047857;
              border: 1px solid #a7f3d0;
            }
            .sub-text {
              font-size: 10.5px;
              color: #64748b;
              margin-top: 2px;
            }
            .meta-box {
              text-align: right;
            }
            .meta-label {
              font-size: 9px;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              color: #94a3b8;
            }
            .meta-ref {
              font-size: 15px;
              font-weight: 900;
              font-family: monospace;
              color: #E84F3A;
              margin-top: 1px;
            }
            .parties-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 16px;
              padding-bottom: 14px;
              border-bottom: 1px solid #e2e8f0;
              margin-bottom: 14px;
            }
            .section-label {
              font-size: 9.5px;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              color: #94a3b8;
              margin-bottom: 3px;
            }
            .party-name {
              font-size: 12.5px;
              font-weight: 700;
              color: #0f172a;
            }
            .party-detail {
              font-size: 10.5px;
              color: #64748b;
              margin-top: 1px;
            }
            .table-container {
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              overflow: hidden;
              margin-bottom: 14px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 11px;
            }
            th {
              background: #f8fafc;
              color: #64748b;
              font-weight: 700;
              text-transform: uppercase;
              font-size: 9px;
              letter-spacing: 0.5px;
              padding: 7px 10px;
              border-bottom: 1px solid #e2e8f0;
              text-align: left;
            }
            .summary-box {
              display: flex;
              flex-direction: column;
              align-items: flex-end;
              margin-top: 8px;
            }
            .summary-table {
              width: 270px;
              font-size: 11px;
            }
            .summary-row {
              display: flex;
              justify-content: space-between;
              padding: 2.5px 0;
              color: #64748b;
            }
            .summary-total {
              display: flex;
              justify-content: space-between;
              padding: 5px 0;
              border-top: 1px solid #e2e8f0;
              margin-top: 3px;
              font-size: 13.5px;
              font-weight: 900;
              color: #0f172a;
            }
            .total-amount {
              color: #E84F3A;
              font-family: monospace;
            }
            .footer-row {
              margin-top: 16px;
              padding-top: 10px;
              border-top: 1px solid #e2e8f0;
              display: flex;
              justify-content: space-between;
              font-size: 9.5px;
              color: #94a3b8;
            }
            .certified {
              color: #047857;
              font-weight: 700;
            }
          </style>
        </head>
        <body>
          <div class="invoice-wrapper">
            <div class="header-row">
              <div>
                <div style="display: flex; align-items: center;">
                  <span class="brand-title">Neighbour<span class="brand-coral">Nest</span></span>
                  <span class="badge">${invoiceBadge}</span>
                  <span class="badge badge-paid">PAID</span>
                </div>
                <div class="sub-text">NeighbourNest Hospitality Private Limited • GSTIN: <strong>27AABCN8492K1ZP</strong></div>
                <div class="sub-text">Level 8, Horizon Tech Park, Juhu Tara Road, Mumbai 400049, India</div>
              </div>
              <div class="meta-box">
                <div class="meta-label">Official Reference</div>
                <div class="meta-ref">${invoiceNumber}</div>
                <div class="sub-text">Date: ${issuedDate}</div>
                <div class="sub-text">Booking Ref: <strong>${booking.bookingNumber}</strong></div>
              </div>
            </div>

            <div class="parties-grid">
              <div>
                <div class="section-label">${isHostMode ? "Beneficiary / Host Account" : "Billed To (Guest)"}</div>
                <div class="party-name">${isHostMode ? booking.hostName : booking.guestName}</div>
                <div class="party-detail">${isHostMode ? (booking.hostEmail || "host@neighbournest.com") : (booking.guestEmail || "Guest traveler")}</div>
                ${booking.guestPhone && !isHostMode ? `<div class="party-detail">Phone: ${booking.guestPhone}</div>` : ""}
                <div class="party-detail" style="margin-top: 3px;">Payment: ${booking.paymentMethod || "UPI"} • Ref: ${booking.paymentReference || "Direct"}</div>
              </div>
              <div>
                <div class="section-label">${isStay ? "Stay Reservation Details" : isExperience ? "Experience Details" : "Service Details"}</div>
                <div class="party-name">${booking.listingTitle}</div>
                <div class="party-detail">📍 ${booking.listingLocation}, ${booking.listingCountry} • Host: ${booking.hostName}</div>
                ${isStay ? `
                  <div class="party-detail" style="margin-top: 3px;">📅 Check-in: <strong>${booking.startDate}</strong> • Check-out: <strong>${booking.endDate || ""}</strong></div>
                  <div class="party-detail">🌙 Duration: <strong>${booking.nights || 1} Nights</strong> • Guests: <strong>${booking.guestCount}</strong></div>
                ` : isExperience ? `
                  <div class="party-detail" style="margin-top: 3px;">📅 Date: <strong>${booking.startDate}</strong> • Time: <strong>${booking.startTime || "Scheduled"}</strong></div>
                  <div class="party-detail">👥 Participants: <strong>${booking.guestCount}</strong></div>
                ` : `
                  <div class="party-detail" style="margin-top: 3px;">📅 Date: <strong>${booking.startDate}</strong> • Time: <strong>${booking.startTime || "Scheduled"}</strong></div>
                  <div class="party-detail">👥 Clients: <strong>${booking.guestCount}</strong> • Category: <strong>${booking.category || "Professional Service"}</strong></div>
                `}
              </div>
            </div>

            <div class="section-label" style="margin-bottom: 5px;">Itemized Price Breakdown</div>
            <div class="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th style="text-align: center; width: 50px;">Qty</th>
                    <th style="text-align: right; width: 90px;">Rate</th>
                    <th style="text-align: right; width: 100px;">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsHtml}
                </tbody>
              </table>
            </div>

            <div class="summary-box">
              <div class="summary-table">
                <div class="summary-row">
                  <span>Gross Subtotal</span>
                  <span style="font-family: monospace;">₹${booking.pricing.subtotal.toLocaleString("en-IN")}</span>
                </div>
                ${booking.pricing.discountAmount > 0 ? `
                  <div class="summary-row" style="color: #047857;">
                    <span>Discount (${booking.pricing.couponCode || "COUPON"})</span>
                    <span style="font-family: monospace;">-₹${booking.pricing.discountAmount.toLocaleString("en-IN")}</span>
                  </div>
                ` : ""}
                <div class="summary-row">
                  <span>Guest Service Fee (5%)</span>
                  <span style="font-family: monospace;">₹${booking.pricing.serviceFee.toLocaleString("en-IN")}</span>
                </div>
                <div class="summary-row">
                  <span>Taxes / GST (${booking.pricing.taxRatePercent}%)</span>
                  <span style="font-family: monospace;">₹${booking.pricing.taxAmount.toLocaleString("en-IN")}</span>
                </div>
                ${isHostMode ? `
                  <div class="summary-row" style="color: #e11d48;">
                    <span>Platform Fee (-3%)</span>
                    <span style="font-family: monospace;">-₹${booking.pricing.platformFee.toLocaleString("en-IN")}</span>
                  </div>
                  <div class="summary-total" style="color: #047857;">
                    <span>Net Host Payout</span>
                    <span style="font-family: monospace;">₹${booking.pricing.hostEarning.toLocaleString("en-IN")}</span>
                  </div>
                ` : `
                  <div class="summary-total">
                    <span>Total Amount Paid</span>
                    <span class="total-amount">₹${booking.pricing.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                `}
              </div>
            </div>

            <div class="footer-row">
              <div>${isHostMode ? "Payout Disbursement Ref" : "Payment Reference"}: <span style="font-family: monospace;">${booking.paymentReference || "VERIFIED"}</span></div>
              <div class="certified">✔ Certified 1-Page Electronic Tax Document • NeighbourNest</div>
            </div>
          </div>
        </body>
      </html>
    `);
    doc.close();

    // Trigger iframe print
    iframe.contentWindow?.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => {
        try {
          document.body.removeChild(iframe);
        } catch {}
      }, 3000);
    }, 250);
  };

  return (
    <>
      {/* Strict 1-Page Print Stylesheet for native Cmd+P */}
      <style jsx global>{`
        @media print {
          header, nav, footer, button, .no-print {
            display: none !important;
          }
          html, body {
            background: #ffffff !important;
            color: #0f172a !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
          }
          .invoice-modal-overlay {
            position: static !important;
            background: transparent !important;
            backdrop-filter: none !important;
            padding: 0 !important;
            margin: 0 !important;
            display: block !important;
            overflow: visible !important;
          }
          .invoice-modal-container {
            position: static !important;
            border: none !important;
            box-shadow: none !important;
            background: #ffffff !important;
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
            border-radius: 0 !important;
            overflow: visible !important;
          }
          #neighbournest-printable-invoice {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 10mm 12mm !important;
            border: 1px solid #e2e8f0 !important;
            border-radius: 12px !important;
            box-shadow: none !important;
            background: #ffffff !important;
            color: #0f172a !important;
            page-break-after: avoid !important;
            page-break-inside: avoid !important;
          }
          #neighbournest-printable-invoice * {
            color: #0f172a !important;
            background-color: transparent !important;
          }
          #neighbournest-printable-invoice .text-\[\#E84F3A\] {
            color: #E84F3A !important;
          }
          #neighbournest-printable-invoice .text-emerald-700,
          #neighbournest-printable-invoice .text-emerald-600 {
            color: #047857 !important;
          }
          @page {
            size: A4 portrait;
            margin: 8mm 10mm;
          }
        }
      `}</style>

      <div className="invoice-modal-overlay fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
        <div className="invoice-modal-container relative w-full max-w-2xl bg-white dark:bg-[#151922] rounded-3xl shadow-2xl border border-slate-200 dark:border-[#2A303B] overflow-hidden my-4 sm:my-8 animate-in zoom-in-95 duration-200">
          
          {/* Header Action Bar (Hidden during print) */}
          <div className="no-print flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-[#252B35] bg-slate-50 dark:bg-[#181D26]">
            <div className="flex items-center gap-2">
              <ShieldCheck size={20} className="text-[#E84F3A]" />
              <h3 className="font-bold text-slate-900 dark:text-[#F5F7FA] text-sm sm:text-base">
                {invoiceTitle}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#E84F3A] hover:bg-[#D33E2B] rounded-full shadow-md shadow-[#E84F3A]/20 transition-all cursor-pointer"
                title="Print clean 1-page A4 PDF invoice"
              >
                <Printer size={14} />
                <span>Print / 1-Page PDF</span>
              </button>
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-800 dark:text-[#7F8794] dark:hover:text-white rounded-full transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Clean 1-Page Printable Invoice Body */}
          <div
            id="neighbournest-printable-invoice"
            ref={invoiceRef}
            className="p-6 sm:p-8 space-y-5 text-slate-900 text-xs sm:text-sm bg-white dark:bg-[#151922]"
          >
            {/* Top Brand & Invoice Number Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-5 border-b border-slate-200 dark:border-[#252B35]">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                    Neighbour<span className="text-[#E84F3A]">Nest</span>
                  </span>
                  <span className="px-2.5 py-0.5 text-[10px] font-black rounded-full uppercase tracking-wider bg-slate-100 text-slate-800 dark:bg-[#202631] dark:text-[#F5F7FA]">
                    {invoiceBadge}
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    PAID
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-[#8F97A4]">
                  NeighbourNest Hospitality Private Limited • GSTIN: <strong>27AABCN8492K1ZP</strong>
                </p>
                <p className="text-[11px] text-slate-400 dark:text-[#7F8794]">
                  Level 8, Horizon Tech Park, Juhu Tara Road, Mumbai 400049, India
                </p>
              </div>

              <div className="sm:text-right">
                <p className="text-[10px] font-bold text-slate-400 dark:text-[#7F8794] uppercase tracking-wider">
                  Official Reference
                </p>
                <p className="text-base font-black font-mono text-[#E84F3A]">{invoiceNumber}</p>
                <p className="text-[11px] text-slate-500 dark:text-[#8F97A4] mt-0.5">Date: {issuedDate}</p>
                <p className="text-[11px] text-slate-400 dark:text-[#7F8794]">
                  Booking Ref: <strong className="font-mono">{booking.bookingNumber}</strong>
                </p>
              </div>
            </div>

            {/* Billed Parties & Specific Service Context */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-slate-200 dark:border-[#252B35]">
              <div>
                <p className="text-[10px] font-bold text-slate-400 dark:text-[#7F8794] uppercase tracking-wider mb-1">
                  {isHostMode ? "Beneficiary / Host Account" : "Billed To (Guest)"}
                </p>
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  {isHostMode ? booking.hostName : booking.guestName}
                </p>
                <p className="text-xs text-slate-500 dark:text-[#8F97A4]">
                  {isHostMode ? booking.hostEmail || "host@neighbournest.com" : booking.guestEmail || "Guest traveler"}
                </p>
                {booking.guestPhone && !isHostMode && (
                  <p className="text-xs text-slate-500 dark:text-[#8F97A4]">Phone: {booking.guestPhone}</p>
                )}
                <p className="text-[11px] text-slate-400 mt-1">
                  Payment: {booking.paymentMethod || "UPI"} • Ref: {booking.paymentReference || "Direct"}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold text-slate-400 dark:text-[#7F8794] uppercase tracking-wider mb-1">
                  {isStay ? "Stay Reservation Details" : isExperience ? "Experience Details" : "Service Details"}
                </p>
                <p className="font-bold text-slate-900 dark:text-white text-sm line-clamp-1">
                  {booking.listingTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-[#8F97A4]">
                  📍 {booking.listingLocation}, {booking.listingCountry} • Host: {booking.hostName}
                </p>

                {/* Customized per Listing Type */}
                {isStay && (
                  <div className="mt-1 text-xs text-slate-600 dark:text-[#C9CED6] font-medium space-y-0.5">
                    <p>📅 Check-in: <strong>{booking.startDate}</strong> • Check-out: <strong>{booking.endDate}</strong></p>
                    <p>🌙 Total Duration: <strong>{booking.nights || 1} Nights</strong> • Guests: <strong>{booking.guestCount}</strong></p>
                  </div>
                )}

                {isExperience && (
                  <div className="mt-1 text-xs text-slate-600 dark:text-[#C9CED6] font-medium space-y-0.5">
                    <p>📅 Experience Date: <strong>{booking.startDate}</strong></p>
                    <p>⏰ Time Slot: <strong>{booking.startTime || "Scheduled slot"}</strong> • 👥 <strong>{booking.guestCount} Participants</strong></p>
                  </div>
                )}

                {isService && (
                  <div className="mt-1 text-xs text-slate-600 dark:text-[#C9CED6] font-medium space-y-0.5">
                    <p>📅 Service Date: <strong>{booking.startDate}</strong> • Slot: <strong>{booking.startTime || "Scheduled"}</strong></p>
                    <p>👥 Clients: <strong>{booking.guestCount}</strong> • Category: <strong>{booking.category || "Professional Service"}</strong></p>
                  </div>
                )}
              </div>
            </div>

            {/* Line Items Table */}
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-[#7F8794] uppercase tracking-wider mb-2">
                Itemized Price Breakdown
              </p>
              <div className="border border-slate-200 dark:border-[#252B35] rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-[#181D26] text-[10px] font-bold text-slate-500 dark:text-[#8F97A4] uppercase tracking-wider border-b border-slate-200 dark:border-[#252B35]">
                    <tr>
                      <th className="px-3.5 py-2.5">Description</th>
                      <th className="px-3.5 py-2.5 text-center">Qty</th>
                      <th className="px-3.5 py-2.5 text-right">Rate</th>
                      <th className="px-3.5 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#252B35]">
                    {booking.pricing.items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-[#181D26]/50">
                        <td className="px-3.5 py-2 font-medium text-slate-800 dark:text-[#F5F7FA]">
                          {item.description}
                        </td>
                        <td className="px-3.5 py-2 text-center text-slate-500 dark:text-[#8F97A4]">
                          {item.quantity}
                        </td>
                        <td className="px-3.5 py-2 text-right font-mono text-slate-600 dark:text-[#A9B0BC]">
                          &#8377;{Math.abs(item.unitPrice).toLocaleString("en-IN")}
                        </td>
                        <td className={`px-3.5 py-2 text-right font-mono font-bold ${item.totalPrice < 0 ? "text-emerald-600 dark:text-emerald-400" : "text-slate-900 dark:text-white"}`}>
                          {item.totalPrice < 0 ? "-" : ""}&#8377;{Math.abs(item.totalPrice).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Total Summary Breakdown */}
              <div className="mt-3 flex flex-col items-end">
                <div className="w-full max-w-xs space-y-1 text-xs">
                  <div className="flex justify-between text-slate-500 dark:text-[#8F97A4]">
                    <span>Gross Subtotal</span>
                    <span className="font-mono">&#8377;{booking.pricing.subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  {booking.pricing.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                      <span>Discount ({booking.pricing.couponCode})</span>
                      <span className="font-mono">-&#8377;{booking.pricing.discountAmount.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-500 dark:text-[#8F97A4]">
                    <span>Guest Service Fee (5%)</span>
                    <span className="font-mono">&#8377;{booking.pricing.serviceFee.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-slate-500 dark:text-[#8F97A4]">
                    <span>Taxes / GST ({booking.pricing.taxRatePercent}%)</span>
                    <span className="font-mono">&#8377;{booking.pricing.taxAmount.toLocaleString("en-IN")}</span>
                  </div>

                  {isHostMode ? (
                    <>
                      <div className="flex justify-between text-slate-500 dark:text-[#8F97A4]">
                        <span>Platform Fee (-3%)</span>
                        <span className="font-mono text-rose-500">-&#8377;{booking.pricing.platformFee.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="pt-2 border-t border-slate-200 dark:border-[#252B35] flex justify-between items-baseline text-sm font-black text-emerald-600 dark:text-emerald-400">
                        <span>Net Host Payout</span>
                        <span className="font-mono text-base">&#8377;{booking.pricing.hostEarning.toLocaleString("en-IN")}</span>
                      </div>
                    </>
                  ) : (
                    <div className="pt-2 border-t border-slate-200 dark:border-[#252B35] flex justify-between items-baseline text-sm font-black text-slate-900 dark:text-white">
                      <span>Total Amount Paid</span>
                      <span className="text-[#E84F3A] font-mono text-base">
                        &#8377;{booking.pricing.totalAmount.toLocaleString("en-IN")}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Verification Footer */}
            <div className="pt-3 border-t border-slate-200 dark:border-[#252B35] text-[10px] text-slate-400 dark:text-[#7F8794] flex flex-col sm:flex-row justify-between items-center gap-1.5">
              <p>
                {isHostMode ? "Payout Disbursement Reference" : "Payment Reference"}: <span className="font-mono">{booking.paymentReference || "VERIFIED"}</span>
              </p>
              <p className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                <CheckCircle size={12} /> Certified 1-Page Electronic Tax Document • NeighbourNest
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
