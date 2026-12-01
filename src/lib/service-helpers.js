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

export const slugifyServiceHeading = (heading = "") => {
  return heading
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
};

// Fetch all services (sorted oldest-first so admin creation order is preserved)
export const getAllServices = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, "services"));
    const services = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      services.push({
        id: docSnap.id,
        ...data,
        slug: data.slug || slugifyServiceHeading(data.heading || docSnap.id),
      });
    });

    services.sort((a, b) => {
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
      return timeA - timeB;
    });

    return { services, error: null };
  } catch (error) {
    console.warn("Could not fetch services:", error?.message || error);
    return { services: [], error: error.message };
  }
};

// Add a new service (Admin Only)
export const addService = async (serviceData) => {
  try {
    const slug =
      serviceData.slug || slugifyServiceHeading(serviceData.heading || "service");
    const docRef = await addDoc(collection(db, "services"), {
      ...serviceData,
      slug,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: docRef.id, error: null };
  } catch (error) {
    console.error("Error adding service:", error);
    return { id: null, error: error.message };
  }
};

// Update an existing service (Admin Only)
export const updateService = async (id, serviceData) => {
  try {
    const slug =
      serviceData.slug || slugifyServiceHeading(serviceData.heading || id);
    const docRef = doc(db, "services", id);
    await updateDoc(docRef, {
      ...serviceData,
      slug,
      updatedAt: serverTimestamp(),
    });
    return { error: null };
  } catch (error) {
    console.error("Error updating service:", error);
    return { error: error.message };
  }
};

// Delete a service (Admin Only)
export const deleteService = async (id) => {
  try {
    await deleteDoc(doc(db, "services", id));
    return { error: null };
  } catch (error) {
    console.error("Error deleting service:", error);
    return { error: error.message };
  }
};
