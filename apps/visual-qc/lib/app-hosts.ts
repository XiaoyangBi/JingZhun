function normalizeBaseUrl(raw?: string) {
  if (!raw) return ''
  try {
    return new URL(raw).origin
  } catch {
    return ''
  }
}

function joinAppUrl(baseUrl: string, path: string) {
  if (!baseUrl) return path
  return new URL(path, `${baseUrl}/`).toString()
}

export function getStudioBaseUrl() {
  return normalizeBaseUrl(
    process.env.NEXT_PUBLIC_STUDIO_URL || process.env.NEXT_PUBLIC_APP_URL || '',
  )
}

export function getVisualQcBaseUrl() {
  return normalizeBaseUrl(process.env.NEXT_PUBLIC_VISUAL_QC_URL || '')
}

export function getAppHostConfig() {
  const studioBaseUrl = getStudioBaseUrl()
  const visualQcBaseUrl = getVisualQcBaseUrl()

  return {
    studioBaseUrl,
    visualQcBaseUrl,
    studioHost: studioBaseUrl ? new URL(studioBaseUrl).host : '',
    visualQcHost: visualQcBaseUrl ? new URL(visualQcBaseUrl).host : '',
    splitEnabled: !!(
      studioBaseUrl &&
      visualQcBaseUrl &&
      studioBaseUrl !== visualQcBaseUrl
    ),
  }
}

export function getStudioAppHref(path = '/') {
  return joinAppUrl(getStudioBaseUrl(), path)
}

export function getVisualQcAppHref(path = '/visual-qc') {
  return joinAppUrl(getVisualQcBaseUrl(), path)
}
