import Link from "next/link";
import { ArrowLeft, Shield, User, FileText, Sparkles } from "lucide-react";

export const metadata = {
  title: "Terms and Conditions - NeighbourNest",
};

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 pb-20">
      <div className="mb-6">
        <Link
          href="/listings"
          className="inline-flex items-center gap-1.5 text-slate-500 dark:text-[#8F97A4] hover:text-slate-800 dark:hover:text-[#F5F7FA] text-sm font-semibold transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Back to Stays</span>
        </Link>
      </div>

      <div className="bg-white dark:bg-[#151922] rounded-3xl p-8 sm:p-12 border border-slate-200 dark:border-[#2A303B] shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-[#ff385c] flex items-center justify-center">
            <FileText size={24} />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-[#F5F7FA]">Terms and Conditions</h1>
        </div>

        <p className="text-slate-600 dark:text-[#A9B0BC] text-base leading-relaxed mb-8">
          Welcome to <strong>NeighbourNest</strong>. By accessing or using this website, you agree to comply with and be bound by the following terms and conditions. Please read them carefully before making reservations or listing properties.
        </p>

        <section className="mb-7">
          <h2 className="text-lg font-bold text-slate-900 dark:text-[#F5F7FA] mb-2 flex items-center gap-2">
            <Shield size={18} className="text-[#ff385c]" /> 1. Usage Terms
          </h2>
          <p className="text-slate-600 dark:text-[#A9B0BC] text-sm leading-relaxed">
            This website provides a discovery and reservation platform for vacation rentals, hotels, and unique stays. Unauthorized use of this website may give rise to a claim for damages or be a criminal offense.
          </p>
        </section>

        <section className="mb-7">
          <h2 className="text-lg font-bold text-slate-900 dark:text-[#F5F7FA] mb-2 flex items-center gap-2">
            <User size={18} className="text-[#ff385c]" /> 2. User Conduct
          </h2>
          <p className="text-slate-600 dark:text-[#A9B0BC] text-sm leading-relaxed">
            Users and hosts are expected to use the website responsibly, provide accurate listing details, and avoid any activities that could harm the platform, guests, or host properties.
          </p>
        </section>

        <section className="mb-7">
          <h2 className="text-lg font-bold text-slate-900 dark:text-[#F5F7FA] mb-2 flex items-center gap-2">
            <Shield size={18} className="text-[#ff385c]" /> 3. Privacy Policy
          </h2>
          <p className="text-slate-600 dark:text-[#A9B0BC] text-sm leading-relaxed">
            Your privacy is our priority. User authentication, profile data, and booking details are secured using industry-standard enterprise encryption and strict access controls.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-bold text-slate-900 dark:text-[#F5F7FA] mb-2 flex items-center gap-2">
            <FileText size={18} className="text-[#ff385c]" /> 4. Modifications
          </h2>
          <p className="text-slate-600 dark:text-[#A9B0BC] text-sm leading-relaxed">
            We reserve the right to update these terms at any time. Users are encouraged to check this page periodically for updates.
          </p>
        </section>

        <div className="bg-slate-50 dark:bg-[#181D26] rounded-2xl p-6 border-l-4 border-[#ff385c] border border-slate-200 dark:border-[#2A303B] border-l-[#ff385c] dark:border-l-[#ff385c]">
          <h3 className="text-base font-bold text-slate-900 dark:text-[#F5F7FA] mb-2 flex items-center gap-2">
            <Sparkles size={18} className="text-[#ff385c]" /> About NeighbourNest
          </h3>
          <p className="text-slate-600 dark:text-[#A9B0BC] text-sm leading-relaxed">
            NeighbourNest connects travelers with exceptional accommodations and hospitable hosts across popular global destinations. We are committed to authentic stays, transparent pricing, and quality service.
          </p>
        </div>
      </div>
    </div>
  );
}
