import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: 'linear-gradient(135deg, #064e3b 0%, #065f46 55%, #115e59 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              padding: '10px 22px',
              borderRadius: '999px',
              background: '#fbbf24',
              color: '#1c1917',
              fontSize: '20px',
              fontWeight: 800,
            }}
          >
            PROUDLINEAGE
          </div>
          <div style={{ fontSize: '22px', color: '#d1fae5', fontWeight: 600 }}>
            Global Living Family Heritage Platform
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '960px' }}>
          <div style={{ fontSize: '62px', fontWeight: 900, lineHeight: 1.08, letterSpacing: '-0.03em' }}>
            Every family tie, elder voice &amp; generation — preserved forever.
          </div>
          <div style={{ fontSize: '28px', color: '#fde68a', fontWeight: 600 }}>
            Canopy &amp; Fan Charts · Elder Voice Stories · Cultural Editions · QR Keepsake Books
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '20px', color: '#a7f3d0' }}>
          <span>Ad-Free Private Family Vaults</span>
          <span>GEDCOM 7.0 Portable · Zero Voiceprints</span>
        </div>
      </div>
    ),
    size,
  );
}
