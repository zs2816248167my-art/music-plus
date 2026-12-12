import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

export interface VirtualTrackListProps<T> {
  items: T[]
  renderItem: (item: T, index: number) => ReactNode
  itemKey?: (item: T, index: number) => string
  rowHeight?: number
  overscan?: number
  className?: string
  style?: CSSProperties
}

const findScrollContainer = (element: HTMLElement): HTMLElement | null => {
  let parent = element.parentElement
  while (parent) {
    const style = window.getComputedStyle(parent)
    if (/(auto|scroll|overlay)/.test(style.overflowY)) return parent
    parent = parent.parentElement
  }
  return document.querySelector<HTMLElement>('.app-content')
}

export default function VirtualTrackList<T>({
  items,
  renderItem,
  itemKey,
  rowHeight = 64,
  overscan = 8,
  className = 'track-list',
  style,
}: VirtualTrackListProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [range, setRange] = useState({ start: 0, end: Math.min(items.length, 40) })

  useEffect(() => {
    if (items.length <= 40) return undefined
    const element = containerRef.current
    if (!element) return undefined
    const scrollContainer = findScrollContainer(element)
    if (!scrollContainer) return undefined

    const updateRange = () => {
      const elementRect = element.getBoundingClientRect()
      const scrollRect = scrollContainer.getBoundingClientRect()
      const visibleTop = Math.max(0, -elementRect.top + scrollRect.top)
      const visibleBottom = Math.max(visibleTop, scrollRect.height - elementRect.top + scrollRect.top)
      const start = Math.max(0, Math.floor(visibleTop / rowHeight) - overscan)
      const end = Math.min(items.length, Math.ceil(visibleBottom / rowHeight) + overscan)
      setRange((previous) => (previous.start === start && previous.end === end ? previous : { start, end }))
    }

    updateRange()
    scrollContainer.addEventListener('scroll', updateRange, { passive: true })
    window.addEventListener('resize', updateRange)
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateRange) : undefined
    resizeObserver?.observe(scrollContainer)
    resizeObserver?.observe(element)
    return () => {
      scrollContainer.removeEventListener('scroll', updateRange)
      window.removeEventListener('resize', updateRange)
      resizeObserver?.disconnect()
    }
  }, [items.length, overscan, rowHeight])

  if (items.length <= 40) {
    return <div className={className} style={{ contain: 'layout style', ...style }}>{items.map((item, index) => renderItem(item, index))}</div>
  }

  const visibleItems = items.slice(range.start, range.end)
  return (
    <div
      ref={containerRef}
      className={`virtual-track-list ${className}`}
      style={{ height: items.length * rowHeight, contain: 'layout style', ...style }}
    >
      <div style={{ paddingTop: range.start * rowHeight }}>
        {visibleItems.map((item, offset) => {
          const index = range.start + offset
          return (
            <div key={itemKey?.(item, index) ?? index} style={{ minHeight: rowHeight }}>
              {renderItem(item, index)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
