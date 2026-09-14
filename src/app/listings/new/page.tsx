"use client";

import { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { createListing, uploadListingImage, getCoordinatesForCity } from "@/lib/listingsService";
import { PlusCircle, Upload, ArrowLeft, Link as LinkIcon, Sparkles } from "lucide-react";
import Link from "next/link";

export default function NewListingPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    location: "",
    country: "India",
    category: "Beach",
  });

  const [imageMode, setImageMode] = useState<"file" | "url">("url");
  const [imageUrlInput, setImageUrlInput] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [hostNameInput, setHostNameInput] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login?redirect=/listings/new");
    }
  }, [user, loading, router]);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login?redirect=/listings/new");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      let finalImageUrl = "";
      if (imageMode === "file" && imageFile) {
        const uploaded = await uploadListingImage(imageFile);
        if (uploaded) finalImageUrl = uploaded;
      } else if (imageMode === "url" && imageUrlInput.trim() !== "") {
        finalImageUrl = imageUrlInput.trim();
      }

      if (!finalImageUrl) {
        finalImageUrl = "https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80";
      }

      const activeUser = user;

      const coordinates = getCoordinatesForCity(formData.location);

      const listingPayload = {
        ...formData,
        price: Number(formData.price),
        imageUrl: finalImageUrl,
        coordinates: coordinates
      };

      const created = await createListing(listingPayload, activeUser);
      router.push(`/listings/${created.id}`);
    } catch (err: any) {
      setErrorMsg("Failed to create listing: " + err.message);
      setSubmitting(false);
    }
  };

  const handleCancel = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      const returnUrl = typeof window !== "undefined" ? sessionStorage.getItem("neighbournest_return_url") : null;
      router.push(returnUrl || "/listings");
    }
  };

  if (loading || !user) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-10 h-10 border-3 border-[#E84F3A] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-600 dark:text-[#A9B0BC] text-sm font-semibold">
          Checking host authorization...
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 pb-20">
      <div className="my-5">
        <Link
          href="/listings"
          onClick={handleCancel}
          className="inline-flex items-center gap-1.5 text-slate-500 dark:text-[#8F97A4] hover:text-slate-800 dark:hover:text-[#F5F7FA] text-sm font-semibold transition-colors group cursor-pointer"
        >
          <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1 duration-200" />
          <span>Cancel & Back</span>
        </Link>
      </div>

      <div className="bg-white dark:bg-[#151922] rounded-3xl p-6 sm:p-10 max-w-2xl mx-auto border border-slate-200 dark:border-[#2A303B] shadow-xl">
        <div className="flex items-center gap-2.5 mb-6">
          <PlusCircle size={28} className="text-[#ff385c]" />
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-[#F5F7FA]">Host a New Stay</h2>
            <p className="text-xs text-slate-500 dark:text-[#8F97A4] mt-0.5">Add a new hotel, villa, cottage, or homestay to NeighbourNest</p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs rounded-xl mb-5">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Host Name if not logged in */}
          {!user && (
            <div className="bg-slate-50 dark:bg-[#181D26] p-4 rounded-2xl border border-slate-200 dark:border-[#2B323D] mb-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-1.5">
                Your Host Name
              </label>
              <input
                type="text"
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-white dark:bg-[#151922] focus:border-[#ff385c] focus:ring-2 focus:ring-[#ff385c]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA]"
                placeholder="e.g. Ankan Bera or Royal Stays"
                value={hostNameInput}
                onChange={(e) => setHostNameInput(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
              Stay / Place Title
            </label>
            <input
              type="text"
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-slate-50 dark:bg-[#181D26] focus:bg-white dark:focus:bg-[#181D26] focus:border-[#ff385c] focus:ring-3 focus:ring-[#ff385c]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA] transition-all"
              placeholder="e.g. Royal Riverside Haveli & Suite"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
              Category
            </label>
            <select
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-slate-50 dark:bg-[#181D26] focus:bg-white dark:focus:bg-[#181D26] focus:border-[#ff385c] focus:ring-3 focus:ring-[#ff385c]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA] transition-all cursor-pointer [&>option]:bg-white [&>option]:dark:bg-[#181D26] [&>option]:text-slate-800 [&>option]:dark:text-[#F5F7FA]"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              <option value="Beach">Beach</option>
              <option value="Mountain">Mountain</option>
              <option value="City">City</option>
              <option value="Heritage">Heritage</option>
              <option value="Waterfront">Waterfront</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
              Description
            </label>
            <textarea
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-slate-50 dark:bg-[#181D26] focus:bg-white dark:focus:bg-[#181D26] focus:border-[#ff385c] focus:ring-3 focus:ring-[#ff385c]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA] transition-all"
              rows={4}
              placeholder="Describe the rooms, views, amenities, distance from attractions..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
                Price per Night (&#8377; INR)
              </label>
              <input
                type="number"
                className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-slate-50 dark:bg-[#181D26] focus:bg-white dark:focus:bg-[#181D26] focus:border-[#ff385c] focus:ring-3 focus:ring-[#ff385c]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA] transition-all"
                placeholder="3500"
                min="100"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
                City / Location
              </label>
              <input
                type="text"
                className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-slate-50 dark:bg-[#181D26] focus:bg-white dark:focus:bg-[#181D26] focus:border-[#ff385c] focus:ring-3 focus:ring-[#ff385c]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA] transition-all"
                placeholder="e.g. Kolkata, Goa, Srinagar, Manali"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
              Country
            </label>
            <input
              type="text"
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-slate-50 dark:bg-[#181D26] focus:bg-white dark:focus:bg-[#181D26] focus:border-[#ff385c] focus:ring-3 focus:ring-[#ff385c]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA] transition-all"
              placeholder="India"
              value={formData.country}
              onChange={(e) => setFormData({ ...formData, country: e.target.value })}
              required
            />
          </div>

          {/* Image Input Selection: URL or File Upload */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider">
                Cover Photo
              </label>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setImageMode("url")}
                  className={`px-3 py-1 rounded-full font-semibold transition-colors cursor-pointer ${
                    imageMode === "url"
                      ? "bg-slate-900 dark:bg-[#F5F7FA] text-white dark:text-[#0F1115]"
                      : "bg-slate-100 dark:bg-[#181D26] text-slate-600 dark:text-[#A9B0BC] hover:bg-slate-200 dark:hover:bg-[#202631]"
                  }`}
                >
                  Image URL
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode("file")}
                  className={`px-3 py-1 rounded-full font-semibold transition-colors cursor-pointer ${
                    imageMode === "file"
                      ? "bg-slate-900 dark:bg-[#F5F7FA] text-white dark:text-[#0F1115]"
                      : "bg-slate-100 dark:bg-[#181D26] text-slate-600 dark:text-[#A9B0BC] hover:bg-slate-200 dark:hover:bg-[#202631]"
                  }`}
                >
                  Upload File
                </button>
              </div>
            </div>

            {imageMode === "url" ? (
              <div className="space-y-3">
                <div className="flex items-center bg-slate-50 dark:bg-[#181D26] border border-slate-200 dark:border-[#2B323D] rounded-xl px-3.5 py-2.5 focus-within:border-[#ff385c] focus-within:ring-2 focus-within:ring-[#ff385c]/15">
                  <LinkIcon size={16} className="text-slate-400 dark:text-[#7F8794] mr-2 shrink-0" />
                  <input
                    type="url"
                    className="w-full bg-transparent border-none text-sm text-slate-800 dark:text-[#F5F7FA] outline-hidden placeholder-slate-400 dark:placeholder-[#7F8794]"
                    placeholder="https://images.unsplash.com/photo-..."
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400 dark:text-[#7F8794]">Quick sample photo:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setImageUrlInput(
                        "https://images.unsplash.com/photo-1582719508461-905c673771fd?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80"
                      )
                    }
                    className="text-[11px] text-[#ff385c] font-semibold hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Sparkles size={11} /> Palace Suite
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setImageUrlInput(
                        "https://images.unsplash.com/photo-1540555700478-4be289fbecef?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80"
                      )
                    }
                    className="text-[11px] text-[#ff385c] font-semibold hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Sparkles size={11} /> Mountain Lodge
                  </button>
                </div>
                {imageUrlInput && (
                  <div className="mt-2">
                    <img
                      src={imageUrlInput}
                      alt="URL Preview"
                      className="max-h-48 rounded-xl object-cover border border-slate-200 dark:border-[#2A303B] shadow-xs"
                      onError={() => setErrorMsg("Invalid image URL. Please check the link.")}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-200 dark:border-[#2A303B] hover:border-slate-300 dark:hover:border-[#38414D] rounded-2xl p-6 text-center bg-slate-50 dark:bg-[#181D26] relative cursor-pointer transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                {imagePreview ? (
                  <div className="flex flex-col items-center gap-3">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="max-h-52 rounded-xl object-cover shadow-sm"
                    />
                    <span className="text-xs font-semibold text-[#ff385c]">
                      Click or drop another file to replace
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Upload size={30} className="text-slate-400 dark:text-[#7F8794]" />
                    <span className="text-sm font-semibold text-slate-700 dark:text-[#C9CED6]">
                      Upload a high quality photo of your stay
                    </span>
                    <span className="text-xs text-slate-400 dark:text-[#7F8794]">
                      Supports JPG, PNG, WebP
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-4 rounded-full font-bold text-base bg-[#E84F3A] hover:bg-[#D33E2B] text-white shadow-lg shadow-[#E84F3A]/25 transition-all cursor-pointer"
            disabled={submitting}
          >
            {submitting ? "Publishing Stay..." : "Publish Stay Listing"}
          </button>
        </form>
      </div>
    </div>
  );
}
