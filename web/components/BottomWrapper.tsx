'use client'

import { usePathname } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import { useEffect, useState } from 'react'

export default function BottomNavWrapper() {
  const pathname = usePathname()
  
  const [mediaViewerOpen, setMediaViewerOpen] = useState(false)
  const [campaignAdCommentsOpen, setCampaignAdCommentsOpen] = useState(false)
  
  useEffect(() => {
    const mediaHandler = (e: Event) => {
    const event = e as CustomEvent<{ open: boolean }>
    setMediaViewerOpen(Boolean(event.detail?.open))
    }
    
    const commentsHandler = (e: Event) => {
      const event = e as CustomEvent<{ open: boolean }>
      setCampaignAdCommentsOpen(Boolean(event.detail?.open))
    }
    
    window.addEventListener('media-viewer-change', mediaHandler)
    window.addEventListener(
      'campaign-ad-comments-change',
      commentsHandler
    )
    
    return () => {
      window.removeEventListener('media-viewer-change', mediaHandler)
      window.removeEventListener(
        'campaign-ad-comments-change',
        commentsHandler
      )
    }
  
  }, [])
  
  const hideBottomNav =
    /^\/main\/home\/\d+/.test(pathname) ||
    /^\/main\/reposts\/\d+/.test(pathname) ||
    /^\/main\/share\/\d+/.test(pathname) ||
    /^\/main\/messages\/chat\/\d+/.test(pathname) ||
    /^\/main\/reels\/\d+/.test(pathname) ||
    /^\/main\/reels/.test(pathname) ||
    /^\/main\/monetization/.test(pathname) ||
    /^\/main\/dashboard/.test(pathname) ||
    /^\/main\/coins/.test(pathname) ||
    /^\/main\/referrals/.test(pathname) ||
    /^\/main\/community\/\d+\/chat/.test(pathname) ||
    /^\/main\/community\/\d+\/info/.test(pathname) ||
    mediaViewerOpen ||
    campaignAdCommentsOpen;
  
  if (hideBottomNav) return null
  
  return <BottomNav />
}