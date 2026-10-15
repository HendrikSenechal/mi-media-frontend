export default function Loader() {
  return (
    <div className="flex items-center justify-center p-10" role="status">
      <div className="size-9 animate-spin rounded-full border-4 border-gold-200/25 border-t-gold-300" />
      <span className="sr-only">Laden...</span>
    </div>
  );
}
