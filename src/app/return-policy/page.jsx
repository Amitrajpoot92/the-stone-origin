import React from "react";
import Link from "next/link";
import {
  RotateCcw,
  Video,
  PackageCheck,
  AlertTriangle,
  Wallet,
  XCircle,
  ArrowRight,
  MessageCircle,
} from "lucide-react";

export const metadata = {
  title: "Return & Refund Policy | The Stone Origin",
  description:
    "Learn about eligibility, transit-damage unboxing video requirements, cancellations, replacements, and refund timelines at The Stone Origin.",
};

const POLICY_BLOCKS = [
  {
    number: "01",
    title: "Return & Replacement Eligibility",
    icon: PackageCheck,
    items: [
      "Because every marble and stone sculpture is heavy, fragile, and handcrafted, returns or replacements are accepted ONLY if the delivered item is damaged in transit, defective, or significantly different from your confirmed order.",
      "Requests must be raised within 7 calendar days of delivery (and transit-damage unboxing evidence shared within 48 hours of receipt).",
      "Natural variations in marble veining, stone grain, or minor hand-carved nuances are inherent to natural stone and do not qualify as defects.",
    ],
  },
  {
    number: "02",
    title: "Mandatory 360° Unboxing Video Requirement",
    icon: Video,
    items: [
      "To claim a free replacement or refund for transit damage or missing parts, a continuous, unedited 360-degree parcel unboxing video from the sealed outer box/crate to full inspection is mandatory.",
      "Please record the shipping label clearly at the start of the video and share it with our support team via WhatsApp or email within 48 hours of delivery.",
      "Claims without an unbroken unboxing video may not be eligible for free replacement or transit insurance coverage.",
    ],
  },
  {
    number: "03",
    title: "Non-Returnable & Custom-Made Sculptures",
    icon: AlertTriangle,
    items: [
      "Customised statues (made-to-order dimensions, custom portraits, pet sculptures, engraved names/mantras, custom paint/gold finishes, or bespoke architectural stone work) are strictly non-returnable and non-refundable once production has commenced, except in verified cases of transit damage.",
      "Items damaged due to mishandling after delivery, improper outdoor placement for non-weather-resistant finishes, or unauthorized repairs are not eligible for return.",
    ],
  },
  {
    number: "04",
    title: "Order Cancellation Policy",
    icon: XCircle,
    items: [
      "Standard Ready-to-Ship Orders: May be cancelled before dispatch for a full refund by contacting our support team with your Order ID.",
      "Once a standard order has been dispatched, cancellation is no longer possible.",
      "Custom Commission Orders: Cannot be cancelled once raw stone block allocation or carving has started. Any advance paid covers stone procurement and artisan labour.",
    ],
  },
  {
    number: "05",
    title: "Inspection & Refund / Replacement Timeline",
    icon: Wallet,
    items: [
      "Once your return or damage claim is reviewed and approved, we will arrange either a priority replacement (for repairable/re-carvable items) or a reverse pickup where applicable.",
      "Approved refunds are initiated within 5–7 business days after verification/pickup completion.",
      "For online payments (Razorpay UPI/Card/Netbanking), refunds are credited back to the original payment source. For Cash on Delivery (COD) orders, refunds are processed via bank transfer / NEFT / UPI after confirming customer account details.",
    ],
  },
];

export default function ReturnPolicyPage() {
  return (
    <div className="min-h-screen bg-stone-50 pt-28 sm:pt-32 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 sm:mb-16">
          <span className="inline-flex items-center gap-1.5 text-amber-600 font-medium tracking-[0.28em] uppercase text-xs sm:text-sm mb-3">
            <RotateCcw size={14} /> Customer Care & Protection
          </span>
          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-stone-900 mb-5">
            Return &{" "}
            <span className="font-cursive text-5xl sm:text-7xl text-amber-600 font-normal">
              Refund Policy
            </span>
          </h1>
          <p className="text-stone-500 font-light max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            Every creation travels from our workshop to your sanctuary with insured protective crating. Here is how we handle transit-damage replacements, cancellations, and refunds.
          </p>
          <p className="text-xs text-stone-400 mt-4 uppercase tracking-widest">
            Last Updated: December 2026
          </p>
        </div>

        {/* Highlight Banner */}
        <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-5 sm:p-6 mb-8 flex items-start gap-4">
          <Video size={22} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-950 leading-relaxed">
            <strong>Important Tip on Delivery:</strong> Always record a continuous, unedited unboxing video while opening your stone idol parcel. This protects you with instant replacement support if any transit damage ever occurs.
          </div>
        </div>

        {/* Policy Cards */}
        <div className="space-y-6">
          {POLICY_BLOCKS.map((block) => {
            const Icon = block.icon;
            return (
              <section
                key={block.number}
                className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 sm:p-8"
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200/60 text-amber-700 flex items-center justify-center shrink-0">
                    <Icon size={20} />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-amber-600 block">
                      Policy {block.number}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900">
                      {block.title}
                    </h2>
                  </div>
                </div>

                <ul className="space-y-3 text-stone-600 text-sm sm:text-base font-light leading-relaxed pl-0 sm:pl-15">
                  {block.items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        {/* Support CTA */}
        <div className="mt-12 bg-stone-900 text-white rounded-3xl p-7 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-xl">
          <div>
            <h3 className="text-xl font-serif font-bold mb-1">
              Need to Raise a Return or Damage Claim?
            </h3>
            <p className="text-stone-400 text-sm font-light">
              Keep your Order ID (`ORD-XXXXXX`) and unboxing video ready and reach out to our support team.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/terms"
              className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium transition-colors"
            >
              Terms & Conditions
            </Link>
            <Link
              href="/contact"
              className="px-6 py-3 rounded-full bg-[#25D366] hover:bg-[#1DA851] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <MessageCircle size={15} />
              <span>Contact Support</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
