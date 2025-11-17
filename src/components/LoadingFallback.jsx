export default function LoadingFallback({ message = 'Loading secure workspace…' }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center space-y-4 text-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand border-t-transparent" />
      <p className="text-sm text-slate-500 dark:text-slate-400">{message}</p>
    </div>
  );
}
