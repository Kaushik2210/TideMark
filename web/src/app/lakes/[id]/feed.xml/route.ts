import { formatMonth } from "@/lib/data";
import { buildDigests } from "@/lib/digest";
import { getLakes } from "@/lib/server-data";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function generateStaticParams() {
  return getLakes().map((l) => ({ id: l.id }));
}

/** Atom feed for one lake: the same monthly lines as the site-wide feed, without the other lakes. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lake = getLakes().find((l) => l.id === id)!;
  const name = lake.name.replace(" (Halasuru Kere)", "");
  const stamp = (month: string) => `${month}-28T00:00:00Z`;
  const digests = buildDigests(12).flatMap((d) => {
    const l = d.lakes.find((x) => x.id === id);
    return l ? [{ month: d.month, lines: l.lines }] : [];
  });
  const entries = digests
    .map((d) => `  <entry>
    <id>tag:tidemark,2026:lake-${id}-${d.month}</id>
    <title>${esc(`${name}: ${formatMonth(d.month)}`)}</title>
    <updated>${stamp(d.month)}</updated>
    <link rel="alternate" href="${SITE_URL}/lakes/${id}/?check=${d.month}#evidence-h"/>
    <summary>${esc(d.lines[0])}</summary>
    <content type="html">${esc(`<ul>${d.lines.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p>Research estimate from Sentinel satellite data, not an official assessment.</p>`)}</content>
  </entry>`)
    .join("\n");
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>tag:tidemark,2026:lake-${id}</id>
  <title>${esc(`Tidemark: ${name}, monthly updates`)}</title>
  <subtitle>Open water in ${esc(name)} from Sentinel satellite data. Research estimates, not official.</subtitle>
  <updated>${stamp(digests[0].month)}</updated>
  <link rel="self" href="${SITE_URL}/lakes/${id}/feed.xml"/>
  <link rel="alternate" href="${SITE_URL}/lakes/${id}/"/>
  <author><name>Tidemark</name></author>
${entries}
</feed>
`;
  return new Response(xml, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
}
