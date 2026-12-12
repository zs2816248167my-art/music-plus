import { Disc3 } from 'lucide-react'
import { memo, useEffect, useState } from 'react'

interface CoverImageProps {
  src?: string
  alt: string
  proxyImage?: (url: string) => Promise<string>
  className?: string
}

const CACHE_LIMIT = 1000
const proxiedUrlCache = new Map<string, string>()
const failedUrlCache = new Set<string>()

const remember = (cache: Map<string, string>, key: string, value: string): void => {
  cache.delete(key)
  cache.set(key, value)
  while (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value as string)
}

const rememberFailed = (url: string): void => {
  failedUrlCache.delete(url)
  failedUrlCache.add(url)
  while (failedUrlCache.size > CACHE_LIMIT) failedUrlCache.delete(failedUrlCache.values().next().value as string)
}

function CoverImage({ src, alt, proxyImage, className = '' }: CoverImageProps) {
  const cachedSrc = src ? proxiedUrlCache.get(src) : undefined
  const [currentSrc, setCurrentSrc] = useState(cachedSrc ?? src)
  const [attemptedProxy, setAttemptedProxy] = useState(Boolean(cachedSrc))
  const [failed, setFailed] = useState(!src || (!cachedSrc && failedUrlCache.has(src)))

  useEffect(() => {
    const cached = src ? proxiedUrlCache.get(src) : undefined
    setCurrentSrc(cached ?? src)
    setAttemptedProxy(Boolean(cached))
    setFailed(!src || (!cached && failedUrlCache.has(src)))
  }, [src])

  const handleError = async () => {
    if (currentSrc && proxyImage && !attemptedProxy && !failedUrlCache.has(currentSrc)) {
      setAttemptedProxy(true)
      try {
        const proxied = await proxyImage(currentSrc)
        if (proxied && proxied !== currentSrc) {
          if (src) remember(proxiedUrlCache, src, proxied)
          setCurrentSrc(proxied)
          return
        }
      } catch {
        // Fall back to the record placeholder below.
      }
    }
    if (currentSrc) rememberFailed(currentSrc)
    if (src) rememberFailed(src)
    setFailed(true)
  }

  if (failed || !currentSrc) {
    return (
      <div className={`cover-fallback ${className}`} aria-label={alt}>
        <Disc3 size={22} />
      </div>
    )
  }

  return (
    <img
      className={className}
      src={currentSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={() => {
        if (src && currentSrc && currentSrc !== src) remember(proxiedUrlCache, src, currentSrc)
      }}
      onError={() => void handleError()}
    />
  )
}

export default memo(CoverImage)
