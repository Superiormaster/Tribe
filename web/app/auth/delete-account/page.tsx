'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import AppLink from "@/components/AppLink";
import {
  ShieldAlert,
  Loader2,
  CheckCircle2,
  AlertCircle,
  UserX,
} from 'lucide-react'
import { apiRequest } from '@/utils/api'

export default function DeleteAccountPage() {
  const searchParams = useSearchParams()

  const uid = searchParams.get('uid')
  const token = searchParams.get('token')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(false)

  const confirmDeletion = async () => {
    if (!uid || !token) {
      setError(
        'This deletion link is invalid or incomplete.'
      )
      return
    }

    setLoading(true)
    setError('')

    try {
      await apiRequest(
        'api/users/confirm-account-deletion/',
        {
          method: 'POST',
          data: {
            uid,
            token,
          },
        }
      )

      setConfirmed(true)

      window.location.replace('/account-deleted')

    } catch (err: any) {
      setError(
        err?.message ||
        'We could not verify your deletion request. The link may have expired.'
      )
    } finally {
      setLoading(false)
    }
  }

  if (!uid || !token) {
    return (
      <main className="min-h-screen flex items-center justify-center px-5 bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">

        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-800 shadow-xl p-8 text-center">

          <AlertCircle
            size={55}
            className="mx-auto text-red-500 mb-5"
          />

          <h1 className="text-2xl font-bold">
            Invalid Deletion Link
          </h1>

          <p className="mt-4 text-gray-500 dark:text-gray-400">
            This account deletion link is invalid or incomplete.
          </p>

          <AppLink
            href="/"
            className="inline-block mt-7 rounded-xl bg-indigo-600 px-6 py-3 text-white font-semibold"
          >
            Return to Tribe
          </AppLink>

        </div>

      </main>
    )
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12 bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-white">

      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-800 shadow-xl p-8 text-center">

        <div className="flex justify-center mb-6">

          <div className="h-16 w-16 rounded-2xl bg-red-100 dark:bg-red-500/10 flex items-center justify-center">

            <UserX
              size={32}
              className="text-red-600 dark:text-red-400"
            />

          </div>

        </div>

        <h1 className="text-2xl font-bold">
          Delete Your Tribe Account
        </h1>

        <p className="mt-4 leading-7 text-gray-500 dark:text-gray-400">
          You are about to permanently delete your Tribe account.
          Your personal profile information will be removed or
          anonymised according to our data-retention policy.
        </p>

        <div className="mt-7 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 p-5 text-left">

          <div className="flex gap-3">

            <ShieldAlert
              size={23}
              className="text-red-600 dark:text-red-400 shrink-0"
            />

            <div>

              <h2 className="font-bold text-red-700 dark:text-red-400">
                Before you continue
              </h2>

              <p className="mt-2 text-sm leading-6 text-red-700 dark:text-red-300">
                This action cannot be easily reversed.
                Certain financial, security, and legally required
                records may be retained.
              </p>

            </div>

          </div>

        </div>

        {error && (
          <div className="mt-6 rounded-xl bg-red-100 dark:bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-400">
            {error}
          </div>
        )}

        <button
          onClick={confirmDeletion}
          disabled={loading || confirmed}
          className="mt-8 w-full rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold py-4 flex items-center justify-center gap-2 disabled:opacity-50"
        >

          {loading ? (
            <>
              <Loader2 size={20} className="animate-spin" />
              Processing...
            </>
          ) : (
            'Confirm Account Deletion'
          )}

        </button>

        <AppLink
          href="/"
          className="block mt-5 text-sm text-gray-500 dark:text-gray-400 hover:text-indigo-500"
        >
          Cancel and return to Tribe
        </AppLink>

      </div>

    </main>
  )
}