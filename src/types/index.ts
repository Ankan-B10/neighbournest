export interface Review {
  id: string;
  rating: number;
  comment: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  images?: string[];
  price: number;
  location: string;
  country: string;
  category?: string;
  serviceType?: "Homes" | "Experiences" | "Services";
  distance?: string;
  datesAvailable?: string;
  badge?: string;
  guestCount?: number;
  ownerId: string;
  ownerName: string;
  ownerEmail?: string;
  coordinates: Coordinates;
  reviews?: Review[];
  createdAt: string;
}

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export * from "./booking";
