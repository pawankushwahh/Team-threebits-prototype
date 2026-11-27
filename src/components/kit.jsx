// Small shadcn-style component kit (no runtime deps beyond React + lucide).
// Everything is built on the design tokens defined in src/index.css.

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const cx = (...c) => c.filter(Boolean).join(' ')

// ───────────────────────────── Buttons & badges ─────────────────────────────

const BTN_VARIANT = {
  default: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
  outline: 'border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground',
  secondary: 'bg-muted text-foreground hover:bg-muted/70',
  ghost: 'hover:bg-accent hover:text-accent-foreground',
  destructive: 'bg-destructive text-white shadow-sm hover:bg-destructive/90',
  brand: 'bg-brand text-brand-foreground shadow-sm hover:bg-brand/90',
}
const BTN_SIZE = {
  xs: 'h-7 gap-1 rounded-md px-2 text-xs',
  sm: 'h-8 gap-1.5 rounded-md px-3 text-xs',
  default: 'h-9 gap-2 rounded-md px-4 text-sm',
  lg: 'h-10 gap-2 rounded-md px-5 text-sm',
  icon: 'h-8 w-8 rounded-md',
}

export function Button({ variant = 'default', size = 'default', className, children, ...props }) {
  return (
    <button
      className={cx(
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
        BTN_VARIANT[variant], BTN_SIZE[size], className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

const BADGE_VARIANT = {
  outline: 'border-border text-foreground',
  secondary: 'border-transparent bg-muted text-muted-foreground',
  success: 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  danger: 'border-transparent bg-red-500/10 text-red-700 dark:text-red-400',
  warning: 'border-transparent bg-yellow-400/20 text-yellow-800 dark:text-yellow-300',
  info: 'border-transparent bg-blue-500/10 text-blue-700 dark:text-blue-300',
  blue: 'border-transparent bg-blue-500/10 text-blue-700 dark:text-blue-300',
  fuchsia: 'border-transparent bg-sky-500/10 text-sky-700 dark:text-sky-300',
}
export function Badge({ variant = 'outline', className, children, ...props }) {
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium [&_svg]:size-3', BADGE_VARIANT[variant], className)} {...props}>
      {children}
    </span>
  )
}

export function Dot({ className }) {
  return <span className={cx('inline-block h-1.5 w-1.5 shrink-0 rounded-full', className)} />
}

export function Kbd({ children }) {
  return <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">{children}</kbd>
}

export function Avatar({ name, className }) {
  const initials = name.replace(/^(Dr\.|Mohd\.)\s*/, '').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground', className)}>{initials}</span>
}

// ───────────────────────────── Cards ─────────────────────────────

export function Card({ className, children, ...props }) {
  return <div className={cx('rounded-xl bg-card text-card-foreground ring-1 ring-border', className)} {...props}>{children}</div>
}
export function CardHeader({ className, children, action }) {
  return (
    <div className={cx('flex items-start gap-3 p-5 pb-3', className)}>
      <div className="min-w-0 flex-1 space-y-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
export const CardTitle = ({ className, children }) => <h3 className={cx('font-semibold leading-none tracking-tight', className)}>{children}</h3>
export const CardDescription = ({ className, children }) => <p className={cx('text-sm text-muted-foreground', className)}>{children}</p>
export const CardContent = ({ className, children }) => <div className={cx('px-5 pb-5', className)}>{children}</div>
export const CardFooter = ({ className, children }) => <div className={cx('flex items-center border-t px-5 py-3 text-sm', className)}>{children}</div>

export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

// ───────────────────────────── Form controls ─────────────────────────────

export function Tabs({ value, onChange, options, className, size = 'default' }) {
  return (
    <div className={cx('inline-flex max-w-full items-center overflow-x-auto rounded-lg bg-muted p-1 text-muted-foreground scroll-thin', size === 'sm' ? 'h-8' : 'h-9', className)} role="tablist">
      {options.map((o) => {
        const active = value === o.key
        return (
          <button
            key={o.key}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.key)}
            className={cx(
              'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 font-medium transition-all [&_svg]:size-4',
              size === 'sm' ? 'h-6 text-xs' : 'h-7 text-sm',
              active ? 'bg-background text-foreground shadow-sm' : 'hover:text-foreground',
            )}
          >
            {o.icon && <o.icon />}
            {o.label}
            {o.count != null && (
              <span className={cx('rounded px-1.5 text-[11px] font-semibold tabular-nums', active ? 'bg-muted text-foreground' : 'bg-foreground/[0.06]')}>{o.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function Select({ value, onChange, options, className, label }) {
  return (
    <label className={cx('relative inline-flex items-center', className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-full appearance-none rounded-md border border-input bg-background pl-3 pr-8 text-xs font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/30"
      >
        {options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
      </select>
      <svg className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m7 15 5 5 5-5M7 9l5-5 5 5" /></svg>
    </label>
  )
}

export function Checkbox({ checked, indeterminate = false, onChange, label }) {
  const ref = useRef(null)
  useEffect(() => { if (ref.current) ref.current.indeterminate = indeterminate }, [indeterminate])
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      onClick={(e) => e.stopPropagation()}
      className="h-4 w-4 cursor-pointer rounded border-input accent-blue-600 dark:accent-blue-500"
    />
  )
}

// ───────────────────────────── Dropdown menu ─────────────────────────────
// Rendered in a portal with fixed positioning so it is never clipped by scrolling tables.

export function Menu({ trigger, items, align = 'end', width = 208 }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const btnRef = useRef(null)
  const menuRef = useRef(null)
  const openedAt = useRef(0)

  const place = () => {
    const r = btnRef.current?.getBoundingClientRect()
    if (!r) return
    const left = align === 'end' ? r.right - width : r.left
    const below = r.bottom + 4
    const estimated = items.length * 34 + 8
    const top = below + estimated > window.innerHeight ? Math.max(8, r.top - estimated - 4) : below
    setPos({ top, left: Math.max(8, Math.min(left, window.innerWidth - width - 8)) })
  }

  useLayoutEffect(() => { if (open) { openedAt.current = Date.now(); place() } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!menuRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) setOpen(false) }
    const key = (e) => e.key === 'Escape' && setOpen(false)
    // ignore the scroll-into-view that can accompany the opening click
    const shut = () => { if (Date.now() - openedAt.current > 250) setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', key)
    window.addEventListener('scroll', shut, true)
    window.addEventListener('resize', shut)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', key)
      window.removeEventListener('scroll', shut, true)
      window.removeEventListener('resize', shut)
    }
  }, [open])

  return (
    <>
      <span ref={btnRef} className="inline-flex" onClick={(e) => { e.stopPropagation(); setOpen((o) => !o) }}>{trigger}</span>
      {open && pos && createPortal(
        <div ref={menuRef} role="menu" style={{ top: pos.top, left: pos.left, width }}
          className="fixed z-[70] animate-fadeup rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg"
          onClick={(e) => e.stopPropagation()}>
          {items.map((it, i) => {
            if (it === 'separator') return <div key={i} className="-mx-1 my-1 h-px bg-border" />
            if (it.heading) return <div key={i} className="px-2 py-1.5 text-xs font-medium text-muted-foreground">{it.heading}</div>
            return (
              <button key={i} role="menuitem" disabled={it.disabled}
                onClick={() => { setOpen(false); it.onClick?.() }}
                className={cx('flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:bg-accent disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:text-muted-foreground',
                  it.danger && 'text-red-600 dark:text-red-400 [&_svg]:!text-current')}>
                {it.icon && <it.icon />}
                <span className="flex-1">{it.label}</span>
                {it.hint && <span className="text-xs text-muted-foreground">{it.hint}</span>}
              </button>
            )
          })}
        </div>,
        document.body,
      )}
    </>
  )
}

// ───────────────────────────── Charts (SVG) ─────────────────────────────

export function useWidth() {
  const ref = useRef(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

const smoothPath = (pts) => {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    const mx = (x0 + x1) / 2
    d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`
  }
  return d
}

/** Edge-to-edge area sparkline, as used along the bottom of a stat card. */
export function Sparkline({ data, color = 'var(--chart-1)', height = 40, className }) {
  const id = useId().replace(/:/g, '')
  const [ref, w] = useWidth()
  const max = Math.max(1, ...data)
  const pts = w ? data.map((v, i) => [(i / Math.max(1, data.length - 1)) * w, height - 3 - (v / max) * (height - 8)]) : []
  const line = smoothPath(pts)
  return (
    <div ref={ref} className={cx('w-full', className)} style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} className="block overflow-visible">
          <path d={`${line} L${w},${height} L0,${height} Z`} fill={`hsl(${color})`} fillOpacity="0.12" />
          <path d={line} fill="none" stroke={`hsl(${color})`} strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      )}
    </div>
  )
}

/**
 * Stacked area chart with dashed grid, hour labels and a hover tooltip.
 * series: [{ key, label, color: 'var(--chart-n)', values: number[] }], labels: string[]
 */
export function AreaChart({ series, labels, height = 220 }) {
  const id = useId().replace(/:/g, '')
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const padL = 28
  const padB = 22
  const padT = 8
  const n = labels.length
  const totals = labels.map((_, i) => series.reduce((s, se) => s + se.values[i], 0))
  const max = Math.max(4, Math.ceil(Math.max(...totals) / 2) * 2)
  const innerW = Math.max(0, w - padL)
  const innerH = height - padB - padT
  const x = (i) => padL + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW)
  const y = (v) => padT + innerH - (v / max) * innerH
  const ticks = [0, max / 2, max]

  // cumulative stacks (bottom series first)
  let base = labels.map(() => 0)
  const layers = series.map((se) => {
    const top = se.values.map((v, i) => base[i] + v)
    const layer = { ...se, top, bottom: base }
    base = top
    return layer
  })

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - r.left - padL
    const i = Math.round((px / innerW) * (n - 1))
    setHover(i >= 0 && i < n ? i : null)
  }

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} className="block" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <text x={padL - 8} y={y(t) + 3.5} textAnchor="end" className="fill-muted-foreground text-[10px] tabular-nums">{t}</text>
            </g>
          ))}
          {labels.map((lb, i) => ((n <= 12 || i % 2 === 0) ? (
            <text key={i} x={x(i)} y={height - 5} textAnchor="middle" className="fill-muted-foreground text-[10px]">{lb}</text>
          ) : null))}
          {layers.map((l) => {
            const topPts = l.top.map((v, i) => [x(i), y(v)])
            const botPts = l.bottom.map((v, i) => [x(i), y(v)]).reverse()
            const area = `${smoothPath(topPts)} L${botPts.map((p) => p.join(',')).join(' L')} Z`
            return (
              <g key={l.key}>
                <path d={area} fill={`hsl(${l.color})`} fillOpacity="0.16" />
                <path d={smoothPath(topPts)} fill="none" stroke={`hsl(${l.color})`} strokeWidth="2" />
              </g>
            )
          })}
          {hover != null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + innerH} stroke="hsl(var(--muted-foreground))" strokeOpacity="0.4" />
              {layers.map((l) => <circle key={l.key} cx={x(hover)} cy={y(l.top[hover])} r="3.5" fill="hsl(var(--background))" stroke={`hsl(${l.color})`} strokeWidth="2" />)}
            </g>
          )}
        </svg>
      )}
      {hover != null && w > 0 && (
        <div className="pointer-events-none absolute top-1 z-10 min-w-[9rem] rounded-lg border bg-popover px-2.5 py-2 text-xs shadow-md"
          style={{ left: Math.min(Math.max(x(hover) + 10, 0), w - 150) }}>
          <div className="mb-1 font-medium">{labels[hover]}</div>
          {[...series].reverse().map((se) => (
            <div key={se.key} className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-sm" style={{ background: `hsl(${se.color})` }} />
              <span className="text-muted-foreground">{se.label}</span>
              <span className="ml-auto font-mono font-medium tabular-nums">{se.values[hover]}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Stacked column chart: one column per bucket, dashed grid, hover tooltip.
 * Easier to read than a smoothed area when counts are small integers.
 * series: [{ key, label, color: 'var(--chart-n)', values: number[] }], labels: string[]
 */
export function BarChart({ series, labels, height = 220 }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const padL = 28
  const padB = 22
  const padT = 10
  const n = labels.length
  const totals = labels.map((_, i) => series.reduce((s, se) => s + se.values[i], 0))
  const max = Math.max(4, Math.ceil(Math.max(...totals) / 2) * 2)
  const innerW = Math.max(0, w - padL)
  const innerH = height - padB - padT
  const slot = n ? innerW / n : 0
  const barW = Math.max(6, Math.min(36, slot * 0.58))
  const y = (v) => padT + innerH - (v / max) * innerH
  const ticks = [0, max / 2, max]
  const labelEvery = slot < 34 ? Math.ceil(34 / slot) : 1

  return (
    <div ref={ref} className="relative w-full" style={{ height }} onMouseLeave={() => setHover(null)}>
      {w > 0 && (
        <svg width={w} height={height} className="block">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke="hsl(var(--border))" strokeDasharray={t === 0 ? undefined : '3 3'} />
              <text x={padL - 8} y={y(t) + 3.5} textAnchor="end" className="fill-muted-foreground text-[10px] tabular-nums">{t}</text>
            </g>
          ))}
          {labels.map((lb, i) => {
            const cx = padL + slot * i + slot / 2
            let acc = 0
            const parts = series.map((se, si) => {
              const v = se.values[i]
              if (!v) return null
              const y0 = y(acc)
              acc += v
              const y1 = y(acc)
              const isTop = series.slice(si + 1).every((x) => !x.values[i])
              const h = Math.max(1, y0 - y1)
              const r = isTop ? Math.min(4, barW / 2, h) : 0
              const x0 = cx - barW / 2
              const d = r
                ? `M${x0},${y0} V${y1 + r} Q${x0},${y1} ${x0 + r},${y1} H${x0 + barW - r} Q${x0 + barW},${y1} ${x0 + barW},${y1 + r} V${y0} Z`
                : `M${x0},${y0} V${y1} H${x0 + barW} V${y0} Z`
              return <path key={se.key} d={d} fill={`hsl(${se.color})`} opacity={hover == null || hover === i ? 1 : 0.45} />
            })
            return (
              <g key={i} onMouseEnter={() => setHover(i)}>
                <rect x={padL + slot * i} y={padT} width={slot} height={innerH} fill="transparent" />
                {hover === i && <rect x={padL + slot * i + 2} y={padT} width={slot - 4} height={innerH} rx="4" fill="hsl(var(--muted))" opacity="0.6" />}
                {parts}
                {i % labelEvery === 0 && <text x={cx} y={height - 5} textAnchor="middle" className="fill-muted-foreground text-[10px]">{lb}</text>}
              </g>
            )
          })}
        </svg>
      )}
      {hover != null && w > 0 && (
        <div className="pointer-events-none absolute top-1 z-10 min-w-[10rem] rounded-lg border bg-popover px-2.5 py-2 text-xs shadow-md"
          style={{ left: Math.min(Math.max(padL + slot * hover + slot / 2 + 12, 0), w - 168) }}>
          <div className="mb-1 font-medium">{labels[hover]} · {totals[hover]} report{totals[hover] === 1 ? '' : 's'}</div>
          {series.map((se) => (
            <div key={se.key} className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-sm" style={{ background: `hsl(${se.color})` }} />
              <span className="text-muted-foreground">{se.label}</span>
              <span className="ml-auto font-mono font-medium tabular-nums">{se.values[hover]}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Thin donut with centre total; segments: [{ key, label, value, color }] */
export function Donut({ segments, size = 148, stroke = 16, centerLabel = 'Total' }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth={stroke} />
      {segments.filter((s) => s.value > 0).map((s) => {
        const len = (s.value / total) * c
        const gap = segments.filter((x) => x.value > 0).length > 1 ? 2 : 0
        const el = (
          <circle key={s.key} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke}
            strokeDasharray={`${Math.max(0, len - gap)} ${c}`} strokeDashoffset={-offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`} className="transition-all duration-700" />
        )
        offset += len
        return el
      })}
      {size >= 100 ? (
        <>
          <text x="50%" y="47%" textAnchor="middle" className="fill-foreground text-[22px] font-semibold tabular-nums">{segments.reduce((s, x) => s + x.value, 0)}</text>
          <text x="50%" y="62%" textAnchor="middle" className="fill-muted-foreground text-[11px]">{centerLabel}</text>
        </>
      ) : (
        <text x="50%" y="50%" dy="0.35em" textAnchor="middle" className="fill-foreground text-[13px] font-semibold tabular-nums">{segments.reduce((s, x) => s + x.value, 0)}</text>
      )}
    </svg>
  )
}

export function useMediaQuery(query) {
  const get = () => (typeof window !== 'undefined' ? window.matchMedia(query).matches : true)
  const [match, setMatch] = useState(get)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

export { cx }
