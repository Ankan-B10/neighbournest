"use client";

import { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getListingById, updateListing, uploadListingImage } from "@/lib/listingsService";
import { Edit, Upload, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function EditListingPage() {
  const params = useParams();
  const router = useRouter();
  const { user, loading } = useAuth();
  const id = params?.id as string;

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    location: "",
    country: "",
    category: "Beach",
  });

  const [currentImageUrl, setCurrentImageUrl] = useState<string>("");
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [fetching, setFetching] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    if (!loading && !user) {
      router.push(`/login?redirect=${encodeURIComponent(`/listings/${id}/edit`)}`);
      return;
    }

    async function loadData() {
      if (!id) return;
      try {
        const item = await getListingById(id);
        if (!item) {
          router.push("/listings");
          return;
        }
        setFormData({
          title: item.title || "",
          description: item.description || "",
          price: String(item.price || ""),
          location: item.location || "",
          country: item.country || "",
          category: item.category || "Beach",
        });
        setCurrentImageUrl(item.imageUrl || "");
      } catch (err) {
        console.error("Error fetching stay:", err);
      } finally {
        setFetching(false);
      }
    }
    loadData();
  }, [id, router]);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");

    try {
      let finalImageUrl = currentImageUrl;
      if (newImageFile) {
        const uploaded = await uploadListingImage(newImageFile);
        if (uploaded) finalImageUrl = uploaded;
      }

      await updateListing(id, {
        ...formData,
        price: Number(formData.price),
        imageUrl: finalImageUrl
      });

      router.push(`/listings/${id}`);
    } catch (err: any) {
      setErrorMsg("Failed to update listing: " + err.message);
      setSubmitting(false);
    }
  };

  if (loading || fetching) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-500">
        Loading stay details...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
      <div className="my-5">
        <Link
          href={`/listings/${id}`}
          className="inline-flex items-center gap-1.5 text-slate-500 dark:text-[#8F97A4] hover:text-slate-800 dark:hover:text-[#F5F7FA] text-sm font-semibold transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Back to Stay</span>
        </Link>
      </div>

      <div className="bg-white dark:bg-[#151922] rounded-3xl p-6 sm:p-10 max-w-2xl mx-auto border border-slate-200 dark:border-[#2A303B] shadow-xl">
        <div className="flex items-center gap-2.5 mb-6">
          <Edit size={26} className="text-[#ff385c]" />
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-[#F5F7FA]">Edit Stay Details</h2>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs rounded-xl mb-5">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
              Stay Title
            </label>
            <input
              type="text"
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-slate-50 dark:bg-[#181D26] focus:bg-white dark:focus:bg-[#181D26] focus:border-[#ff385c] focus:ring-3 focus:ring-[#ff385c]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA] transition-all"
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
              value={formData.country}
              onChange={(e) => setFormData({ ...formData, country: e.target.value })}
              required
            />
          </div>

          {/* Current Image & Replacement */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
              Cover Image
            </label>
            <div className="mb-3">
              <img
                src={imagePreview || currentImageUrl}
                alt="Current listing"
                className="w-full h-44 rounded-xl object-cover border border-slate-200 dark:border-[#2A303B] shadow-xs"
              />
            </div>
            <div className="border-2 border-dashed border-slate-200 dark:border-[#2A303B] hover:border-slate-300 dark:hover:border-[#38414D] rounded-2xl p-4 text-center bg-slate-50 dark:bg-[#181D26] relative cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <span className="text-xs text-slate-500 dark:text-[#8F97A4] font-semibold flex items-center justify-center gap-1.5">
                <Upload size={15} /> Click to replace cover image
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 rounded-full font-bold text-base bg-[#E84F3A] hover:bg-[#D33E2B] text-white shadow-lg shadow-[#E84F3A]/25 transition-all cursor-pointer"
            disabled={submitting}
          >
            {submitting ? "Saving Changes..." : "Save Changes"}
          </button>
        </form>
      </div>
    </div>
  );
}
