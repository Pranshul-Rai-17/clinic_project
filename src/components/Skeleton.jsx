/**
 * Generic shimmering placeholder block, used while content loads
 * (e.g. appointment history on first mount).
 */
export default function Skeleton({ className = '' }) {
  return <div className={`shimmer rounded-lg ${className}`} />
}
