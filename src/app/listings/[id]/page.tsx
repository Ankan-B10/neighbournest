"use client";

import { useEffect, useState, useMemo, FormEvent, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  getListingById,
  subscribeToListing,
  deleteListing,
  addReview,
  deleteReview
} from "@/lib/listingsService";
import { useAuth } from "@/context/AuthContext";
import Map from "@/components/Map";
import BookingModal from "@/components/BookingModal";
import { Listing } from "@/types";
import {
  MapPin,
  Star,
  Trash2,
  Edit,
  ArrowLeft,
  Calendar,
  ShieldCheck,
  Send,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  X,
  Images,
  Lock
} from "lucide-react";

function ListingDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Multi-image gallery & lightbox states
  const [mobileImgIdx, setMobileImgIdx] = useState<number>(0);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);
  const [lightboxIdx, setLightboxIdx] = useState<number>(0);

  // Booking Modal Drawer state
  const [bookingModalOpen, setBookingModalOpen] = useState<boolean>(false);

  const id = params?.id as string;

  // If returning from login with ?reserve=true and authenticated, auto-open reservation drawer
  useEffect(() => {
    if (user && searchParams?.get("reserve") === "true") {
      setBookingModalOpen(true);
    }
  }, [user, searchParams]);

  const handleReserveClick = () => {
    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(`/listings/${id}?reserve=true`)}`);
      return;
    }
    setBookingModalOpen(true);
  };

  const getBackHref = () => {
    // 1. If explicit search params exist in current URL (e.g. ?service=Homes)
    const qs = searchParams ? searchParams.toString() : "";
    if (qs) {
      return `/listings?${qs}`;
    }

    // 2. If stored in sessionStorage from previous browsing
    if (typeof window !== "undefined") {
      const saved = sessionStorage.getItem("neighbournest_return_url");
      if (saved && saved.startsWith("/listings")) {
        return saved;
      }
    }

    // 3. Fallback based on listing's serviceType
    if (listing?.serviceType === "Experiences") {
      return "/listings?service=Experiences";
    }
    if (listing?.serviceType === "Services") {
      return "/listings?service=Services";
    }
    if (listing?.serviceType === "Homes") {
      return "/listings?service=Homes";
    }
    return "/listings";
  };

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    if (
      typeof window !== "undefined" &&
      window.history.length > 1 &&
      (document.referrer?.includes(window.location.host) || sessionStorage.getItem("neighbournest_return_url"))
    ) {
      router.back();
    } else {
      router.push(getBackHref());
    }
  };

  const backLabel = useMemo(() => {
    const fromParam = searchParams ? searchParams.get("service") : null;
    if (fromParam === "Experiences" || listing?.serviceType === "Experiences") return "Back to Experiences";
    if (fromParam === "Services" || listing?.serviceType === "Services") return "Back to Services";
    if (fromParam === "Homes" || listing?.serviceType === "Homes") return "Back to Stays";
    return "Back to Stays";
  }, [searchParams, listing?.serviceType]);

  const images = useMemo(() => {
    if (Array.isArray(listing?.images) && listing.images.length > 0) {
      return listing.images;
    }
    return [
      listing?.imageUrl ||
      "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80"
    ];
  }, [listing?.images, listing?.imageUrl]);

  const openLightbox = (idx: number) => {
    setLightboxIdx(idx);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
  };

  const nextPhoto = () => {
    setLightboxIdx((prev) => (prev + 1) % images.length);
  };

  const prevPhoto = () => {
    setLightboxIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") nextPhoto();
      if (e.key === "ArrowLeft") prevPhoto();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, images.length]);

  useEffect(() => {
    if (!id) return;
    const unsubscribe = subscribeToListing(id, (data) => {
      setListing(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [id]);

  const handleDeleteListing = async () => {
    if (!confirm("Are you sure you want to delete this listing?")) return;
    try {
      await deleteListing(id);
      router.push(getBackHref());
    } catch (err: any) {
      alert("Failed to delete listing: " + err.message);
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (!comment.trim()) {
      setErrorMsg("Please enter a comment for your review.");
      return;
    }

    setSubmittingReview(true);
    setErrorMsg("");

    try {
      const newRev = await addReview(id, { rating, comment }, user);
      if (newRev && listing) {
        setListing({
          ...listing,
          reviews: [newRev, ...(listing.reviews || [])]
        });
        setComment("");
        setRating(5);
      }
    } catch (err: any) {
      setErrorMsg("Failed to add review: " + err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm("Delete this review?")) return;
    try {
      await deleteReview(id, reviewId);
      if (listing) {
        setListing({
          ...listing,
          reviews: (listing.reviews || []).filter((r) => r.id !== reviewId)
        });
      }
    } catch (err: any) {
      alert("Failed to delete review: " + err.message);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <p className="text-slate-500 text-lg">Loading listing details...</p>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-800">Listing Not Found</h2>
        <p className="text-slate-500 my-4">
          The stay you are looking for does not exist or has been removed.
        </p>
        <Link
          href={getBackHref()}
          onClick={handleBack}
          className="inline-flex items-center px-6 py-3 rounded-full font-bold bg-[#E84F3A] text-white hover:bg-[#D33E2B] transition-colors cursor-pointer"
        >
          Back to Listings
        </Link>
      </div>
    );
  }

  const isOwner = user && listing.ownerId && user.uid === listing.ownerId;
  const reviews = Array.isArray(listing.reviews) ? listing.reviews : [];

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 pb-20">
      {/* Back Button */}
      <div className="my-5">
        <Link
          href={getBackHref()}
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 text-slate-500 dark:text-[#8F97A4] hover:text-slate-800 dark:hover:text-[#F5F7FA] text-sm font-semibold transition-colors group cursor-pointer"
        >
          <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1 duration-200" />
          <span>{backLabel}</span>
        </Link>
      </div>

      {/* Main Listing Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-5">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-[#F5F7FA] tracking-tight">
            {listing.title}
          </h1>
          <p className="flex items-center gap-1.5 text-slate-500 dark:text-[#8F97A4] mt-1.5 text-base font-medium">
            <MapPin size={18} className="text-[#E84F3A]" />
            <span>{listing.location}, {listing.country}</span>
          </p>
        </div>

        {/* Owner Controls */}
        {isOwner && (
          <div className="flex gap-2.5">
            <Link
              href={`/listings/${listing.id}/edit`}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-full bg-white dark:bg-[#181D26] border border-slate-200 dark:border-[#2A303B] hover:bg-slate-50 dark:hover:bg-[#202631] text-slate-700 dark:text-[#C9CED6] transition-colors"
            >
              <Edit size={16} />
              <span>Edit {listing.serviceType === "Experiences" ? "Experience" : listing.serviceType === "Services" ? "Service" : "Stay"}</span>
            </Link>
            <button
              onClick={handleDeleteListing}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors cursor-pointer"
            >
              <Trash2 size={16} />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      {/* Multi-Image Gallery Grid & Carousel */}
      <div className="w-full relative select-none">
        {/* Desktop / Tablet Multi-Image Collage (md and up) */}
        <div className="hidden md:block">
          {images.length >= 3 ? (
            <div className="grid grid-cols-3 gap-2.5 h-[440px] lg:h-[480px] rounded-3xl overflow-hidden shadow-lg relative bg-slate-100 dark:bg-[#151922]">
              {/* Main Prominent Photo (Left, 2 cols) */}
              <div
                onClick={() => openLightbox(0)}
                className="col-span-2 relative h-full group cursor-pointer overflow-hidden"
              >
                <img
                  src={images[0]}
                  alt={`${listing.title} - Main View`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-300" />
              </div>

              {/* Stacked Secondary Photos (Right, 1 col) */}
              <div className="col-span-1 flex flex-col gap-2.5 h-full">
                <div
                  onClick={() => openLightbox(1)}
                  className="relative flex-1 group cursor-pointer overflow-hidden"
                >
                  <img
                    src={images[1]}
                    alt={`${listing.title} - View 2`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-300" />
                </div>

                <div
                  onClick={() => openLightbox(2)}
                  className="relative flex-1 group cursor-pointer overflow-hidden"
                >
                  <img
                    src={images[2]}
                    alt={`${listing.title} - View 3`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-300" />
                </div>
              </div>

              {/* Show All Photos Button */}
              <button
                type="button"
                onClick={() => openLightbox(0)}
                className="absolute bottom-4 right-4 bg-white/95 dark:bg-[#151922]/95 hover:bg-white dark:hover:bg-[#1F2531] text-slate-800 dark:text-[#F5F7FA] backdrop-blur-md px-4 py-2.5 rounded-xl text-xs font-bold shadow-md flex items-center gap-2 border border-slate-200/80 dark:border-[#2A303B] transition-all hover:scale-105 active:scale-95 cursor-pointer z-10"
              >
                <Images size={15} className="text-[#E84F3A]" />
                <span>Show all {images.length} photos</span>
              </button>
            </div>
          ) : images.length === 2 ? (
            <div className="grid grid-cols-2 gap-2.5 h-[440px] lg:h-[480px] rounded-3xl overflow-hidden shadow-lg relative bg-slate-100 dark:bg-[#151922]">
              {images.map((img, idx) => (
                <div
                  key={idx}
                  onClick={() => openLightbox(idx)}
                  className="relative h-full group cursor-pointer overflow-hidden"
                >
                  <img
                    src={img}
                    alt={`${listing.title} - View ${idx + 1}`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-300" />
                </div>
              ))}
              <button
                type="button"
                onClick={() => openLightbox(0)}
                className="absolute bottom-4 right-4 bg-white/95 dark:bg-[#151922]/95 hover:bg-white dark:hover:bg-[#1F2531] text-slate-800 dark:text-[#F5F7FA] backdrop-blur-md px-4 py-2.5 rounded-xl text-xs font-bold shadow-md flex items-center gap-2 border border-slate-200/80 dark:border-[#2A303B] transition-all hover:scale-105 active:scale-95 cursor-pointer z-10"
              >
                <Images size={15} className="text-[#E84F3A]" />
                <span>Show all 2 photos</span>
              </button>
            </div>
          ) : (
            <div
              onClick={() => openLightbox(0)}
              className="w-full h-[440px] lg:h-[480px] rounded-3xl overflow-hidden shadow-lg relative group cursor-pointer bg-slate-100 dark:bg-[#151922]"
            >
              <img
                src={images[0]}
                alt={listing.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.01]"
              />
            </div>
          )}
        </div>

        {/* Mobile View with Interactive Swipeable Carousel (under md) */}
        <div className="block md:hidden relative rounded-2xl overflow-hidden shadow-md bg-slate-900 aspect-4/3 sm:aspect-16/9">
          <img
            src={images[mobileImgIdx] || images[0]}
            alt={`${listing.title} - View ${mobileImgIdx + 1}`}
            onClick={() => openLightbox(mobileImgIdx)}
            className="w-full h-full object-cover cursor-pointer"
          />

          {images.length > 1 && (
            <>
              {/* Prev Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMobileImgIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
                }}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 dark:bg-[#151922]/90 shadow-md flex items-center justify-center text-slate-700 dark:text-[#F5F7FA] cursor-pointer"
                aria-label="Previous image"
              >
                <ChevronLeft size={16} />
              </button>

              {/* Next Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMobileImgIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1));
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 dark:bg-[#151922]/90 shadow-md flex items-center justify-center text-slate-700 dark:text-[#F5F7FA] cursor-pointer"
                aria-label="Next image"
              >
                <ChevronRight size={16} />
              </button>

              {/* Badge Counter */}
              <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-bold text-white tracking-wide">
                {mobileImgIdx + 1} / {images.length}
              </div>

              {/* Dots indicator */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-full">
                {images.map((_, dotIdx) => (
                  <button
                    key={dotIdx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMobileImgIdx(dotIdx);
                    }}
                    className={`transition-all rounded-full cursor-pointer ${
                      dotIdx === mobileImgIdx
                        ? "w-4 h-1.5 bg-white"
                        : "w-1.5 h-1.5 bg-white/60 hover:bg-white"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Full-Screen Interactive Photo Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between select-none"
        >
          {/* Top Bar */}
          <div className="w-full flex items-center justify-between px-4 sm:px-8 py-4 border-b border-white/10 z-10">
            <div className="text-white text-sm sm:text-base font-semibold truncate max-w-[70%]">
              <span className="text-white/60 mr-2">{lightboxIdx + 1} / {images.length}</span>
              <span>{listing.title}</span>
            </div>
            <button
              type="button"
              onClick={closeLightbox}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close photo viewer"
            >
              <X size={20} />
            </button>
          </div>

          {/* Center Main Stage */}
          <div className="relative flex-1 flex items-center justify-center p-4 sm:p-8">
            {/* Prev Arrow */}
            {images.length > 1 && (
              <button
                type="button"
                onClick={prevPhoto}
                className="absolute left-3 sm:left-6 z-10 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center shadow-lg transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft size={24} />
              </button>
            )}

            {/* Active High-Res Photo */}
            <div className="max-w-6xl max-h-[72vh] w-full h-full flex items-center justify-center">
              <img
                src={images[lightboxIdx]}
                alt={`${listing.title} - Photo ${lightboxIdx + 1}`}
                className="max-w-full max-h-[72vh] object-contain rounded-2xl shadow-2xl transition-all duration-300"
              />
            </div>

            {/* Next Arrow */}
            {images.length > 1 && (
              <button
                type="button"
                onClick={nextPhoto}
                className="absolute right-3 sm:right-6 z-10 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center shadow-lg transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>

          {/* Bottom Thumbnails Strip */}
          <div className="w-full px-4 py-3 bg-black/60 border-t border-white/10 flex items-center justify-center gap-2.5 overflow-x-auto">
            {images.map((img, tIdx) => (
              <button
                key={tIdx}
                type="button"
                onClick={() => setLightboxIdx(tIdx)}
                className={`relative w-16 h-12 sm:w-20 sm:h-14 rounded-xl overflow-hidden shrink-0 transition-all cursor-pointer ${
                  tIdx === lightboxIdx
                    ? "ring-2 ring-white scale-105 opacity-100"
                    : "opacity-40 hover:opacity-80"
                }`}
              >
                <img
                  src={img}
                  alt={`Thumbnail ${tIdx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Two Column Layout: Details & Sticky Reservation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mt-10 items-start">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2">
          {/* Host Info */}
          <div className="flex items-center gap-4 pb-6 border-b border-slate-200 dark:border-[#252B35]">
            <div className="w-13 h-13 rounded-full bg-gradient-to-tr from-[#E84F3A] to-rose-600 text-white flex items-center justify-center font-bold text-xl shadow-md">
              {listing.ownerName ? listing.ownerName[0].toUpperCase() : "H"}
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-[#F5F7FA]">
                Hosted by {listing.ownerName || "NeighbourNest Host"}
              </h3>
              <p className="text-slate-500 dark:text-[#8F97A4] text-xs flex items-center gap-1 mt-0.5">
                <ShieldCheck size={15} className="text-emerald-500" />
                <span>Verified NeighbourNest Host</span>
              </p>
            </div>
          </div>

          {/* About Listing */}
          <div className="py-8 border-b border-slate-200 dark:border-[#252B35]">
            <h4 className="text-xl font-bold text-slate-900 dark:text-[#F5F7FA] mb-3">About this {listing.serviceType === "Experiences" ? "experience" : listing.serviceType === "Services" ? "service" : "place"}</h4>
            <p className="text-slate-700 dark:text-[#C9CED6] text-base leading-relaxed whitespace-pre-line">
              {listing.description}
            </p>
          </div>

          {/* Location & Map */}
          <div className="py-8">
            <h4 className="text-xl font-bold text-slate-900 dark:text-[#F5F7FA] mb-4">Where you will be</h4>
            <Map
              coordinates={listing.coordinates}
              locationName={listing.location}
              country={listing.country}
            />
          </div>
        </div>

        {/* Right Column: Sticky Booking Card */}
        <div>
          <div className="sticky top-24 bg-white dark:bg-[#151922] rounded-3xl p-7 border border-slate-200 dark:border-[#2A303B] shadow-xl dark:shadow-black/50">
            <div className="flex justify-between items-baseline mb-6">
              <div className="text-2xl font-black text-slate-900 dark:text-[#F5F7FA]">
                &#8377;{Number(listing.price || 0).toLocaleString("en-IN")}{" "}
                <span className="text-sm font-normal text-slate-500 dark:text-[#8F97A4]">
                  / {listing.serviceType === "Experiences" ? "person" : listing.serviceType === "Services" ? (listing.category?.toLowerCase() === "chef" ? "person" : "service") : "night"}
                </span>
              </div>
              <div className="flex items-center gap-1 text-sm font-bold text-slate-900 dark:text-[#D5DAE1]">
                <Star size={16} className="fill-amber-400 text-amber-400" />
                <span>
                  {reviews.length > 0
                    ? (reviews.reduce((a, b) => a + Number(b.rating), 0) / reviews.length).toFixed(1)
                    : "New"}
                </span>
                <span className="text-xs text-slate-400 dark:text-[#7F8794] font-normal">
                  ({reviews.length} {reviews.length === 1 ? "review" : "reviews"})
                </span>
              </div>
            </div>

            <div className="border border-slate-200 dark:border-[#2B323D] rounded-2xl p-4 mb-5 bg-slate-50 dark:bg-[#181D26]">
              <div className="flex items-center gap-2 mb-1.5">
                <Calendar size={18} className="text-[#E84F3A]" />
                <span className="font-bold text-xs text-slate-800 dark:text-[#F5F7FA] uppercase tracking-wider">
                  Instant Confirmation
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-[#8F97A4]">
                Free cancellation up to 48 hours before check-in date.
              </p>
            </div>

            <button
              className="w-full py-3.5 bg-[#E84F3A] hover:bg-[#D33E2B] text-white font-bold text-base rounded-full shadow-lg shadow-[#E84F3A]/25 hover:shadow-[#E84F3A]/35 transition-all cursor-pointer flex items-center justify-center gap-2"
              onClick={handleReserveClick}
              id="reserve-action-btn"
            >
              {!user && <Lock size={16} className="text-white/80" />}
              <span>Reserve {listing.serviceType === "Experiences" ? "Experience" : listing.serviceType === "Services" ? "Service" : "Stay"}</span>
            </button>
            <p className="text-center text-xs text-slate-400 dark:text-[#7F8794] mt-3">
              {!user ? (
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  Log in required to reserve
                </span>
              ) : (
                "You won't be charged yet"
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="mt-14 pt-10 border-t-2 border-slate-200 dark:border-[#252B35]">
        <div className="flex items-center gap-2.5 mb-7">
          <MessageSquare size={24} className="text-[#E84F3A]" />
          <h3 className="text-2xl font-bold text-slate-900 dark:text-[#F5F7FA]">
            Guest Reviews ({reviews.length})
          </h3>
        </div>

        {/* Add Review Form */}
        <div className="bg-white dark:bg-[#151922] rounded-2xl p-6 sm:p-8 border border-slate-200 dark:border-[#2A303B] shadow-xs max-w-2xl mb-10">
          <h4 className="text-lg font-bold text-slate-800 dark:text-[#F5F7FA] mb-4">Leave a Review</h4>
          {user ? (
            <form onSubmit={handleReviewSubmit}>
              {errorMsg && (
                <div className="p-3 bg-red-50 dark:bg-rose-950/40 text-red-700 dark:text-rose-300 text-xs rounded-lg mb-3 border border-red-200 dark:border-rose-900/50">
                  {errorMsg}
                </div>
              )}
              <div className="mb-4">
                <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
                  Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      className="p-1 cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        size={26}
                        className={
                          star <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "fill-none text-slate-300 dark:text-slate-600"
                        }
                      />
                    </button>
                  ))}
                  <span className="ml-2 font-bold text-sm text-slate-600 dark:text-[#A9B0BC]">
                    {rating} out of 5
                  </span>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
                  Your Experience
                </label>
                <textarea
                  className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-slate-50 dark:bg-[#181D26] focus:bg-white dark:focus:bg-[#181D26] focus:border-[#E84F3A] dark:focus:border-[#E84F3A] focus:ring-3 focus:ring-[#E84F3A]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA] placeholder-slate-400 dark:placeholder-[#7F8794] transition-all"
                  rows={4}
                  placeholder="Share details about your stay, cleanliness, location, host hospitality..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full font-bold text-sm bg-slate-900 dark:bg-[#F5F7FA] hover:bg-slate-800 dark:hover:bg-white text-white dark:text-[#0F1115] transition-all cursor-pointer"
                disabled={submittingReview}
              >
                <Send size={15} />
                <span>{submittingReview ? "Submitting..." : "Submit Review"}</span>
              </button>
            </form>
          ) : (
            <div className="text-slate-500 dark:text-[#8F97A4] text-sm">
              Please{" "}
              <Link href={`/login?redirect=${encodeURIComponent(`/listings/${id}`)}`} className="text-[#E84F3A] font-bold hover:underline">
                Log In
              </Link>{" "}
              to share your review.
            </div>
          )}
        </div>

        {/* Reviews List */}
        {reviews.length === 0 ? (
          <p className="text-slate-400 dark:text-[#7F8794] text-sm italic">No reviews yet. Be the first to review this stay!</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {reviews.map((rev) => {
              const canDelete = user && (user.uid === rev.authorId || isOwner);

              return (
                <div
                  key={rev.id}
                  className="bg-white dark:bg-[#151922] rounded-2xl p-5 border border-slate-200/80 dark:border-[#2A303B] shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#202631] flex items-center justify-center font-bold text-sm text-slate-700 dark:text-[#F5F7FA]">
                          {rev.authorName ? rev.authorName[0].toUpperCase() : "U"}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-slate-800 dark:text-[#F5F7FA]">
                            {rev.authorName || "Anonymous Traveler"}
                          </p>
                          <p className="text-[11px] text-slate-400 dark:text-[#7F8794]">
                            {rev.createdAt || "Recent"}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            size={14}
                            className={
                              i < Number(rev.rating)
                                ? "fill-amber-400 text-amber-400"
                                : "fill-none text-slate-200 dark:text-slate-700"
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-slate-600 dark:text-[#A9B0BC] text-sm leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>

                  {canDelete && (
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#252B35] flex justify-end">
                      <button
                        onClick={() => handleDeleteReview(rev.id)}
                        className="inline-flex items-center gap-1 text-xs text-rose-500 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 font-semibold cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modern Airbnb Booking Modal & Drawer */}
      {listing && (
        <BookingModal
          isOpen={bookingModalOpen}
          onClose={() => setBookingModalOpen(false)}
          listing={listing}
        />
      )}
    </div>
  );
}

export default function ListingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 py-16 animate-pulse">
          <div className="h-6 w-32 bg-slate-200 dark:bg-[#1C222C] rounded-md mb-6" />
          <div className="h-10 w-80 bg-slate-200 dark:bg-[#1C222C] rounded-md mb-4" />
          <div className="w-full aspect-16/9 rounded-3xl bg-slate-200 dark:bg-[#1C222C]" />
        </div>
      }
    >
      <ListingDetailContent />
    </Suspense>
  );
}
