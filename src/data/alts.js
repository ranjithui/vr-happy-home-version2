import manifest from '../../scripts/image-manifest.json';
export const img = Object.fromEntries(manifest.map((m) => [m.id, m]));
