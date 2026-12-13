/** Save a generated file. Inside a claude.ai artifact the page can't trigger downloads itself,
 *  so use the host's `downloads` capability when present; otherwise a normal <a download>. */
type Downloads = { save(o: { filename: string; data: Blob }): Promise<unknown> };
type ClaudeHost = { use(name: string): Promise<unknown> };

let dl: Promise<Downloads | null> | null = null;
function hostDownloads(): Promise<Downloads | null> {
  const c = (window as unknown as { claude?: ClaudeHost }).claude;
  if (!c?.use) return Promise.resolve(null);
  return (dl ??= c.use('downloads').then((d) => (d as Downloads) ?? null).catch(() => null));
}

export async function saveFile(data: Blob, filename: string): Promise<void> {
  const d = await hostDownloads();
  if (d) {
    await d.save({ filename, data });
    return;
  }
  const url = URL.createObjectURL(data);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Optional overrides from <meta name="z71-model"> / <meta name="z71-seed"> (used by the hosted build). */
export function metaUrl(name: string): string | null {
  return document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content || null;
}
