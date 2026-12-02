import React from "react";
import Link from "next/link";
import { ShieldCheck, FileText, Scale, Hammer, CreditCard, Truck, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Terms & Conditions | The Stone Origin",
  description:
    "Read the Terms and Conditions governing purchases, custom stone statue commissions, payments, shipping, and website usage at The Stone Origin.",
};

const SECTIONS = [
  {
    number: "01",
    title: "Acceptance of Terms",
    icon: FileText,
    points: [
      "Welcome to The Stone Origin. By accessing our website, browsing our collections, submitting a custom statue enquiry, or placing an order, you agree to be bound by these Terms & Conditions and our Privacy and Return Policies.",
      "We reserve the right to update or modify these terms at any time without prior notice. Continued use of the platform constitutes acceptance of the revised terms.",
    ],
  },
  {
    number: "02",
    title: "Handcrafted & Natural Stone Variations",
    icon: Hammer,
    points: [
      "Every idol, statue, and artifact crafted by The Stone Origin is sculpted from authentic natural stone (including Makrana marble, black stone, sandstone, and brass accents) by skilled human artisans.",
      "Natural stone carries organic variations in marble veining, grain pattern, mineral texture, and subtle shade nuances. Such natural markings are proof of authenticity and are not considered defects.",
      "Hand-carved dimensions may have a slight artisanal tolerance of approximately ±0.5 inches unless strict architectural dimensions are confirmed in writing for a custom commission.",
    ],
  },
  {
    number: "03",
    title: "Custom Statue Enquiries & Bespoke Commissions",
    icon: ShieldCheck,
    points: [
      "Submitting the Customisation Work Enquiry form on our Services page is strictly an enquiry and does NOT constitute a confirmed order or binding contract.",
      "Production for any custom statue begins only after our team reviews your specifications and reference images, issues an official quotation, and receives written approval along with the agreed advance payment.",
      "Any design modifications requested after carving or painting has started may affect the final quotation and delivery timeline.",
    ],
  },
  {
    number: "04",
    title: "Pricing, Taxes & Payments",
    icon: CreditCard,
    points: [
      "All product prices listed on the website are in Indian Rupees (INR ₹) and are inclusive of applicable taxes unless stated otherwise at checkout or in a custom quotation.",
      "Online payments are processed securely via Razorpay (UPI, Credit/Debit Cards, Netbanking). Cash on Delivery (COD) is available on eligible standard orders within India.",
      "We reserve the right to cancel or hold an order in case of pricing discrepancies, payment verification failure, or suspected fraudulent activity.",
    ],
  },
  {
    number: "05",
    title: "Packaging, Shipping & Delivery Timelines",
    icon: Truck,
    points: [
      "Idols are packed using protective multi-layer cushioning and heavy-duty wooden/corrugated crating suitable for fragile stone sculptures.",
      "Estimated dispatch and delivery timelines are indicative and depend on product availability, destination PIN code, courier/freight conditions, and festive volume.",
      "Customers must inspect outer packaging upon delivery and follow the unboxing video guideline in our Return Policy for any transit-damage claims.",
    ],
  },
  {
    number: "06",
    title: "Intellectual Property & Governing Law",
    icon: Scale,
    points: [
      "All logos, photographs, designs, product descriptions, and digital content on this website are the intellectual property of The Stone Origin and may not be reproduced or used commercially without written permission.",
      "These Terms & Conditions shall be governed by and construed in accordance with the laws of India, with exclusive jurisdiction of the competent courts in Rajasthan, India.",
    ],
  },
];

export default function TermsAndConditionsPage() {
  return (
    <div className="min-h-screen bg-stone-50 pt-28 sm:pt-32 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 sm:mb-16">
          <span className="inline-block text-amber-600 font-medium tracking-[0.28em] uppercase text-xs sm:text-sm mb-3">
            Legal & Store Guidelines
          </span>
          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-stone-900 mb-5">
            Terms &{" "}
            <span className="font-cursive text-5xl sm:text-7xl text-amber-600 font-normal">
              Conditions
            </span>
          </h1>
          <p className="text-stone-500 font-light max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            Please review these terms carefully before purchasing handcrafted idols or commissioning bespoke stone work with The Stone Origin.
          </p>
          <p className="text-xs text-stone-400 mt-4 uppercase tracking-widest">
            Last Updated: December 2026
          </p>
        </div>

        {/* Policy Sections */}
        <div className="space-y-6">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <section
                key={sec.number}
                className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 sm:p-8"
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200/60 text-amber-700 flex items-center justify-center shrink-0">
                    <Icon size={20} />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-amber-600 block">
                      Section {sec.number}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900">
                      {sec.title}
                    </h2>
                  </div>
                </div>

                <ul className="space-y-3 text-stone-600 text-sm sm:text-base font-light leading-relaxed pl-0 sm:pl-15">
                  {sec.points.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        {/* Bottom Cross-Links */}
        <div className="mt-12 bg-stone-900 text-white rounded-3xl p-7 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-xl">
          <div>
            <h3 className="text-xl font-serif font-bold mb-1">
              Have Questions About Our Terms?
            </h3>
            <p className="text-stone-400 text-sm font-light">
              Also check our Return & Replacement Policy or reach out directly to our studio.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/return-policy"
              className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium transition-colors"
            >
              Return Policy
            </Link>
            <Link
              href="/contact"
              className="px-6 py-3 rounded-full bg-amber-600 hover:bg-amber-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <span>Contact Us</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
