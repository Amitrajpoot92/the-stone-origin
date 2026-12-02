import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export const ENQUIRY_STATUSES = [
  "New",
  "Under Review",
  "Contacted",
  "Requirement Discussion",
  "Quotation Sent",
  "Awaiting Approval",
  "Advance Received",
  "In Production",
  "Completed",
  "Delivered",
  "Cancelled",
];

export const QUOTATION_STATUSES = [
  "Not Sent",
  "Drafting",
  "Sent",
  "Approved",
  "Revised",
  "Rejected",
];

/**
 * Generates sequential Enquiry ID like TSO-CUS-0001 using an atomic Firestore counter.
 * Falls back to a random suffix if the counter transaction is unavailable.
 */
export const generateEnquiryId = async () => {
  try {
    const counterRef = doc(db, "counters", "custom_enquiries");
    const nextSeq = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      if (!counterSnap.exists()) {
        transaction.set(counterRef, { seq: 1 });
        return 1;
      }
      const currentSeq = Number(counterSnap.data().seq) || 0;
      const updatedSeq = currentSeq + 1;
      transaction.update(counterRef, { seq: updatedSeq });
      return updatedSeq;
    });

    return `TSO-CUS-${String(nextSeq).padStart(4, "0")}`;
  } catch (error) {
    console.warn("Counter fallback for enquiryId:", error?.message || error);
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `TSO-CUS-${randomNum}`;
  }
};

/**
 * Uploads a single image file via the existing /api/upload (ImageKit) endpoint.
 */
export const uploadEnquiryFile = async (file) => {
  const uploadData = new FormData();
  uploadData.append("file", file);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: uploadData,
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.error || `Failed to upload ${file.name}`);
  }

  const data = await res.json();
  return data.url;
};

/**
 * Saves a submitted custom statue enquiry to Firestore.
 */
export const createCustomEnquiry = async (enquiryPayload) => {
  try {
    const enquiryId = await generateEnquiryId();

    const docRef = await addDoc(collection(db, "custom_enquiries"), {
      enquiryId,
      ...enquiryPayload,
      internalNotes: "",
      quotationDetails: {
        estimatedCost: "",
        approvedQuote: "",
        validity: "",
        quotationStatus: "Not Sent",
      },
      followUp: {
        nextFollowUpDate: "",
        assignedPerson: "",
      },
      status: "New",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return { id: docRef.id, enquiryId, error: null };
  } catch (error) {
    console.warn("Error creating custom enquiry:", error?.message || error);
    return { id: null, enquiryId: null, error: error.message };
  }
};

/**
 * Fetches all custom enquiries for the Admin Dashboard (newest first).
 */
export const getAllCustomEnquiries = async () => {
  try {
    const snapshot = await getDocs(collection(db, "custom_enquiries"));
    const enquiries = [];
    snapshot.forEach((docSnap) => {
      enquiries.push({ id: docSnap.id, ...docSnap.data() });
    });

    enquiries.sort((a, b) => {
      const timeA = a.createdAt?.toMillis
        ? a.createdAt.toMillis()
        : a.createdAt?.seconds
        ? a.createdAt.seconds * 1000
        : 0;
      const timeB = b.createdAt?.toMillis
        ? b.createdAt.toMillis()
        : b.createdAt?.seconds
        ? b.createdAt.seconds * 1000
        : 0;
      return timeB - timeA;
    });

    return { enquiries, error: null };
  } catch (error) {
    console.warn("Error fetching custom enquiries:", error?.message || error);
    return { enquiries: [], error: error.message };
  }
};

/**
 * Updates enquiry status, internal notes, quotation details, or follow-up (Admin Only).
 */
export const updateCustomEnquiry = async (docId, updates) => {
  try {
    const docRef = doc(db, "custom_enquiries", docId);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    return { error: null };
  } catch (error) {
    console.warn("Error updating custom enquiry:", error?.message || error);
    return { error: error.message };
  }
};

/**
 * Formats an Indian/international phone number for wa.me links.
 */
export const formatWhatsAppDigits = (raw = "") => {
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
};
