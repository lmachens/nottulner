import { Resend } from 'resend'

let resend: Resend | null = null

export function getResend() {
  if (!resend) {
    const key = process.env.RESEND_API_KEY
    if (!key) throw new Error('RESEND_API_KEY nicht konfiguriert')
    resend = new Resend(key)
  }
  return resend
}

export const FROM_EMAIL = 'nottuln.news <newsletter@nottuln.news>'
