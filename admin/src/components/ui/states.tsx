export function Spinner() {
  return <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-brand" />;
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 p-10 text-sm text-gray-500">
      <Spinner /> {label}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong', onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="p-10 text-center text-sm text-red-600">
      {message}
      {onRetry && (
        <button onClick={onRetry} className="ml-2 underline">
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ message = 'Nothing here yet' }: { message?: string }) {
  return <div className="p-10 text-center text-sm text-gray-500">{message}</div>;
}
