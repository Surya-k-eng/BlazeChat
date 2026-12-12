// Campus map used by InterLink (public/map.png).
export const MAP_SIZE = { w: 1184, h: 864 };

// Grid the map is cut into. Cell size stays fixed in map space, so zones never change size.
export const GRID = { cols: 8, rows: 6 };

// OPTIONAL: real-world corners of map.png so the "Use GPS" button can drop you in the right zone.
// Fill with { north, south, west, east } (decimal degrees) to enable it. null = button hidden,
// and people tap their zone on the map instead.
export const CAMPUS_BOUNDS = null;

export const cellName = (i) => `${String.fromCharCode(65 + (i % GRID.cols))}${Math.floor(i / GRID.cols) + 1}`;

export const cellFromLatLng = (lat, lng) => {
  if (!CAMPUS_BOUNDS) return null;
  const { north, south, west, east } = CAMPUS_BOUNDS;
  const fx = (lng - west) / (east - west);
  const fy = (north - lat) / (north - south);
  if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return null; // outside campus
  const col = Math.min(GRID.cols - 1, Math.floor(fx * GRID.cols));
  const row = Math.min(GRID.rows - 1, Math.floor(fy * GRID.rows));
  return row * GRID.cols + col;
};
