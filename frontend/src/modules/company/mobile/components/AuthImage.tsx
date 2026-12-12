import { useEffect, useState } from 'react';

/** <img> for files behind the API: fetches with the bearer token and shows a blob URL. */
export function AuthImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let revoked: string | null = null;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(src, { headers: { Authorization: `Bearer ${localStorage.getItem('auth_token') ?? ''}` } });
        if (!res.ok) throw new Error(String(res.status));
        const obj = URL.createObjectURL(await res.blob());
        if (cancelled) URL.revokeObjectURL(obj);
        else {
          revoked = obj;
          setUrl(obj);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [src]);

  if (failed) return <div className={`flex items-center justify-center bg-[--paper] text-xs text-[--steel] ${className ?? ''}`}>Unavailable</div>;
  if (!url) return <div className={`animate-pulse bg-[--paper] ${className ?? ''}`} />;
  return <img src={url} alt={alt} className={className} />;
}
