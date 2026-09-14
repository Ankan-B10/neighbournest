import { db, isFirebaseConfigured, storage } from "./firebase";
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  DocumentData,
  Unsubscribe
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { initialListings } from "./initialData";
import { Listing, Review, AuthUser, Coordinates } from "@/types";

const LOCAL_STORAGE_KEY = "neighbournest_listings_data";

export const CITY_COORDINATES: Record<string, Coordinates> = {
  goa: { lat: 15.2993, lng: 73.8567 },
  mumbai: { lat: 19.0760, lng: 72.8777 },
  delhi: { lat: 28.6139, lng: 77.2090 },
  "new delhi": { lat: 28.6139, lng: 77.2090 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  manali: { lat: 32.2396, lng: 77.1892 },
  shimla: { lat: 31.1048, lng: 77.1734 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  udaipur: { lat: 24.5854, lng: 73.7125 },
  alleppey: { lat: 9.4981, lng: 76.3388 },
  alappuzha: { lat: 9.4981, lng: 76.3388 },
  munnar: { lat: 10.0889, lng: 77.0595 },
  srinagar: { lat: 34.0837, lng: 74.7973 },
  kashmir: { lat: 34.0837, lng: 74.7973 },
  darjeeling: { lat: 27.0410, lng: 88.2663 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
  rishikesh: { lat: 30.0869, lng: 78.2676 },
  pune: { lat: 18.5204, lng: 73.8567 },
  hyderabad: { lat: 17.3850, lng: 78.4867 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  bali: { lat: -8.8149, lng: 115.0884 },
  kyoto: { lat: 35.0116, lng: 135.7681 },
  tokyo: { lat: 35.6762, lng: 139.6503 },
  zermatt: { lat: 45.9765, lng: 7.7491 },
  paris: { lat: 48.8566, lng: 2.3522 },
  london: { lat: 51.5074, lng: -0.1278 },
  dubai: { lat: 25.2048, lng: 55.2708 },
  singapore: { lat: 1.3521, lng: 103.8198 },
  newyork: { lat: 40.7128, lng: -74.0060 },
  "new york": { lat: 40.7128, lng: -74.0060 },
  jaisalmer: { lat: 26.9157, lng: 70.9083 },
  pondicherry: { lat: 11.9416, lng: 79.8083 },
  puducherry: { lat: 11.9416, lng: 79.8083 },
  kasol: { lat: 32.0100, lng: 77.3150 }
};

export function getCoordinatesForCity(city: string): Coordinates {
  if (!city) return { lat: 28.6139, lng: 77.2090 };
  const key = city.trim().toLowerCase();
  for (const [name, coords] of Object.entries(CITY_COORDINATES)) {
    if (key.includes(name) || name.includes(key)) {
      return coords;
    }
  }
  return { lat: 28.6139, lng: 77.2090 };
}

function parseFirestoreDoc(id: string, data: DocumentData): Listing {
  let createdAtStr = new Date().toISOString();
  if (data.createdAt) {
    if (typeof data.createdAt === "string") {
      createdAtStr = data.createdAt;
    } else if (data.createdAt.toDate && typeof data.createdAt.toDate === "function") {
      createdAtStr = data.createdAt.toDate().toISOString();
    } else if (data.createdAt.seconds) {
      createdAtStr = new Date(data.createdAt.seconds * 1000).toISOString();
    }
  }

  const mainImg =
    data.imageUrl ||
    "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80";

  return {
    id,
    title: data.title || "",
    description: data.description || "",
    price: Number(data.price || 0),
    location: data.location || "",
    country: data.country || "India",
    category: data.category || "Standard",
    serviceType: data.serviceType || "Homes",
    imageUrl: mainImg,
    images: Array.isArray(data.images) && data.images.length > 0 ? data.images : [mainImg],
    distance: data.distance || "",
    datesAvailable: data.datesAvailable || "",
    badge: data.badge || "",
    guestCount: Number(data.guestCount || 2),
    ownerId: data.ownerId || "demo-owner-1",
    ownerName: data.ownerName || "NeighbourNest Host",
    ownerEmail: data.ownerEmail || "",
    coordinates: data.coordinates || getCoordinatesForCity(data.location || ""),
    reviews: Array.isArray(data.reviews) ? data.reviews : [],
    createdAt: createdAtStr
  };
}

export const getLocalListings = (): Listing[] => {
  if (typeof window === "undefined") return initialListings;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initialListings));
      return initialListings;
    }
    const parsed: Listing[] = JSON.parse(raw);
    const existingIds = new Set(parsed.map((item) => item.id));
    const merged = [...parsed];
    for (const initItem of initialListings) {
      if (!existingIds.has(initItem.id)) {
        merged.push(initItem);
      }
    }

    let updated = false;
    const initialMap = new Map(initialListings.map((l) => [l.id, l]));
    for (let i = 0; i < merged.length; i++) {
      const match = initialMap.get(merged[i].id);
      if (match) {
        if (merged[i].serviceType !== match.serviceType) {
          merged[i].serviceType = match.serviceType;
          updated = true;
        }
        if (merged[i].category !== match.category) {
          merged[i].category = match.category;
          updated = true;
        }
        if (merged[i].title !== match.title) {
          merged[i].title = match.title;
          updated = true;
        }
        if (merged[i].location !== match.location) {
          merged[i].location = match.location;
          updated = true;
        }
        if (!merged[i].images || merged[i].images?.length === 0 || merged[i].images?.length !== match.images?.length) {
          merged[i].images = match.images;
          updated = true;
        }
        if (merged[i].distance !== match.distance) {
          merged[i].distance = match.distance;
          updated = true;
        }
        if (merged[i].datesAvailable !== match.datesAvailable) {
          merged[i].datesAvailable = match.datesAvailable;
          updated = true;
        }
        if (merged[i].badge !== match.badge) {
          merged[i].badge = match.badge;
          updated = true;
        }
        if (merged[i].imageUrl !== match.imageUrl) {
          merged[i].imageUrl = match.imageUrl;
          updated = true;
        }
      }
    }

    if (merged.length !== parsed.length || updated) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
    }
    return merged;
  } catch {
    return initialListings;
  }
};

export const saveLocalListings = (data: Listing[]): void => {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn("Local storage write failed:", e);
    }
  }
};

/**
 * Seeds all initial listings into Cloud Firestore using their stable IDs (stay-1..stay-14, exp-1..exp-14, srv-1..srv-13)
 */
export async function seedFirestoreListings(): Promise<{ success: boolean; count: number; error?: string }> {
  if (!isFirebaseConfigured || !db) {
    return { success: false, count: 0, error: "Firebase is not configured yet." };
  }

  try {
    let count = 0;
    for (const item of initialListings) {
      const docRef = doc(db, "listings", item.id);
      await setDoc(docRef, {
        ...item,
        createdAt: item.createdAt || new Date().toISOString()
      }, { merge: true });
      count++;
    }
    return { success: true, count };
  } catch (err: any) {
    console.warn("Firestore seed failed:", err);
    return { success: false, count: 0, error: err.message };
  }
}

/**
 * Real-time listener for all listings. Emits updates whenever Firestore changes.
 */
export function subscribeToListings(
  callback: (listings: Listing[], isLive: boolean) => void
): Unsubscribe {
  // Immediately provide cached/local data to prevent blank screen
  const initial = getLocalListings();
  callback(initial, false);

  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  try {
    const q = collection(db, "listings");
    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        if (snapshot.empty) {
          // Firestore is connected but collection is fresh & empty -> auto seed!
          console.log("Firestore listings collection is empty, auto-seeding initial places...");
          await seedFirestoreListings();
          return;
        }

        const items: Listing[] = snapshot.docs.map((d) => parseFirestoreDoc(d.id, d.data()));

        // Guarantee that all initialListings (experiences, services, homes) are preserved
        const firestoreIds = new Set(items.map((i) => i.id));
        const mergedWithInitial = [...items];
        const missingFromFirestore: Listing[] = [];

        for (const init of initialListings) {
          if (!firestoreIds.has(init.id)) {
            mergedWithInitial.push(init);
            missingFromFirestore.push(init);
          }
        }

        // Auto-heal: seed missing experiences and services to Firestore in background
        if (missingFromFirestore.length > 0 && db) {
          for (const missingItem of missingFromFirestore) {
            setDoc(doc(db, "listings", missingItem.id), {
              ...missingItem,
              createdAt: missingItem.createdAt || new Date().toISOString()
            }, { merge: true }).catch((e) => console.warn("Background seed item error:", e));
          }
        }

        // Sort by createdAt descending
        mergedWithInitial.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        saveLocalListings(mergedWithInitial);
        callback(mergedWithInitial, true);
      },
      (err) => {
        console.warn("Firestore onSnapshot error, continuing in local mode:", err);
        callback(getLocalListings(), false);
      }
    );

    return unsubscribe;
  } catch (err) {
    console.warn("Failed to subscribe to Firestore:", err);
    return () => {};
  }
}

/**
 * Real-time listener for a single listing with robust fallback to initialListings & auto-heal.
 */
export function subscribeToListing(
  id: string,
  callback: (listing: Listing | null) => void
): Unsubscribe {
  if (!id) return () => {};

  // Find in local storage or built-in initialListings (experiences, services, stays)
  const localList = getLocalListings();
  const fallbackItem = localList.find((item) => item.id === id) || initialListings.find((item) => item.id === id) || null;
  
  // Immediately emit fallback to avoid blank screen or 404
  callback(fallbackItem);

  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  try {
    const docRef = doc(db, "listings", id);
    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const item = parseFirestoreDoc(snapshot.id, snapshot.data());
          callback(item);
        } else if (fallbackItem) {
          // If Firestore is missing this doc but it exists in initialData, keep showing it!
          callback(fallbackItem);

          // Auto-heal by writing this document into Firestore so it permanently exists in the database
          setDoc(docRef, {
            ...fallbackItem,
            createdAt: fallbackItem.createdAt || new Date().toISOString()
          }, { merge: true }).catch((err) => console.warn("Auto-heal listing doc error:", err));
        } else {
          callback(null);
        }
      },
      (err) => {
        console.warn("Firestore single doc snapshot error, using local fallback:", err);
        callback(fallbackItem);
      }
    );
    return unsubscribe;
  } catch {
    return () => {};
  }
}

export async function uploadListingImage(file: File): Promise<string | null> {
  if (!file) return null;

  if (isFirebaseConfigured && storage) {
    try {
      const storageRef = ref(storage, `listings/${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      return await getDownloadURL(snapshot.ref);
    } catch (err) {
      console.warn("Firebase Storage upload failed, falling back to data URL:", err);
    }
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function getListings(): Promise<Listing[]> {
  if (isFirebaseConfigured && db) {
    try {
      const snapshot = await getDocs(collection(db, "listings"));
      if (snapshot.empty) {
        await seedFirestoreListings();
        const fresh = await getDocs(collection(db, "listings"));
        const items = fresh.docs.map((d) => parseFirestoreDoc(d.id, d.data()));
        items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        saveLocalListings(items);
        return items;
      }

      const items = snapshot.docs.map((d) => parseFirestoreDoc(d.id, d.data()));
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      saveLocalListings(items);
      return items;
    } catch (err) {
      console.warn("Firestore fetch error, using local data:", err);
      return getLocalListings();
    }
  }

  return getLocalListings();
}

export async function getListingById(id: string): Promise<Listing | null> {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, "listings", id);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        return parseFirestoreDoc(snapshot.id, snapshot.data());
      }
    } catch (err) {
      console.warn("Firestore get doc error:", err);
    }
  }

  const list = getLocalListings();
  const fallback = list.find((item) => item.id === id) || initialListings.find((item) => item.id === id) || null;

  if (fallback && isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, "listings", id);
      setDoc(docRef, {
        ...fallback,
        createdAt: fallback.createdAt || new Date().toISOString()
      }, { merge: true }).catch(() => {});
    } catch {}
  }

  return fallback;
}

export async function createListing(
  listingData: Partial<Listing>,
  currentUser: AuthUser | null
): Promise<Listing> {
  const coordinates = listingData.coordinates || getCoordinatesForCity(listingData.location || "");

  const newListing: Omit<Listing, "id"> = {
    title: listingData.title || "",
    description: listingData.description || "",
    price: Number(listingData.price || 0),
    location: listingData.location || "",
    country: listingData.country || "India",
    category: listingData.category || "Standard",
    imageUrl:
      listingData.imageUrl ||
      "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80",
    ownerId: currentUser?.uid || "demo-owner-1",
    ownerName: currentUser?.displayName || currentUser?.email?.split("@")[0] || "NeighbourNest Host",
    ownerEmail: currentUser?.email || "",
    coordinates: coordinates,
    reviews: [],
    createdAt: new Date().toISOString()
  };

  if (isFirebaseConfigured && db) {
    try {
      const docRef = await addDoc(collection(db, "listings"), newListing);
      const created: Listing = { id: docRef.id, ...newListing };
      const local = getLocalListings();
      saveLocalListings([created, ...local]);
      return created;
    } catch (err) {
      console.warn("Firestore addDoc failed, using local storage:", err);
    }
  }

  const list = getLocalListings();
  const created: Listing = { id: `local-${Date.now()}`, ...newListing };
  saveLocalListings([created, ...list]);
  return created;
}

export async function updateListing(id: string, updatedFields: Partial<Listing>): Promise<boolean> {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, "listings", id);
      await updateDoc(docRef, updatedFields as DocumentData);
    } catch (err) {
      console.warn("Firestore updateDoc error:", err);
    }
  }

  const list = getLocalListings();
  const updatedList = list.map((item) =>
    item.id === id ? { ...item, ...updatedFields } : item
  );
  saveLocalListings(updatedList);
  return true;
}

export async function deleteListing(id: string): Promise<boolean> {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, "listings", id);
      await deleteDoc(docRef);
    } catch (err) {
      console.warn("Firestore deleteDoc error:", err);
    }
  }

  const list = getLocalListings();
  const filtered = list.filter((item) => item.id !== id);
  saveLocalListings(filtered);
  return true;
}

export async function addReview(
  listingId: string,
  reviewData: { rating: number; comment: string },
  currentUser: AuthUser | null
): Promise<Review | null> {
  const newReview: Review = {
    id: `rev-${Date.now()}`,
    rating: Number(reviewData.rating),
    comment: reviewData.comment,
    authorId: currentUser?.uid || "anon",
    authorName: currentUser?.displayName || currentUser?.email?.split("@")[0] || "Traveler",
    createdAt: new Date().toISOString().split("T")[0]
  };

  const listing = await getListingById(listingId);
  if (!listing) return null;

  const currentReviews = Array.isArray(listing.reviews) ? listing.reviews : [];
  const updatedReviews = [newReview, ...currentReviews];

  await updateListing(listingId, { reviews: updatedReviews });
  return newReview;
}

export async function deleteReview(listingId: string, reviewId: string): Promise<boolean> {
  const listing = await getListingById(listingId);
  if (!listing) return false;

  const currentReviews = Array.isArray(listing.reviews) ? listing.reviews : [];
  const updatedReviews = currentReviews.filter((r) => r.id !== reviewId);

  await updateListing(listingId, { reviews: updatedReviews });
  return true;
}
