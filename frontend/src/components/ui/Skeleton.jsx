export function CardSkeleton({ count = 3 }) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} className="card space-y-3">
      <div className="skeleton h-5 w-1/3" />
      <div className="skeleton h-4 w-2/3" />
      <div className="skeleton h-4 w-1/2" />
    </div>
  ));
}

export function TableSkeleton({ rows = 5, cols = 4 }) {
  return (
    <div className="space-y-2">
      <div className="flex gap-4 p-3 bg-gray-50 rounded-lg">
        {Array.from({ length: cols }, (_, i) => (
          <div key={i} className="skeleton h-4 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-4 p-3">
          {Array.from({ length: cols }, (_, j) => (
            <div key={j} className="skeleton h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function StatSkeleton({ count = 4 }) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} className="card flex items-center gap-4">
      <div className="skeleton h-12 w-12 rounded-xl" />
      <div className="space-y-2 flex-1">
        <div className="skeleton h-6 w-16" />
        <div className="skeleton h-3 w-24" />
      </div>
    </div>
  ));
}
