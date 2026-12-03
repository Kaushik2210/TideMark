import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <header className="page-hero space-y-4">
        <p><span className="stamp">Error 404 · dry lakebed</span></p>
        <h1 className="font-serif">That page is <em>not here</em></h1>
        <p className="lede">It may have moved, or the lake id may be wrong.</p>
      </header>
      <p className="chip-row mt-8 flex flex-wrap gap-3">
        <Link className="chip chip-square" href="/">Back to the map</Link>
        <Link className="chip chip-square" href="/lakes/">All lakes</Link>
      </p>
    </div>
  );
}
