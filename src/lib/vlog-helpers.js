import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export const MAX_VLOGS = 20;

export const VLOG_CATEGORIES = [
  "Carving Process",
  "Workshop Tour",
  "Behind the Scenes",
  "Delivery & Installation",
  "Sacred Heritage",
];

/**
 * Extracts YouTube video ID from standard, share, embed, or Shorts URLs.
 */
export const extractYouTubeId = (url = "") => {
  if (!url) return null;
  const trimmed = String(url).trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match && match[1]) return match[1];
  }
  return null;
};

export const getYouTubeThumbnail = (url = "") => {
  const id = extractYouTubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "";
};

const getMillis = (ts) => {
  if (!ts) return Date.now();
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  return 0;
};

/**
 * Fetch all vlogs sorted newest-first (capped at MAX_VLOGS = 20).
 */
export const getAllVlogs = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, "vlogs"));
    const vlogs = [];
    querySnapshot.forEach((docSnap) => {
      vlogs.push({ id: docSnap.id, ...docSnap.data() });
    });

    vlogs.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));

    return { vlogs: vlogs.slice(0, MAX_VLOGS), error: null };
  } catch (error) {
    console.warn("Could not fetch vlogs:", error?.message || error);
    return { vlogs: [], error: error.message };
  }
};

/**
 * Add a new vlog and enforce FIFO limit of 20 vlogs:
 * When total exceeds 20, automatically delete the oldest uploaded vlog(s).
 */
export const addVlog = async (vlogData) => {
  try {
    const docRef = await addDoc(collection(db, "vlogs"), {
      ...vlogData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Enforce 20-vlog FIFO retention policy (keep newest 20, delete oldest)
    let deletedCount = 0;
    try {
      const snapshot = await getDocs(collection(db, "vlogs"));
      const allVlogs = [];
      snapshot.forEach((d) => {
        allVlogs.push({ id: d.id, ...d.data() });
      });

      if (allVlogs.length > MAX_VLOGS) {
        // Sort oldest first; treat newly created doc (or missing timestamp) as newest
        allVlogs.sort((a, b) => {
          const timeA = a.id === docRef.id ? Number.MAX_SAFE_INTEGER : getMillis(a.createdAt);
          const timeB = b.id === docRef.id ? Number.MAX_SAFE_INTEGER : getMillis(b.createdAt);
          return timeA - timeB;
        });

        const excessCount = allVlogs.length - MAX_VLOGS;
        const oldestToDelete = allVlogs.slice(0, excessCount);

        for (const oldDoc of oldestToDelete) {
          if (oldDoc.id !== docRef.id) {
            await deleteDoc(doc(db, "vlogs", oldDoc.id));
            deletedCount++;
          }
        }
      }
    } catch (cleanupErr) {
      console.warn("FIFO vlog cleanup warning:", cleanupErr?.message || cleanupErr);
    }

    return { id: docRef.id, deletedCount, error: null };
  } catch (error) {
    console.warn("Error adding vlog:", error?.message || error);
    return { id: null, deletedCount: 0, error: error.message };
  }
};

/**
 * Update an existing vlog without altering its original createdAt order.
 */
export const updateVlog = async (id, vlogData) => {
  try {
    const docRef = doc(db, "vlogs", id);
    await updateDoc(docRef, {
      ...vlogData,
      updatedAt: serverTimestamp(),
    });
    return { error: null };
  } catch (error) {
    console.warn("Error updating vlog:", error?.message || error);
    return { error: error.message };
  }
};

/**
 * Manually delete a vlog (Admin Only).
 */
export const deleteVlog = async (id) => {
  try {
    await deleteDoc(doc(db, "vlogs", id));
    return { error: null };
  } catch (error) {
    console.warn("Error deleting vlog:", error?.message || error);
    return { error: error.message };
  }
};
