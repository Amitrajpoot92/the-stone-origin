"use client";

import React, { useState, useEffect } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Upload,
  X,
  MessageCircle,
  Loader2,
  AlertCircle,
  Sparkles,
  ImageIcon,
  ShieldAlert,
  Info,
} from "lucide-react";
import {
  createCustomEnquiry,
  uploadEnquiryFile,
  formatWhatsAppDigits,
} from "@/lib/enquiry-helpers";

const STEPS = [
  { id: 1, title: "Customer & Concept", shortTitle: "Contact & Statue" },
  { id: 2, title: "Reference Images", shortTitle: "Images" },
  { id: 3, title: "Dimensions & Material", shortTitle: "Size & Stone" },
  { id: 4, title: "Details & Budget", shortTitle: "Specs & Budget" },
  { id: 5, title: "Delivery & Consent", shortTitle: "Delivery & Submit" },
];

const STATUE_CATEGORIES = [
  "God/Goddess",
  "Human portrait/statue",
  "Pet/Animal",
  "Memorial",
  "Artistic/Abstract sculpture",
  "Other",
];

const SUBJECT_REQUIRED_CATEGORIES = new Set([
  "God/Goddess",
  "Human portrait/statue",
  "Pet/Animal",
  "Memorial",
]);

const SUBJECT_LABELS = {
  "God/Goddess": {
    label: "Deity Name *",
    placeholder: "e.g. Lord Ganesha, Radha Krishna, Maa Durga",
  },
  "Human portrait/statue": {
    label: "Person / Portrait Name *",
    placeholder: "e.g. Grandfather Portrait Bust, Founder Statue",
  },
  "Pet/Animal": {
    label: "Pet / Animal Name & Breed *",
    placeholder: "e.g. Golden Retriever (Bruno), Nandi Bull",
  },
  Memorial: {
    label: "Memorial Subject Name *",
    placeholder: "e.g. In memory of Shri...",
  },
  "Artistic/Abstract sculpture": {
    label: "Artwork / Concept Name (Optional)",
    placeholder: "e.g. Flowing Lotus Pillar, Meditation Silhouette",
  },
  Other: {
    label: "Subject Name (Optional)",
    placeholder: "e.g. Custom Architectural Motif or Emblem",
  },
};

const PLACEMENT_OPTIONS = [
  "Home",
  "Temple",
  "Garden",
  "Office",
  "Public place",
  "Gift",
  "Other",
];

const IMAGE_SLOTS = [
  {
    key: "mainImage",
    label: "Main Reference Image *",
    hint: "At least one clear primary reference image is required.",
    required: true,
  },
  {
    key: "frontView",
    label: "Front View",
    hint: "Optional, but recommended for facial/posture accuracy.",
    required: false,
  },
  {
    key: "sideView",
    label: "Side View",
    hint: "Optional — helps judge depth & profile proportions.",
    required: false,
  },
  {
    key: "backView",
    label: "Back View",
    hint: "Optional — helpful for hair, drapery & crown details.",
    required: false,
  },
  {
    key: "additionalDesignRef",
    label: "Additional Design / Reference",
    hint: "Optional — reference for base, throne, halo, or pattern.",
    required: false,
  },
  {
    key: "existingSitePhoto",
    label: "Existing Statue or Site Photo",
    hint: "Optional — photo of the space or existing piece to match.",
    required: false,
  },
];

const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const INITIAL_FORM = {
  // 1. Customer Information
  fullName: "",
  mobileNumber: "",
  whatsappSameAsMobile: true,
  whatsappNumber: "",
  email: "",
  city: "",
  state: "",
  pincode: "",

  // 2. What Would You Like to Customise
  statueCategory: "",
  subjectName: "",
  shortDescription: "",
  placement: "",

  // 4. Statue Dimensions & Design
  height: "",
  heightNotSure: false,
  heightUnit: "Inches",
  width: "",
  widthNotSure: false,
  depth: "",
  depthNotSure: false,
  pose: "",
  designDetailLevel: "",
  basePedestal: "",
  quantity: "1",
  customQuantity: "",

  // 5. Material & Finish
  preferredMaterial: "",
  stonePreference: "",
  surfaceFinish: "",
  colourTreatment: "",

  // 6. Additional Customisation
  engravingRequired: "No",
  engravingText: "",
  specialElements: "",
  otherInstructions: "",

  // 7. Budget & Timeline
  estimatedBudget: "",
  requiredDeliveryDate: "",
  urgency: "",

  // 8. Delivery & Installation
  deliverySameAsCustomer: true,
  deliveryCity: "",
  deliveryState: "",
  deliveryPincode: "",
  installationRequired: "",

  // 9. Contact Preference & Consent
  preferredContactMethod: "WhatsApp",
  preferredContactTime: "",
  privacyConsent: false,
  termsAcknowledgement: false,
};

const inputCls =
  "w-full bg-stone-50 border border-stone-200 rounded-xl py-2.5 px-4 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all";
const labelCls = "block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5";

export default function CustomisationEnquiryForm({ storeInfo }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [imageFiles, setImageFiles] = useState({});
  const [stepError, setStepError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitStatusText, setSubmitStatusText] = useState("");
  const [submittedResult, setSubmittedResult] = useState(null);

  // Keep WhatsApp number synced if "same as mobile" is checked
  useEffect(() => {
    if (formData.whatsappSameAsMobile) {
      setFormData((prev) =>
        prev.whatsappNumber === prev.mobileNumber
          ? prev
          : { ...prev, whatsappNumber: prev.mobileNumber }
      );
    }
  }, [formData.mobileNumber, formData.whatsappSameAsMobile]);

  // Keep delivery location synced if "same as customer location" is checked
  useEffect(() => {
    if (formData.deliverySameAsCustomer) {
      setFormData((prev) => ({
        ...prev,
        deliveryCity: prev.city,
        deliveryState: prev.state,
        deliveryPincode: prev.pincode,
      }));
    }
  }, [
    formData.city,
    formData.state,
    formData.pincode,
    formData.deliverySameAsCustomer,
  ]);

  const updateField = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (stepError) setStepError("");
  };

  const handleFileSelect = (slotKey, file) => {
    if (!file) return;

    const ext = file.name?.split(".").pop()?.toLowerCase();
    const validType =
      ACCEPTED_TYPES.includes(file.type) ||
      ["jpg", "jpeg", "png", "webp"].includes(ext);

    if (!validType) {
      setStepError("Invalid file format. Only JPG, JPEG, PNG and WEBP images are allowed.");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setStepError(`"${file.name}" exceeds the 5 MB file-size limit. Please choose a smaller image.`);
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setImageFiles((prev) => ({
      ...prev,
      [slotKey]: { file, previewUrl, name: file.name },
    }));
    setStepError("");
  };

  const removeFile = (slotKey) => {
    setImageFiles((prev) => {
      const next = { ...prev };
      if (next[slotKey]?.previewUrl) {
        URL.revokeObjectURL(next[slotKey].previewUrl);
      }
      delete next[slotKey];
      return next;
    });
  };

  const validateStep = (step) => {
    if (step === 1) {
      if (!formData.fullName.trim()) return "Please enter your full name.";
      const cleanMobile = formData.mobileNumber.replace(/\D/g, "");
      if (cleanMobile.length < 10 || cleanMobile.length > 13) {
        return "Please enter a valid 10-digit mobile number.";
      }
      const effectiveWa = formData.whatsappSameAsMobile
        ? cleanMobile
        : formData.whatsappNumber.replace(/\D/g, "");
      if (effectiveWa.length < 10 || effectiveWa.length > 13) {
        return "Please enter a valid WhatsApp number.";
      }
      if (formData.email.trim()) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email.trim())) {
          return "Please enter a valid email address or leave it blank.";
        }
      }
      if (!formData.city.trim()) return "Please enter your city.";
      if (!formData.state.trim()) return "Please enter your state.";
      if (!/^\d{6}$/.test(formData.pincode.trim())) {
        return "Please enter a valid 6-digit PIN code.";
      }
      if (!formData.statueCategory) {
        return "Please select what statue category you would like to customise.";
      }
      if (
        SUBJECT_REQUIRED_CATEGORIES.has(formData.statueCategory) &&
        !formData.subjectName.trim()
      ) {
        return `Please enter the ${
          SUBJECT_LABELS[formData.statueCategory]?.label.replace(" *", "") ||
          "subject name"
        }.`;
      }
      if (!formData.shortDescription.trim()) {
        return "Please provide a short description of the statue.";
      }
    }

    if (step === 2) {
      if (!imageFiles.mainImage?.file) {
        return "Please upload at least one clear Main Reference Image.";
      }
    }

    if (step === 3) {
      if (!formData.heightNotSure && !formData.height.trim()) {
        return 'Please enter the statue height or select "Not sure".';
      }
      if (!formData.heightUnit) {
        return "Please select a height unit.";
      }
      if (!formData.quantity) {
        return "Please select the required quantity.";
      }
      if (formData.quantity === "Custom quantity" && !formData.customQuantity.trim()) {
        return "Please specify your custom quantity.";
      }
      if (!formData.preferredMaterial) {
        return "Please select your preferred stone/material.";
      }
    }

    if (step === 4) {
      if (!formData.engravingRequired) {
        return "Please choose whether engraving is required.";
      }
      if (formData.engravingRequired === "Yes" && !formData.engravingText.trim()) {
        return "Please enter the exact engraving text and language/script.";
      }
    }

    if (step === 5) {
      if (!formData.deliveryCity.trim()) return "Please enter the delivery city.";
      if (!formData.deliveryState.trim()) return "Please enter the delivery state.";
      if (!/^\d{6}$/.test(formData.deliveryPincode.trim())) {
        return "Please enter a valid 6-digit delivery PIN code.";
      }
      if (!formData.preferredContactMethod) {
        return "Please select your preferred contact method.";
      }
      if (!formData.privacyConsent) {
        return "Please accept the privacy consent checkbox to submit your enquiry.";
      }
      if (!formData.termsAcknowledgement) {
        return "Please acknowledge the enquiry terms checkbox to continue.";
      }
    }

    return "";
  };

  const handleNext = () => {
    const err = validateStep(currentStep);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError("");
    setCurrentStep((s) => Math.min(STEPS.length, s + 1));
    const el = document.getElementById("customisation-enquiry");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handlePrev = () => {
    setStepError("");
    setCurrentStep((s) => Math.max(1, s - 1));
  };

  const buildWhatsAppEnquiryUrl = (enquiryId, payload, uploadedUrls) => {
    const businessWa = formatWhatsAppDigits(
      storeInfo?.whatsapp || storeInfo?.phone || ""
    );

    const cp = payload.customerProfile;
    const req = payload.requirementSummary;

    const lines = [
      `*New Custom Statue Enquiry — ${enquiryId}*`,
      `────────────────────────`,
      `*Customer Details:*`,
      `• Name: ${cp.fullName}`,
      `• Mobile: ${cp.mobileNumber}`,
      `• WhatsApp: ${cp.whatsappNumber}`,
      cp.email ? `• Email: ${cp.email}` : null,
      `• Location: ${cp.city}, ${cp.state} - ${cp.pincode}`,
      ``,
      `*Customisation Requirement:*`,
      `• Category: ${req.statueCategory}`,
      req.subjectName ? `• Subject: ${req.subjectName}` : null,
      `• Description: ${req.shortDescription}`,
      req.placement ? `• Placement: ${req.placement}` : null,
      `• Dimensions: H: ${req.height} (${req.heightUnit})${
        req.width ? ` | W: ${req.width}` : ""
      }${req.depth ? ` | D: ${req.depth}` : ""}`,
      req.pose ? `• Pose: ${req.pose}` : null,
      req.designDetailLevel ? `• Detail Level: ${req.designDetailLevel}` : null,
      req.basePedestal ? `• Base/Pedestal: ${req.basePedestal}` : null,
      `• Quantity: ${req.quantity}`,
      ``,
      `*Material & Customisation:*`,
      `• Material: ${req.preferredMaterial}${
        req.stonePreference ? ` (${req.stonePreference})` : ""
      }`,
      req.surfaceFinish ? `• Surface Finish: ${req.surfaceFinish}` : null,
      req.colourTreatment ? `• Colour Treatment: ${req.colourTreatment}` : null,
      `• Engraving: ${req.engravingRequired}${
        req.engravingRequired === "Yes" && req.engravingText
          ? ` — "${req.engravingText}"`
          : ""
      }`,
      req.specialElements ? `• Special Elements: ${req.specialElements}` : null,
      req.otherInstructions ? `• Notes: ${req.otherInstructions}` : null,
      ``,
      `*Budget & Delivery:*`,
      req.estimatedBudget ? `• Est. Budget: ${req.estimatedBudget}` : null,
      req.requiredDeliveryDate
        ? `• Target Date: ${req.requiredDeliveryDate}`
        : null,
      req.urgency ? `• Urgency: ${req.urgency}` : null,
      `• Delivery Location: ${req.deliveryCity}, ${req.deliveryState} - ${req.deliveryPincode}`,
      req.installationRequired
        ? `• Installation Required: ${req.installationRequired}`
        : null,
      `• Preferred Contact: ${req.preferredContactMethod}${
        req.preferredContactTime ? ` (${req.preferredContactTime})` : ""
      }`,
    ].filter(Boolean);

    const imageEntries = Object.entries(uploadedUrls || {}).filter(([, u]) => Boolean(u));
    if (imageEntries.length > 0) {
      lines.push(``);
      lines.push(`*Reference Images:*`);
      imageEntries.forEach(([key, url]) => {
        lines.push(`• ${key}: ${url}`);
      });
    }

    const encoded = encodeURIComponent(lines.join("\n"));
    if (!businessWa) return "";
    return `https://wa.me/${businessWa}?text=${encoded}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validateStep(5);
    if (err) {
      setStepError(err);
      return;
    }

    setSubmitting(true);
    setStepError("");

    try {
      // 1. Upload all attached reference images + conditional colour reference image
      const uploadedUrls = {};
      const slotsToUpload = [
        ...IMAGE_SLOTS.map((s) => s.key),
        ...(formData.colourTreatment === "Custom" ? ["colourReferenceImage"] : []),
      ];

      const activeSlots = slotsToUpload.filter((key) => imageFiles[key]?.file);
      for (let i = 0; i < activeSlots.length; i++) {
        const key = activeSlots[i];
        setSubmitStatusText(
          `Uploading reference image ${i + 1} of ${activeSlots.length}...`
        );
        uploadedUrls[key] = await uploadEnquiryFile(imageFiles[key].file);
      }

      // 2. Build structured payload matching Admin Dashboard spec
      setSubmitStatusText("Saving your enquiry details...");

      const cleanMobile = formData.mobileNumber.replace(/\D/g, "");
      const cleanWa = formData.whatsappSameAsMobile
        ? cleanMobile
        : formData.whatsappNumber.replace(/\D/g, "");

      const finalQuantity =
        formData.quantity === "Custom quantity"
          ? `Custom: ${formData.customQuantity.trim()}`
          : formData.quantity;

      const enquiryPayload = {
        customerProfile: {
          fullName: formData.fullName.trim(),
          mobileNumber: cleanMobile,
          whatsappNumber: cleanWa,
          email: formData.email.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim(),
        },
        requirementSummary: {
          statueCategory: formData.statueCategory,
          subjectName: formData.subjectName.trim(),
          shortDescription: formData.shortDescription.trim(),
          placement: formData.placement,
          height: formData.heightNotSure ? "Not sure" : formData.height.trim(),
          heightUnit: formData.heightUnit,
          width: formData.widthNotSure
            ? "Not sure"
            : formData.width.trim() || "Not specified",
          depth: formData.depthNotSure
            ? "Not sure"
            : formData.depth.trim() || "Not specified",
          pose: formData.pose,
          designDetailLevel: formData.designDetailLevel,
          basePedestal: formData.basePedestal,
          quantity: finalQuantity,
          preferredMaterial: formData.preferredMaterial,
          stonePreference: formData.stonePreference.trim(),
          surfaceFinish: formData.surfaceFinish,
          colourTreatment: formData.colourTreatment,
          engravingRequired: formData.engravingRequired,
          engravingText:
            formData.engravingRequired === "Yes"
              ? formData.engravingText.trim()
              : "",
          specialElements: formData.specialElements.trim(),
          otherInstructions: formData.otherInstructions.trim(),
          estimatedBudget: formData.estimatedBudget,
          requiredDeliveryDate: formData.requiredDeliveryDate,
          urgency: formData.urgency,
          deliveryCity: formData.deliveryCity.trim(),
          deliveryState: formData.deliveryState.trim(),
          deliveryPincode: formData.deliveryPincode.trim(),
          installationRequired: formData.installationRequired,
          preferredContactMethod: formData.preferredContactMethod,
          preferredContactTime: formData.preferredContactTime.trim(),
        },
        referenceFiles: uploadedUrls,
        consents: {
          privacyConsent: formData.privacyConsent,
          termsAcknowledgement: formData.termsAcknowledgement,
        },
      };

      const { enquiryId, error: dbError } = await createCustomEnquiry(
        enquiryPayload
      );

      if (dbError) {
        throw new Error(dbError);
      }

      const waUrl = buildWhatsAppEnquiryUrl(
        enquiryId,
        enquiryPayload,
        uploadedUrls
      );

      setSubmittedResult({
        enquiryId,
        customerName: enquiryPayload.customerProfile.fullName,
        waUrl,
      });

      // Automatically open WhatsApp Business with full pre-filled enquiry
      if (waUrl && typeof window !== "undefined") {
        window.open(waUrl, "_blank");
      }
    } catch (err) {
      setStepError(
        err.message || "Could not submit your enquiry. Please try again."
      );
    } finally {
      setSubmitting(false);
      setSubmitStatusText("");
    }
  };

  const resetEntireForm = () => {
    Object.values(imageFiles).forEach((item) => {
      if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setFormData(INITIAL_FORM);
    setImageFiles({});
    setCurrentStep(1);
    setStepError("");
    setSubmittedResult(null);
  };

  if (submittedResult) {
    return (
      <div className="bg-white rounded-[2rem] sm:rounded-[2.5rem] border border-stone-200/80 shadow-xl shadow-stone-200/50 p-8 sm:p-12 text-center max-w-3xl mx-auto">
        <div className="w-20 h-20 rounded-full bg-green-50 border-4 border-green-100 text-green-600 flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 size={40} />
        </div>

        <span className="inline-block text-xs font-bold uppercase tracking-widest text-amber-700 bg-amber-50 border border-amber-200 px-4 py-1.5 rounded-full mb-4">
          Enquiry Recorded • Not an Order Yet
        </span>

        <h3 className="text-2xl sm:text-4xl font-serif font-bold text-stone-900 mb-3">
          Thank You, {submittedResult.customerName}!
        </h3>
        <p className="text-stone-600 text-sm sm:text-base max-w-xl mx-auto leading-relaxed mb-6">
          Your custom statue enquiry has been saved with your reference images. Our master sculpting team will review the specifications and connect with you on WhatsApp Business with a quotation and timeline.
        </p>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-5 max-w-sm mx-auto mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-400 mb-1">
            Your Enquiry Reference ID
          </p>
          <p className="text-2xl font-mono font-bold text-stone-900">
            {submittedResult.enquiryId}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {submittedResult.waUrl ? (
            <a
              href={submittedResult.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#25D366] hover:bg-[#1DA851] text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-green-900/15 transition-all"
            >
              <MessageCircle size={18} />
              <span>Send Enquiry on WhatsApp</span>
            </a>
          ) : (
            <p className="text-xs text-amber-700 bg-amber-50 px-4 py-2 rounded-lg border border-amber-200">
              WhatsApp number is not configured in Admin Settings yet — your enquiry is saved in our system.
            </p>
          )}

          <button
            type="button"
            onClick={resetEntireForm}
            className="w-full sm:w-auto px-7 py-4 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-800 font-medium text-sm transition-colors cursor-pointer"
          >
            Submit Another Enquiry
          </button>
        </div>
      </div>
    );
  }

  const subjectMeta =
    SUBJECT_LABELS[formData.statueCategory] || {
      label: "Deity / Person / Pet / Subject Name",
      placeholder: "Enter name or subject of the statue",
    };

  return (
    <div className="bg-white rounded-[2rem] sm:rounded-[2.5rem] border border-stone-200/80 shadow-xl shadow-stone-200/50 overflow-hidden">
      {/* Top Enquiry Disclaimer Bar */}
      <div className="bg-amber-50/90 border-b border-amber-200/70 px-6 sm:px-10 py-3.5 flex items-start sm:items-center gap-3 text-xs sm:text-sm text-amber-900">
        <ShieldAlert size={18} className="text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
        <p className="leading-snug">
          <strong>Enquiry Notice:</strong> Submitting this form is an enquiry only — <strong>not a confirmed order</strong>. Production begins only after specifications, quotation, delivery terms & advance payment are approved.
        </p>
      </div>

      {/* Multi-Step Progress Header */}
      <div className="px-6 sm:px-10 pt-7 pb-6 border-b border-stone-100 bg-stone-50/50">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-700 flex items-center gap-1.5">
            <Sparkles size={14} /> Step {currentStep} of {STEPS.length}
          </span>
          <span className="text-xs sm:text-sm font-medium text-stone-600">
            {STEPS[currentStep - 1].title}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden mb-5">
          <div
            className="bg-gradient-to-r from-amber-500 to-amber-600 h-full rounded-full transition-all duration-300"
            style={{ width: `${(currentStep / STEPS.length) * 100}%` }}
          />
        </div>

        {/* Step Pills */}
        <div className="grid grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const isCompleted = s.id < currentStep;
            const isActive = s.id === currentStep;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < currentStep) {
                    setStepError("");
                    setCurrentStep(s.id);
                  }
                }}
                disabled={s.id > currentStep}
                className={`text-left p-2 rounded-xl border text-[11px] transition-all ${
                  isActive
                    ? "bg-white border-amber-500 shadow-sm text-stone-900 font-semibold"
                    : isCompleted
                    ? "bg-amber-50/60 border-amber-200 text-amber-800 hover:bg-amber-50 cursor-pointer"
                    : "bg-stone-100/70 border-stone-200/70 text-stone-400 cursor-not-allowed"
                }`}
              >
                <span className="block font-bold">
                  {isCompleted ? "✓ " : `${s.id}. `}
                  <span className="hidden sm:inline">{s.shortTitle}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} className="p-6 sm:p-10 space-y-8">
        {stepError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-start gap-2.5">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{stepError}</span>
          </div>
        )}

        {/* ================= STEP 1: CUSTOMER INFO & WHAT TO CUSTOMISE ================= */}
        {currentStep === 1 && (
          <div className="space-y-8">
            {/* 1. Customer Information */}
            <div>
              <h3 className="text-xl font-serif font-bold text-stone-900 mb-1">
                1. Customer Information
              </h3>
              <p className="text-xs text-stone-500 mb-5">
                So our studio can prepare your quote and contact you on WhatsApp Business.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Full Name *</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Email Address (Optional)</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="name@example.com"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Mobile Number *</label>
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={13}
                    value={formData.mobileNumber}
                    onChange={(e) => updateField("mobileNumber", e.target.value)}
                    placeholder="10-digit mobile number"
                    className={inputCls}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider">
                      WhatsApp Number *
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-amber-700 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.whatsappSameAsMobile}
                        onChange={(e) =>
                          updateField("whatsappSameAsMobile", e.target.checked)
                        }
                        className="accent-amber-600 rounded"
                      />
                      Same as mobile
                    </label>
                  </div>
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={13}
                    disabled={formData.whatsappSameAsMobile}
                    value={formData.whatsappNumber}
                    onChange={(e) => updateField("whatsappNumber", e.target.value)}
                    placeholder="10-digit WhatsApp number"
                    className={`${inputCls} ${
                      formData.whatsappSameAsMobile ? "bg-stone-100 opacity-75" : ""
                    }`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:col-span-2">
                  <div>
                    <label className={labelCls}>City *</label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => updateField("city", e.target.value)}
                      placeholder="e.g. Jaipur"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>State *</label>
                    <input
                      type="text"
                      value={formData.state}
                      onChange={(e) => updateField("state", e.target.value)}
                      placeholder="e.g. Rajasthan"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>PIN Code *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={formData.pincode}
                      onChange={(e) => updateField("pincode", e.target.value)}
                      placeholder="6-digit PIN"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            </div>

            <hr className="border-stone-100" />

            {/* 2. What Would You Like to Customise? */}
            <div>
              <h3 className="text-xl font-serif font-bold text-stone-900 mb-1">
                2. What Would You Like to Customise?
              </h3>
              <p className="text-xs text-stone-500 mb-5">
                Tell us the statue category, subject, and purpose/placement.
              </p>

              <div className="space-y-4">
                <div>
                  <label className={labelCls}>Statue Category *</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {STATUE_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => updateField("statueCategory", cat)}
                        className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-medium text-left transition-all cursor-pointer ${
                          formData.statueCategory === cat
                            ? "border-amber-600 bg-amber-50 text-amber-900 shadow-sm"
                            : "border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {formData.statueCategory && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>{subjectMeta.label}</label>
                      <input
                        type="text"
                        value={formData.subjectName}
                        onChange={(e) => updateField("subjectName", e.target.value)}
                        placeholder={subjectMeta.placeholder}
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label className={labelCls}>
                        Where Will It Be Placed? (Optional)
                      </label>
                      <select
                        value={formData.placement}
                        onChange={(e) => updateField("placement", e.target.value)}
                        className={inputCls}
                      >
                        <option value="">Select placement</option>
                        {PLACEMENT_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className={labelCls}>
                    Short Description of the Statue *
                  </label>
                  <textarea
                    rows={3}
                    value={formData.shortDescription}
                    onChange={(e) =>
                      updateField("shortDescription", e.target.value)
                    }
                    placeholder="Describe the posture, expression, mudra, style, or any key inspiration..."
                    className={`${inputCls} resize-none`}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 2: REFERENCE IMAGES & FILES ================= */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-serif font-bold text-stone-900 mb-1">
                3. Reference Images & Files
              </h3>
              <p className="text-xs sm:text-sm text-stone-500">
                Upload clear reference photos so our artisans can estimate detailing and carving hours accurately.
              </p>
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 flex items-start gap-3 text-xs text-stone-600">
              <Info size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Upload Guidance:</strong> Accepted formats: <strong>JPG, JPEG, PNG, WEBP</strong> (max <strong>5 MB</strong> per file). Clear, well-lit, front/side reference photos help us give you an accurate quotation quickly.
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {IMAGE_SLOTS.map((slot) => {
                const uploaded = imageFiles[slot.key];
                return (
                  <div
                    key={slot.key}
                    className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                      uploaded
                        ? "border-amber-400 bg-amber-50/20"
                        : slot.required
                        ? "border-stone-300 bg-stone-50/60"
                        : "border-stone-200 bg-white"
                    }`}
                  >
                    <div className="mb-3">
                      <p className="text-sm font-bold text-stone-900">
                        {slot.label}
                      </p>
                      <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                        {slot.hint}
                      </p>
                    </div>

                    {uploaded ? (
                      <div className="relative rounded-xl overflow-hidden border border-stone-200 bg-stone-100 h-36">
                        <img
                          src={uploaded.previewUrl}
                          alt={slot.label}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeFile(slot.key)}
                          className="absolute top-2 right-2 w-7 h-7 bg-white/95 hover:bg-red-50 text-red-600 rounded-full flex items-center justify-center shadow-md cursor-pointer"
                          title="Remove image"
                        >
                          <X size={14} />
                        </button>
                        <div className="absolute bottom-0 inset-x-0 bg-stone-900/70 text-white text-[10px] px-2.5 py-1 truncate">
                          {uploaded.name}
                        </div>
                      </div>
                    ) : (
                      <label className="h-36 rounded-xl border-2 border-dashed border-stone-300 hover:border-amber-500 hover:bg-amber-50/40 flex flex-col items-center justify-center cursor-pointer transition-colors p-3 text-center">
                        <Upload size={22} className="text-amber-600 mb-1.5" />
                        <span className="text-xs font-medium text-stone-700">
                          Choose Image
                        </span>
                        <span className="text-[10px] text-stone-400 mt-0.5">
                          JPG, PNG, WEBP (Max 5MB)
                        </span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFileSelect(slot.key, f);
                            e.target.value = "";
                          }}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= STEP 3: DIMENSIONS, DESIGN & MATERIAL ================= */}
        {currentStep === 3 && (
          <div className="space-y-8">
            {/* 4. Statue Dimensions & Design */}
            <div>
              <h3 className="text-xl font-serif font-bold text-stone-900 mb-1">
                4. Statue Dimensions & Design
              </h3>
              <p className="text-xs text-stone-500 mb-5">
                You can select &ldquo;Not sure&rdquo; if you need guidance on technical sizing.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider">
                      Height *
                    </label>
                    <label className="flex items-center gap-1 text-[11px] text-amber-700 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.heightNotSure}
                        onChange={(e) => {
                          updateField("heightNotSure", e.target.checked);
                          if (e.target.checked) updateField("height", "");
                        }}
                        className="accent-amber-600"
                      />
                      Not sure
                    </label>
                  </div>
                  <input
                    type="text"
                    disabled={formData.heightNotSure}
                    value={formData.heightNotSure ? "Not sure" : formData.height}
                    onChange={(e) => updateField("height", e.target.value)}
                    placeholder="e.g. 24 or 2.5"
                    className={`${inputCls} ${
                      formData.heightNotSure ? "bg-stone-100 opacity-75" : ""
                    }`}
                  />
                </div>

                <div>
                  <label className={labelCls}>Height Unit *</label>
                  <select
                    value={formData.heightUnit}
                    onChange={(e) => updateField("heightUnit", e.target.value)}
                    className={inputCls}
                  >
                    <option value="Inches">Inches</option>
                    <option value="Feet">Feet</option>
                    <option value="Centimetres">Centimetres</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider">
                      Width (Opt)
                    </label>
                    <label className="flex items-center gap-1 text-[11px] text-amber-700 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.widthNotSure}
                        onChange={(e) => {
                          updateField("widthNotSure", e.target.checked);
                          if (e.target.checked) updateField("width", "");
                        }}
                        className="accent-amber-600"
                      />
                      Not sure
                    </label>
                  </div>
                  <input
                    type="text"
                    disabled={formData.widthNotSure}
                    value={formData.widthNotSure ? "Not sure" : formData.width}
                    onChange={(e) => updateField("width", e.target.value)}
                    placeholder="e.g. 14"
                    className={`${inputCls} ${
                      formData.widthNotSure ? "bg-stone-100 opacity-75" : ""
                    }`}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider">
                      Depth (Opt)
                    </label>
                    <label className="flex items-center gap-1 text-[11px] text-amber-700 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.depthNotSure}
                        onChange={(e) => {
                          updateField("depthNotSure", e.target.checked);
                          if (e.target.checked) updateField("depth", "");
                        }}
                        className="accent-amber-600"
                      />
                      Not sure
                    </label>
                  </div>
                  <input
                    type="text"
                    disabled={formData.depthNotSure}
                    value={formData.depthNotSure ? "Not sure" : formData.depth}
                    onChange={(e) => updateField("depth", e.target.value)}
                    placeholder="e.g. 10"
                    className={`${inputCls} ${
                      formData.depthNotSure ? "bg-stone-100 opacity-75" : ""
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className={labelCls}>Pose (Optional)</label>
                  <select
                    value={formData.pose}
                    onChange={(e) => updateField("pose", e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Select pose</option>
                    {["Sitting", "Standing", "Walking", "Reclining", "Custom"].map(
                      (p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Design Detail Level</label>
                  <select
                    value={formData.designDetailLevel}
                    onChange={(e) =>
                      updateField("designDetailLevel", e.target.value)
                    }
                    className={inputCls}
                  >
                    <option value="">Select detail level</option>
                    {[
                      "Simple",
                      "Detailed",
                      "Highly detailed",
                      "Need guidance",
                    ].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Base / Pedestal</label>
                  <select
                    value={formData.basePedestal}
                    onChange={(e) => updateField("basePedestal", e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Select option</option>
                    {["Required", "Not required", "Need guidance"].map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Quantity *</label>
                  <select
                    value={formData.quantity}
                    onChange={(e) => updateField("quantity", e.target.value)}
                    className={inputCls}
                  >
                    {["1", "2–5", "6–10", "More than 10", "Custom quantity"].map(
                      (q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      )
                    )}
                  </select>
                </div>

                {formData.quantity === "Custom quantity" && (
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Specify Custom Quantity *</label>
                    <input
                      type="text"
                      value={formData.customQuantity}
                      onChange={(e) =>
                        updateField("customQuantity", e.target.value)
                      }
                      placeholder="e.g. 15 idols"
                      className={inputCls}
                    />
                  </div>
                )}
              </div>
            </div>

            <hr className="border-stone-100" />

            {/* 5. Material & Finish */}
            <div>
              <h3 className="text-xl font-serif font-bold text-stone-900 mb-1">
                5. Material & Finish
              </h3>
              <p className="text-xs text-stone-500 mb-5">
                Select your preferred natural stone, surface finish, and colour treatment.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Preferred Stone / Material *</label>
                  <select
                    value={formData.preferredMaterial}
                    onChange={(e) =>
                      updateField("preferredMaterial", e.target.value)
                    }
                    className={inputCls}
                  >
                    <option value="">Select material</option>
                    {[
                      "White marble",
                      "Black stone",
                      "Other",
                      "Need recommendation",
                    ].map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>
                    Stone Preference / Quality (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.stonePreference}
                    onChange={(e) =>
                      updateField("stonePreference", e.target.value)
                    }
                    placeholder='e.g. Makrana Dungri, Vietnam White, or "Please recommend"'
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Surface Finish (Optional)</label>
                  <select
                    value={formData.surfaceFinish}
                    onChange={(e) => updateField("surfaceFinish", e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Select surface finish</option>
                    {["Polished", "Matte", "Natural", "Other", "Need guidance"].map(
                      (f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Colour Treatment (Optional)</label>
                  <select
                    value={formData.colourTreatment}
                    onChange={(e) =>
                      updateField("colourTreatment", e.target.value)
                    }
                    className={inputCls}
                  >
                    <option value="">Select colour treatment</option>
                    {[
                      "Natural stone",
                      "Fully painted",
                      "Partially painted",
                      "Gold finish",
                      "Antique finish",
                      "Custom",
                    ].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Conditional Colour Reference Upload */}
                {formData.colourTreatment === "Custom" && (
                  <div className="sm:col-span-2 bg-amber-50/40 border border-amber-200 rounded-2xl p-4">
                    <label className={labelCls}>
                      Custom Colour Reference Upload (Optional)
                    </label>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      {imageFiles.colourReferenceImage ? (
                        <div className="flex items-center gap-3 bg-white p-2 rounded-xl border border-stone-200">
                          <img
                            src={imageFiles.colourReferenceImage.previewUrl}
                            alt="Colour reference"
                            className="w-16 h-16 rounded-lg object-cover"
                          />
                          <div className="text-xs">
                            <p className="font-semibold text-stone-800 truncate max-w-[180px]">
                              {imageFiles.colourReferenceImage.name}
                            </p>
                            <button
                              type="button"
                              onClick={() => removeFile("colourReferenceImage")}
                              className="text-red-600 hover:underline mt-1 cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-300 hover:border-amber-500 text-xs font-medium text-stone-700 cursor-pointer transition-colors">
                          <ImageIcon size={16} className="text-amber-600" />
                          <span>Upload Colour Reference (JPG/PNG/WEBP, max 5MB)</span>
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleFileSelect("colourReferenceImage", f);
                              e.target.value = "";
                            }}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 4: ADDITIONAL CUSTOMISATION, BUDGET & TIMELINE ================= */}
        {currentStep === 4 && (
          <div className="space-y-8">
            {/* 6. Additional Customisation */}
            <div>
              <h3 className="text-xl font-serif font-bold text-stone-900 mb-1">
                6. Additional Customisation
              </h3>
              <p className="text-xs text-stone-500 mb-5">
                Specify engraving details, ornaments, or special artistic elements.
              </p>

              <div className="space-y-4">
                <div>
                  <label className={labelCls}>Engraving Required? *</label>
                  <div className="flex gap-3">
                    {["No", "Yes"].map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => updateField("engravingRequired", choice)}
                        className={`px-6 py-2.5 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
                          formData.engravingRequired === choice
                            ? "border-amber-600 bg-amber-50 text-amber-900 shadow-sm"
                            : "border-stone-200 bg-stone-50 text-stone-700"
                        }`}
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conditional Engraving Text */}
                {formData.engravingRequired === "Yes" && (
                  <div className="bg-amber-50/40 border border-amber-200 rounded-2xl p-4">
                    <label className={labelCls}>
                      Engraving Text (Include exact spelling & language/script) *
                    </label>
                    <textarea
                      rows={2}
                      value={formData.engravingText}
                      onChange={(e) => updateField("engravingText", e.target.value)}
                      placeholder="e.g. 'ॐ नमः शिवाय' in Devanagari script, or family name & date..."
                      className={`${inputCls} resize-none`}
                    />
                  </div>
                )}

                <div>
                  <label className={labelCls}>Special Elements (Optional)</label>
                  <input
                    type="text"
                    value={formData.specialElements}
                    onChange={(e) => updateField("specialElements", e.target.value)}
                    placeholder="Ornaments, clothing folds, crown, chakra/flute, props, halo, etc."
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Other Instructions (Optional)</label>
                  <textarea
                    rows={3}
                    value={formData.otherInstructions}
                    onChange={(e) =>
                      updateField("otherInstructions", e.target.value)
                    }
                    placeholder="Any additional notes, Vastu requirements, or reference context..."
                    className={`${inputCls} resize-none`}
                  />
                </div>
              </div>
            </div>

            <hr className="border-stone-100" />

            {/* 7. Budget & Timeline */}
            <div>
              <h3 className="text-xl font-serif font-bold text-stone-900 mb-1">
                7. Budget & Timeline
              </h3>
              <p className="text-xs text-stone-500 mb-5">
                Helps us recommend the ideal stone grade and detail work within your range.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Estimated Budget (Optional)</label>
                  <select
                    value={formData.estimatedBudget}
                    onChange={(e) =>
                      updateField("estimatedBudget", e.target.value)
                    }
                    className={inputCls}
                  >
                    <option value="">Select budget range</option>
                    {[
                      "Below ₹5,000",
                      "₹5,000–₹10,000",
                      "₹10,000–₹25,000",
                      "₹25,000–₹50,000",
                      "₹50,000–₹1,00,000",
                      "Above ₹1,00,000",
                      "Need quotation",
                    ].map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>
                    Required Delivery Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={formData.requiredDeliveryDate}
                    onChange={(e) =>
                      updateField("requiredDeliveryDate", e.target.value)
                    }
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Urgency (Optional)</label>
                  <select
                    value={formData.urgency}
                    onChange={(e) => updateField("urgency", e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Select urgency</option>
                    {[
                      "Flexible",
                      "Within 1 month",
                      "1–3 months",
                      "Specific date",
                    ].map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 5: DELIVERY, CONTACT PREFERENCE & CONSENT ================= */}
        {currentStep === 5 && (
          <div className="space-y-8">
            {/* 8. Delivery & Installation Information */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-xl font-serif font-bold text-stone-900">
                    8. Delivery & Installation Information
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Full street address is not required now — it will be collected only after order confirmation.
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs text-amber-700 font-medium cursor-pointer bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200/70 shrink-0">
                  <input
                    type="checkbox"
                    checked={formData.deliverySameAsCustomer}
                    onChange={(e) =>
                      updateField("deliverySameAsCustomer", e.target.checked)
                    }
                    className="accent-amber-600"
                  />
                  Same as customer city/PIN
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className={labelCls}>Delivery City *</label>
                  <input
                    type="text"
                    disabled={formData.deliverySameAsCustomer}
                    value={formData.deliveryCity}
                    onChange={(e) => updateField("deliveryCity", e.target.value)}
                    placeholder="City"
                    className={`${inputCls} ${
                      formData.deliverySameAsCustomer ? "bg-stone-100 opacity-80" : ""
                    }`}
                  />
                </div>

                <div>
                  <label className={labelCls}>Delivery State *</label>
                  <input
                    type="text"
                    disabled={formData.deliverySameAsCustomer}
                    value={formData.deliveryState}
                    onChange={(e) => updateField("deliveryState", e.target.value)}
                    placeholder="State"
                    className={`${inputCls} ${
                      formData.deliverySameAsCustomer ? "bg-stone-100 opacity-80" : ""
                    }`}
                  />
                </div>

                <div>
                  <label className={labelCls}>Delivery PIN Code *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    disabled={formData.deliverySameAsCustomer}
                    value={formData.deliveryPincode}
                    onChange={(e) =>
                      updateField("deliveryPincode", e.target.value)
                    }
                    placeholder="6-digit PIN"
                    className={`${inputCls} ${
                      formData.deliverySameAsCustomer ? "bg-stone-100 opacity-80" : ""
                    }`}
                  />
                </div>

                <div>
                  <label className={labelCls}>Installation Required?</label>
                  <select
                    value={formData.installationRequired}
                    onChange={(e) =>
                      updateField("installationRequired", e.target.value)
                    }
                    className={inputCls}
                  >
                    <option value="">Select option</option>
                    {["Yes", "No", "Not sure"].map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <hr className="border-stone-100" />

            {/* 9. Contact Preference & Consent */}
            <div>
              <h3 className="text-xl font-serif font-bold text-stone-900 mb-4">
                9. Contact Preference & Consent
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className={labelCls}>Preferred Contact Method *</label>
                  <select
                    value={formData.preferredContactMethod}
                    onChange={(e) =>
                      updateField("preferredContactMethod", e.target.value)
                    }
                    className={inputCls}
                  >
                    {["WhatsApp", "Phone call", "Email"].map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>
                    Preferred Contact Time (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.preferredContactTime}
                    onChange={(e) =>
                      updateField("preferredContactTime", e.target.value)
                    }
                    placeholder="e.g. Morning 10 AM – 1 PM, Evening after 5 PM"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="space-y-3 bg-stone-50 p-5 rounded-2xl border border-stone-200">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.privacyConsent}
                    onChange={(e) =>
                      updateField("privacyConsent", e.target.checked)
                    }
                    className="mt-1 w-4 h-4 accent-amber-600 shrink-0"
                  />
                  <span className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                    <strong>Privacy Consent *:</strong> I agree that The Stone Origin may use these details and uploaded files to review and respond to my enquiry.
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.termsAcknowledgement}
                    onChange={(e) =>
                      updateField("termsAcknowledgement", e.target.checked)
                    }
                    className="mt-1 w-4 h-4 accent-amber-600 shrink-0"
                  />
                  <span className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                    <strong>Terms Acknowledgement *:</strong> I understand this is an enquiry, not a confirmed order, and price/timeline will be confirmed after review.
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Footer Buttons */}
        <div className="pt-6 border-t border-stone-100 flex flex-col-reverse sm:flex-row items-center justify-between gap-4">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={handlePrev}
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-3.5 rounded-full border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ChevronLeft size={16} />
              <span>Previous Step</span>
            </button>
          ) : (
            <div />
          )}

          {currentStep < STEPS.length ? (
            <button
              type="button"
              onClick={handleNext}
              className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-stone-900 hover:bg-amber-600 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-stone-900/10 transition-colors cursor-pointer"
            >
              <span>Next Step</span>
              <ChevronRight size={16} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#25D366] hover:bg-[#1DA851] text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-green-900/15 transition-all disabled:opacity-70 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>{submitStatusText || "Submitting Enquiry..."}</span>
                </>
              ) : (
                <>
                  <MessageCircle size={18} />
                  <span>Submit & Send Enquiry on WhatsApp</span>
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
