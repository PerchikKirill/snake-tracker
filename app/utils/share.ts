export type ShareResult = 'shared' | 'downloaded' | 'cancelled'

/**
 * Opens the iOS share sheet with the file (Telegram, Files, AirDrop, Mail…).
 * Falls back to a regular download where file sharing is unsupported.
 */
export async function shareFile(name: string, type: string, content: string): Promise<ShareResult> {
  const file = new File([content], name, { type })
  if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled'
      // NotAllowedError etc. — fall through to download
    }
  }
  downloadFile(name, type, content)
  return 'downloaded'
}

/**
 * Opens/downloads a file directly. For .ics, iOS Safari shows its own
 * "Add to Calendar" preview (the share sheet has no Calendar target).
 */
export function downloadFile(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new File([content], name, { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function canShareFiles(): boolean {
  try {
    return typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] })
  } catch {
    return false
  }
}
