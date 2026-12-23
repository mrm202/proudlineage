'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrCodeSvg({ value, size = 76 }: { value: string; size?: number }) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    QRCode.toString(value, {
      type: 'svg',
      width: size,
      margin: 1,
      color: { dark: '#064e3b', light: '#ffffff' },
    })
      .then((svg) => {
        if (!cancelled) setSvgMarkup(svg);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  if (!svgMarkup) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded border border-stone-200 bg-stone-50 flex items-center justify-center text-[9px] text-stone-400"
      >
        QR
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className="rounded border border-stone-200 bg-white p-1 shrink-0 [&>svg]:w-full [&>svg]:h-full"
      aria-label={`QR code for ${value}`}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
}
