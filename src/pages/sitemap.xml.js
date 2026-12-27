import { rooms, u } from '../data/site.js';
const paths = ['/', '/rooms/', ...rooms.map((r) => `/rooms/${r.slug}/`), '/book/', '/long-stays/', '/veda-banquet-hall/', '/amenities/', '/gallery/', '/about/', '/contact/', '/reviews/', '/nearby/', '/privacy/', '/terms/', '/cancellation-policy/'];
export const GET = ({ site }) => new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${new URL(u(p), site)}</loc></url>`).join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
