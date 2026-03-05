import { getCookie, setCookie, deleteCookie } from '@tanstack/react-start/server'
import { createServerFn } from '@tanstack/react-start'

const SESSION_COOKIE = 'nottulner_session'
const SESSION_SECRET = 'nottulner_admin_token_2026'

export const loginFn = createServerFn({ method: 'POST' }).handler(
  async ({ data: password }: { data: string }) => {
    const adminPassword = process.env.ADMIN_PASSWORD
    if (!adminPassword) throw new Error('ADMIN_PASSWORD nicht konfiguriert')
    if (password !== adminPassword) throw new Error('Falsches Passwort')
    setCookie(SESSION_COOKIE, SESSION_SECRET, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 Tage
    })
    return { ok: true }
  },
)

export const logoutFn = createServerFn({ method: 'POST' }).handler(async () => {
  deleteCookie(SESSION_COOKIE)
  return { ok: true }
})

export const checkAuthFn = createServerFn({ method: 'GET' }).handler(async () => {
  const session = getCookie(SESSION_COOKIE)
  if (session !== SESSION_SECRET) {
    throw new Error('Nicht eingeloggt')
  }
  return { authenticated: true }
})
