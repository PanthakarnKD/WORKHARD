import { z } from 'zod'

const SAFE_PATH_ID = /^[A-Za-z0-9_-]{1,128}$/

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024

const BLOCKED_ATTACHMENT_TYPES = new Set([
  'text/html',
  'application/xhtml+xml',
  'image/svg+xml',
  'text/javascript',
  'application/javascript',
  'application/x-msdownload',
  'application/x-sh',
  'application/x-bat',
  'application/x-csh',
  'application/x-php',
])

const BLOCKED_ATTACHMENT_EXT =
  /\.(html?|xhtml|svg|m?js|cjs|exe|bat|cmd|ps1|sh|vbs|msi|dll|php|jsp)$/i

export function isSafeHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

export const httpsUrlSchema = z
  .string()
  .url()
  .refine(isSafeHttpsUrl, 'Only https:// URLs are allowed')

export function assertSafeId(value: string) {
  if (!SAFE_PATH_ID.test(value)) {
    throw new Error('INVALID_ID')
  }
  return value
}

export function isValidProfileImage(file: File) {
  return (
    ALLOWED_IMAGE_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_TYPES)[number],
    ) &&
    file.size > 0 &&
    file.size <= MAX_IMAGE_BYTES
  )
}

export function isValidAttachment(file: File) {
  return (
    file.size > 0 &&
    file.size <= MAX_ATTACHMENT_BYTES &&
    !BLOCKED_ATTACHMENT_TYPES.has(file.type.toLowerCase()) &&
    !BLOCKED_ATTACHMENT_EXT.test(file.name)
  )
}
