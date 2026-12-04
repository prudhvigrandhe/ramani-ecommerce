
export default function ProductLoading() {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12">
        <div className="mb-8 h-4 w-48 animate-pulse rounded bg-gray-200" />
  
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="aspect-[4/5] animate-pulse rounded-3xl bg-gray-200" />
  
            <div className="grid grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="aspect-square animate-pulse rounded-xl bg-gray-200"
                />
              ))}
            </div>
          </div>
  
          <div className="space-y-5">
            <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-gray-200" />
            <div className="h-7 w-32 animate-pulse rounded bg-gray-200" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-gray-200" />
            <div className="h-12 w-full animate-pulse rounded-xl bg-gray-200" />
            <div className="h-12 w-full animate-pulse rounded-xl bg-gray-200" />
          </div>
        </div>
      </main>
    );
  }
  