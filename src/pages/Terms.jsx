import React from 'react';
import { Link } from 'react-router-dom';

export default function Terms() {
  return (
    <div className="min-h-screen bg-[#0B132B] text-slate-200 py-10 px-4">
      <div className="max-w-3xl mx-auto bg-[#0D152D] border border-slate-800 rounded-3xl p-6 md:p-10 space-y-6 shadow-2xl">
        <div className="border-b border-slate-800 pb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-black uppercase tracking-widest text-[#FF5A00]">
              BOLD.NG Legal &amp; Trust
            </span>
            <h1 className="text-2xl md:text-3xl font-black text-white mt-1">
              Terms of Service &amp; Escrow Policy
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Effective Date: December 6, 2026 &bull; Jurisdiction: Lagos State, Nigeria
            </p>
          </div>
          <Link
            to="/"
            className="text-xs font-bold px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-slate-700"
          >
            &larr; Back to Marketplace
          </Link>
        </div>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-black text-white">1. Platform Role &amp; Hybrid Model</h2>
          <p>
            <strong>BOLD.NG</strong> (thebold.com.ng) is a 2-in-1 hybrid online marketplace connecting buyers with
            independent <strong>Verified Merchants</strong> and <strong>Solo Sellers</strong> across Nigeria. BOLD.NG is
            strictly a technology platform—not a middleman or owner of listed goods.
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-300">
            <li>
              <strong>Verified Merchants:</strong> Vetted sellers who have completed KYC and Paystack bank verification.
              Qualifying orders are covered by <strong>BOLD.NG Escrow Protection</strong>.
            </li>
            <li>
              <strong>Solo Sellers (Classifieds):</strong> Everyday individuals listing personal items.{' '}
              <strong>Solo Seller listings do not have access to the Escrow Vault.</strong> Buyers should inspect items
              in person in a safe, public place before paying.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-black text-white">2. BOLD.NG Escrow Protection (Verified Merchants Only)</h2>
          <p>
            When you pay a Verified Merchant through Paystack Escrow Checkout, funds are held securely in the Escrow
            Vault until you receive and confirm your order.
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-300">
            <li>
              <strong>Auto-Release:</strong> Funds release automatically to the Verified Merchant{' '}
              <strong>48 hours</strong> after confirmed delivery if no dispute is raised.
            </li>
            <li>
              <strong>Disputes &amp; Refunds:</strong> If an item is not delivered, arrives damaged, or differs materially
              from its listing, open a dispute before confirming delivery with photo/video evidence.
            </li>
            <li>
              <strong>Exclusions:</strong> Off-platform bank transfers and all Solo Seller transactions are not covered
              by Escrow Protection.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-black text-white">3. Listing Standards &amp; Prohibited Conduct</h2>
          <p>
            Sellers must provide accurate descriptions, honest pricing, and original photos. Duplicate or stolen photos,
            counterfeit items, stolen electronics, and fraudulent listings will be blocked or removed, and offending
            accounts permanently banned.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-black text-white">4. Paid Promotions &amp; 70/30 Budget Transparency</h2>
          <p>
            Paid ad budgets on BOLD.NG are transparently structured as <strong>70% External Ad Reach</strong> (Meta,
            TikTok, and search traffic) and <strong>30% BOLD.NG Platform Fee</strong> (on-platform placement and
            management). Once a promotion is approved and live, payments are non-refundable.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-black text-white">5. Privacy &amp; Data Protection (NDPA 2023)</h2>
          <p>
            BOLD.NG processes personal and KYC data strictly to operate the marketplace, prevent fraud, and settle
            verified payouts in compliance with the <strong>Nigeria Data Protection Act (NDPA 2023)</strong>.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-black text-white">6. Governing Law &amp; Dispute Resolution</h2>
          <p>
            These Terms are governed by the laws of the <strong>Federal Republic of Nigeria</strong>. Unresolved
            disputes shall first be referred to mediation in <strong>Lagos State</strong>.
          </p>
        </section>
      </div>
    </div>
  );
}