'use client'

import AppLink from "@/components/AppLink";
import {
  CheckCircle2,
  Heart,
  Home,
  ShieldCheck,
} from 'lucide-react'

export default function AccountDeletedPage() {

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12 bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">

      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-gray-800 shadow-xl p-8 sm:p-10 text-center">

        {/* SUCCESS ICON */}

        <div className="flex justify-center mb-7">

          <div className="h-24 w-24 rounded-full bg-green-100 dark:bg-green-500/10 flex items-center justify-center">

            <CheckCircle2
              size={55}
              className="text-green-600 dark:text-green-400"
            />

          </div>

        </div>

        {/* HEADING */}

        <p className="text-sm font-bold uppercase tracking-[0.2em] text-green-600 dark:text-green-400">
          Request Completed
        </p>

        <h1 className="mt-4 text-3xl sm:text-4xl font-black">
          Account Deleted Successfully
        </h1>

        <p className="mt-5 leading-8 text-gray-500 dark:text-gray-400">
          Your Tribe account deletion has been completed.
          Your personal profile information has been removed
          or anonymised in accordance with our deletion policy.
        </p>

        {/* INFORMATION */}

        <div className="mt-8 rounded-2xl bg-gray-50 dark:bg-gray-700/40 p-5 text-left">

          <div className="flex items-start gap-3">

            <ShieldCheck
              size={23}
              className="text-indigo-600 dark:text-indigo-400 shrink-0"
            />

            <div>

              <h2 className="font-bold">
                Your information
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                Certain financial, security, and legally required
                records may be retained where necessary.
              </p>

            </div>

          </div>

        </div>

        {/* BUTTON */}

        <AppLink
          href="/"
          className="mt-9 w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 flex items-center justify-center gap-2 transition"
        >

          <Home size={20} />

          Return to Tribe

        </AppLink>

        {/* FOOTER */}

        <div className="mt-8 border-t border-gray-200 dark:border-gray-700 pt-6">

          <p className="flex items-center justify-center gap-2 text-sm text-gray-400">

            Made with

            <Heart
              size={15}
              className="text-red-500 fill-red-500"
            />

            by Tribe

          </p>

        </div>

      </div>

    </main>
  )
}