export interface GoogleProfile {
  sub: string
  email: string
  name: string
  picture?: string
}

interface TokenResponse {
  access_token?: string
  error?: string
  error_description?: string
}

interface TokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void
}

interface GoogleOAuth2 {
  initTokenClient: (config: {
    client_id: string
    scope: string
    callback: (response: TokenResponse) => void
    error_callback?: (err: { type: string; message?: string }) => void
  }) => TokenClient
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleOAuth2
      }
    }
  }
}

export const GOOGLE_CLIENT_ID = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '').trim()

export const hasGoogleClientId = Boolean(
  GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_ID.includes('your-google-client-id'),
)

let scriptPromise: Promise<void> | null = null

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-google-gsi="true"]')
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.dataset.googleGsi = 'true'
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('Could not load Google Sign-In. Check your internet connection or ad blocker.'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

/**
 * Opens Google's real OAuth 2.0 account-chooser popup and resolves with the verified Google profile.
 */
export async function signInWithGooglePopup(): Promise<GoogleProfile> {
  if (!hasGoogleClientId) {
    throw new Error('Google Sign-In is not configured yet.')
  }
  await loadGoogleScript()
  const oauth2 = window.google?.accounts?.oauth2
  if (!oauth2) {
    throw new Error('Google OAuth client failed to initialize.')
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: 'openid email profile',
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error_description || resp.error || 'Google sign-in was cancelled.'))
          return
        }
        resolve(resp.access_token)
      },
      error_callback: (err) => {
        if (err.type === 'popup_closed') {
          reject(new Error('Google sign-in popup was closed.'))
        } else if (err.type === 'popup_failed_to_open') {
          reject(new Error('Popup was blocked by the browser. Please allow popups for this site.'))
        } else {
          reject(new Error(err.message || 'Google sign-in failed.'))
        }
      },
    })
    client.requestAccessToken({ prompt: 'select_account' })
  })

  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    throw new Error('Could not fetch your Google account details.')
  }
  const profile = (await res.json()) as Partial<GoogleProfile>
  if (!profile.email) {
    throw new Error('Google account did not return an email address.')
  }
  return {
    sub: profile.sub ?? profile.email,
    email: profile.email.toLowerCase(),
    name: profile.name || profile.email.split('@')[0],
    picture: profile.picture,
  }
}
