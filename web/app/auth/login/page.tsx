'use client'

import { useState, useEffect, useContext } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import {
  captureReferralCode,
  getPendingReferralCode,
  clearPendingReferralCode,
} from "@/lib/referrals";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faGoogle } from "@fortawesome/free-brands-svg-icons"
import { apiRequest, setAccessToken } from '@/utils/api'
import { UserContext } from '@/components/UserContext'
import AuthLoading from '@/components/AuthLoading'
import LoadingScreen from '@/components/LoadingScreen'
import { saveAccount, getAccounts, setActiveAccount } from '@/utils/accounts'
import { handleOnboardingRedirect } from '@/utils/handleOnboardingRedirect';
import { useSearchParams } from "next/navigation"
import { storeRefreshToken, getRefreshToken } from "@/lib/keyStore"
import { FaGooglePlay } from "react-icons/fa";
import { saveCachedUser } from "@/lib/userCache"
import { useNavigation } from "@/utils/useNavigation";
import { updateSocketAccessToken } from "@/lib/globalSocket/updateSocketAccessToken";

declare global {
  interface Window {
    google: any;
  }
}

export default function LoginPage() {

  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email");
  const [email, setEmail] = useState(initialEmail || '');
  const { push, replace } = useNavigation();
  
  const rawNext = searchParams.get("next");
  
  const nextDestination =
    rawNext &&
    rawNext.startsWith("/") &&
    !rawNext.startsWith("//") &&
    !rawNext.includes("\\") &&
    !/[\u0000-\u001F]/.test(rawNext)
      ? rawNext
      : "";

  const { user, setUser, authReady, setAuthFailed } = useContext(UserContext)!

  const isVerified = user?.is_verified
  const isGoogleLogin = user?.auth_provider === 'google'

  const [password,setPassword] = useState('')
  const [showPassword,setShowPassword] = useState(false)
  const [remember,setRemember] = useState(false)
  const [loading,setLoading] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [error,setError] = useState('')
  const [message,setMessage] = useState('')
  const [showResend,setShowResend] = useState(false)
  
  useEffect(() => {
    captureReferralCode();
  }, []);
  
  const initGoogle = () => {
    if (!window.google?.accounts?.id) return;
  
    window.google.accounts.id.initialize({
      client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
      callback: handleGoogleResponse,
    });
  
    const div = document.getElementById("googleSignInDiv");
  
    if (!div) return;
  
    // Clear any previous button
    div.innerHTML = "";
  
    // Render button
    window.google.accounts.id.renderButton(div, {
      theme: "outline",
      size: "large",
    });
  
    // Auto prompt for previously selected Google account
    const selectedEmail = localStorage.getItem("active_account");
    const account = getAccounts().find(
      acc => acc.email === selectedEmail
    );
  
    if (account?.type === "google") {
      window.google.accounts.id.prompt();
    } else if (account?.type === "password") {
      setEmail(account.email);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
  
    if (window.google?.accounts?.id) {
      initGoogle();
    } else {
      let script = document.getElementById(
        "google-client-script"
      ) as HTMLScriptElement | null;
  
      if (!script) {
        script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.id = "google-client-script";
        script.onload = initGoogle;
        document.body.appendChild(script);
      } else {
        script.onload = initGoogle;
      }
    }
  
    return () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.cancel();
      }
    };
  }, []);
  
  useEffect(() => {
    window.onerror = (msg, src, line, col, err) => {
      console.log("ERROR", msg, err);
    };
  
    window.onunhandledrejection = (e) => {
      console.log("PROMISE", e.reason);
    };
  }, []);

  const handleGoogleResponse = async (googleRes: any) => {
    setAuthLoading(true)
    try {
      const pendingCode = getPendingReferralCode();

      const res = await apiRequest("api/users/google-login/", {
        method: "POST",
        data: {
          token: googleRes.credential,
          ...(pendingCode
            ? { referral_code: pendingCode }
            : {}),
        },
      });

      const { access, refresh, user } = res;
  
      if (pendingCode) {
        clearPendingReferralCode();
      }

      await storeRefreshToken(user.email, refresh);
      setAccessToken(access);
      updateSocketAccessToken(
        access
      );

      saveAccount(user, "google");
      setActiveAccount(user.email);

      const profile = await apiRequest("api/users/me/", {
        method: 'GET',
      });
      setUser(profile);
      console.log("After login setUser", profile);
      setAuthFailed(false);
      await saveCachedUser(profile);

      if (remember) saveAccount(profile, "google");

      // Also set selected account
      setActiveAccount(profile.email)
      saveAccount(profile, profile.auth_provider === "google" ? "google" : "password");
      try {
          if (nextDestination) {
            push(nextDestination);
          } else {
            await handleOnboardingRedirect(push);
          }
      } catch (e) {
          console.error(e);
      }

    } catch (err: any) {
      console.error(err);
      alert("Google login failed");
    } finally {
      setAuthLoading(false)
    }
  };

  // Handle email/password login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setError('')
    setAuthLoading(true)
    try {
      const res = await apiRequest('api/users/login/', {
        method: 'POST',
        data: { email, password },
      })
      const { access, refresh, user } = res;

      await storeRefreshToken(user.email, refresh);
      setAccessToken(access);
      updateSocketAccessToken(
        access
      );

      saveAccount(user, "password");
      setActiveAccount(user.email);

      // Fetch user profile
      const profile = await apiRequest('api/users/me/', {
        method: 'GET',
      })
      setUser(profile)
      console.log("After login setUser", profile);
      setAuthFailed(false);
      await saveCachedUser(profile);

      if (remember) saveAccount(profile, "password")
      setActiveAccount(profile.email)
      saveAccount(profile, profile.auth_provider === "google" ? "google" : "password");

      // Redirect based on profile completeness
      try {
          if (nextDestination) {
            push(nextDestination);
          } else {
            await handleOnboardingRedirect(push);
          }
      } catch (e) {
          console.error(e);
      }
    } catch (err:any) {

      const detail =
          err?.detail ||
          err?.message ||
          "Login failed"
  
      if (detail.includes("Email not verified")) {
  
          push(
              `/auth/verify-email?email=${encodeURIComponent(email)}`
          )
  
          return
      }
  
      if (detail.includes("credentials")) {
          setError("Wrong email or password.")
      } else {
          setError(detail)
      }
    } finally {
      setLoading(false)
      setAuthLoading(false)
    }
  };

  return (
    <>
    <AuthLoading
        show={authLoading}
        text="Signing you into Tribe..."
    />
    <div className="flex justify-center items-center rounded-2xl text-gray-700 dark:text-gray-200 dark:bg-gray-200 bg-gray-50 dark:bg-gray-900">
      <form onSubmit={handleLogin} className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-lg w-96 space-y-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Login to Tribe</h1>

        {error && <div className="bg-red-100 text-red-600 px-3 py-2 rounded">{error}</div>}

        <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email"
          required className="w-full p-2 rounded border bg-gray-100 dark:bg-gray-800"/>

        <div className="relative">
          <input type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password"
            required className="w-full p-2 rounded border bg-gray-100 dark:bg-gray-800"/>
          <button type="button" onClick={()=>setShowPassword(!showPassword)} className="absolute right-2 top-2">
            {showPassword?<EyeOff size={18}/>:<Eye size={18}/>}
          </button>
        </div>

        <div className="flex justify-between text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={remember} onChange={()=>setRemember(!remember)}/> Remember me
          </label>
          <a href="/auth/forgot-password" className="text-indigo-600">Forgot password?</a>
        </div>

        <button
          disabled={loading}
          className={`w-full py-2 rounded text-white
          ${loading ? "bg-gray-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"}
        `}
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <div className="flex-1 h-px bg-gray-300"/> OR <div className="flex-1 h-px bg-gray-300"/>
        </div>

        <div id="googleSignInDiv"></div>

        {/* Google Play Store */}{/*
        <a
          href="#"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-3 w-full py-3 px-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-900 hover:bg-gray-800 text-white transition"
        >
          <FaGooglePlay size={24} />
        
          <div className="text-left">
            <p className="text-[10px] text-gray-300">
              GET IT ON
            </p>
            <p className="text-base font-semibold leading-tight">
              Google Play
            </p>
          </div>
        </a>*/}
        
        <p className="text-sm text-gray-500 text-center">
          Don’t have an account?{" "}
          <a 
            href={
              nextDestination
                ? `/auth/register?next=${encodeURIComponent(nextDestination)}`
                : "/auth/register"
            } className="text-indigo-600 ml-1">
            Register
          </a>
        </p>

      </form>
    </div>
    </>
  )
}