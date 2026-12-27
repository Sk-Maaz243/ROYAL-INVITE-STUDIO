import React, { useEffect, useState } from 'react';
import { ImageOff, Loader2, Maximize2, X } from 'lucide-react';

interface SecureScreenshotImgProps {
  src: string;
  bearerToken: string;
  alt: string;
  className?: string;
}

export const SecureScreenshotImg: React.FC<SecureScreenshotImgProps> = ({
  src,
  bearerToken,
  alt,
  className = 'w-16 h-16 object-cover rounded-lg border border-[#e0b861]/30',
}) => {
  const [blobUrl, setBlobUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!src || !bearerToken) {
      setLoading(false);
      setFailed(true);
      return;
    }
    let active = true;
    let objectUrl = '';
    setLoading(true);
    setFailed(false);

    fetch(src, {
      headers: { Authorization: `Bearer ${bearerToken}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load receipt');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src, bearerToken]);

  if (loading) {
    return (
      <div className="w-16 h-16 rounded-lg border border-[#e0b861]/25 bg-[#182924] flex items-center justify-center shrink-0">
        <Loader2 className="w-4 h-4 animate-spin text-[#e0b861]" />
      </div>
    );
  }

  if (failed || !blobUrl) {
    return (
      <div
        className="w-16 h-16 rounded-lg border border-[#e0b861]/20 bg-[#182924] flex flex-col items-center justify-center text-[#c2baa8] shrink-0"
        title="Payment screenshot unavailable"
      >
        <ImageOff className="w-4 h-4" />
        <span className="text-[9px] mt-0.5">No preview</span>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setLightboxOpen(true)}
        className="relative group shrink-0 cursor-pointer rounded-lg overflow-hidden"
        title="Click to inspect full payment screenshot"
      >
        <img src={blobUrl} alt={alt} className={className} />
        <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
          <Maximize2 className="w-4 h-4" />
        </span>
      </button>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-2xl w-full bg-[#151817] rounded-2xl p-3 border border-white/15 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2 pb-2 text-white text-xs">
              <span className="font-semibold truncate">{alt}</span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close screenshot preview"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={blobUrl}
              alt={alt}
              className="w-full max-h-[78vh] object-contain rounded-xl bg-black"
            />
          </div>
        </div>
      )}
    </>
  );
};
