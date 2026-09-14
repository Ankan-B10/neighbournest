import { db, isFirebaseConfigured } from "../src/lib/firebase";
import { initialListings } from "../src/lib/initialData";
import { doc, setDoc } from "firebase/firestore";

async function main() {
  console.log("Firebase configured:", isFirebaseConfigured);
  if (!db) {
    console.error("No Firestore db instance found!");
    process.exit(1);
  }

  console.log(`Starting to seed ${initialListings.length} listings into Firestore...`);
  let successCount = 0;
  for (const item of initialListings) {
    try {
      const docRef = doc(db, "listings", item.id);
      await setDoc(docRef, {
        ...item,
        createdAt: item.createdAt || new Date().toISOString()
      }, { merge: true });
      successCount++;
      console.log(`[${successCount}/${initialListings.length}] Seeded: ${item.id} (${item.serviceType || "Homes"}) - ${item.title}`);
    } catch (err: any) {
      console.error(`Error seeding ${item.id}:`, err?.message || err);
    }
  }

  console.log(`\n🎉 Successfully seeded ${successCount} / ${initialListings.length} listings to Firestore!`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Fatal seed error:", err);
  process.exit(1);
});
