import type { MetadataRoute } from 'next';
/** Lets students "Add to Home Screen" so the portal opens like a mobile app. */
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'TeachAI × HesoDevixStudio', short_name: 'TeachAI', description: 'Student portal: seminar, hosting offer and refunds.', start_url: '/', display: 'standalone', background_color: '#0b1020', theme_color: '#0b1020',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }] };
}
