'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { errorMessage } from '@/common/lib/http-client'
import { signOut } from '../api/sign-out'
import { Button } from '@/common/components/ui/button'

export function SignOutButton() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function logout() {
    setBusy(true)
    setError('')
    try {
      await signOut()
      router.refresh()
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button type="button" variant="outline" disabled={busy} onClick={logout}>
        로그아웃
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  )
}
