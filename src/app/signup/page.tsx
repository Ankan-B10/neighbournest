"use client";

import { useState, FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Hotel } from "lucide-react";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signup, loginWithGoogle } = useAuth();

  const redirectTarget = searchParams?.get("redirect") || "/listings";

  const [username, setUsername] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      await signup(email, password, username);
      router.push(redirectTarget);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create account.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      await loginWithGoogle();
      router.push(redirectTarget);
    } catch (err: any) {
      setErrorMsg(err.message || "Google sign in failed.");
    } finally {
      setLoading(false);
    }
  };

  const logInHref = redirectTarget && redirectTarget !== "/listings"
    ? `/login?redirect=${encodeURIComponent(redirectTarget)}`
    : "/login";

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white dark:bg-[#151922] rounded-3xl p-8 border border-slate-200 dark:border-[#2A303B] shadow-xl">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-white dark:bg-[#1B202A] shadow-sm border border-slate-100 dark:border-[#2A303B] inline-flex items-center justify-center p-2.5 mb-3">
            <img
              src="/logo-symbol.png"
              alt="NeighbourNest"
              className="w-full h-full object-contain"
            />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-[#F5F7FA]">Join NeighbourNest</h2>
          <p className="text-slate-500 dark:text-[#8F97A4] text-xs mt-1">
            Create an account to book stays, tours, and host places
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs rounded-xl mb-5">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
              Full Name / Username
            </label>
            <input
              type="text"
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-slate-50 dark:bg-[#181D26] focus:bg-white dark:focus:bg-[#181D26] focus:border-[#E84F3A] focus:ring-3 focus:ring-[#E84F3A]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA] transition-all placeholder-slate-400 dark:placeholder-[#7F8794]"
              placeholder="Ankan Bera"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
              Email Address
            </label>
            <input
              type="email"
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-slate-50 dark:bg-[#181D26] focus:bg-white dark:focus:bg-[#181D26] focus:border-[#E84F3A] focus:ring-3 focus:ring-[#E84F3A]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA] transition-all placeholder-slate-400 dark:placeholder-[#7F8794]"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-[#C9CED6] uppercase tracking-wider mb-2">
              Password
            </label>
            <input
              type="password"
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-[#2B323D] bg-slate-50 dark:bg-[#181D26] focus:bg-white dark:focus:bg-[#181D26] focus:border-[#E84F3A] focus:ring-3 focus:ring-[#E84F3A]/15 outline-hidden text-sm text-slate-800 dark:text-[#F5F7FA] transition-all placeholder-slate-400 dark:placeholder-[#7F8794]"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-full font-bold text-sm bg-[#E84F3A] hover:bg-[#D33E2B] text-white shadow-lg shadow-[#E84F3A]/25 transition-all cursor-pointer"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="flex items-center my-6">
          <div className="flex-1 h-px bg-slate-200 dark:bg-[#252B35]" />
          <span className="px-3 text-xs text-slate-400 dark:text-[#7F8794] font-semibold">OR</span>
          <div className="flex-1 h-px bg-slate-200 dark:bg-[#252B35]" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignup}
          className="w-full flex items-center justify-center gap-2.5 py-3 rounded-full font-semibold text-sm border border-slate-200 dark:border-[#2A303B] hover:bg-slate-50 dark:hover:bg-[#202631] text-slate-700 dark:text-[#C9CED6] shadow-2xs transition-all cursor-pointer"
          disabled={loading}
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          Sign up with Google
        </button>

        <p className="text-center text-xs text-slate-500 dark:text-[#8F97A4] mt-6">
          Already have an account?{" "}
          <Link href={logInHref} className="text-[#E84F3A] font-bold hover:underline">
            Log In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={
      <div className="max-w-md mx-auto px-4 py-20 text-center text-slate-500">
        Loading...
      </div>
    }>
      <SignupForm />
    </Suspense>
  );
}
