export function PlaceholderPage({ title, line }: { title: string; line: string }) {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-2 text-2xl font-semibold text-foreground">{title}</h1>
      <p className="text-muted-foreground">{line}</p>
    </div>
  );
}
