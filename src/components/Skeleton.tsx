export function SkeletonBlock({
  width = '100%',
  height = 14,
  radius = 10,
}: {
  width?: string | number
  height?: number
  radius?: number
}) {
  return (
    <span
      className="ui-skeleton"
      aria-hidden="true"
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: `${height}px`,
        borderRadius: `${radius}px`,
      }}
    />
  )
}

export function TaskListSkeleton({
  count = 3,
  label = 'Loading tasks',
}: {
  count?: number
  label?: string
}) {
  return (
    <div
      className="ui-skeleton-grid"
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div className="ui-skeleton-card" key={i}>
          <div className="ui-skeleton-row">
            <SkeletonBlock width={22} height={22} radius={8} />
            <SkeletonBlock width="62%" height={15} />
          </div>
          <SkeletonBlock width="88%" height={12} />
          <div className="ui-skeleton-row" style={{ marginTop: 4 }}>
            <SkeletonBlock width={96} height={22} radius={999} />
            <SkeletonBlock width={72} height={22} radius={999} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function PageSkeleton({ label = 'Loading page' }: { label?: string }) {
  return (
    <div
      className="content"
      role="status"
      aria-busy="true"
      aria-label={label}
      style={{ display: 'grid', gap: 16 }}
    >
      <div style={{ display: 'grid', gap: 8, maxWidth: 340 }}>
        <SkeletonBlock width="58%" height={26} radius={10} />
        <SkeletonBlock width="85%" height={13} radius={8} />
      </div>
      <div className="ui-skeleton-card" style={{ padding: 20 }}>
        <div className="ui-skeleton-row" style={{ justifyContent: 'space-between' }}>
          <SkeletonBlock width={140} height={18} />
          <SkeletonBlock width={90} height={28} radius={10} />
        </div>
        <SkeletonBlock width="100%" height={120} radius={14} />
      </div>
      <TaskListSkeleton count={3} label={label} />
    </div>
  )
}
