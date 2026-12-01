/* Shared flat shapes for Shape Squad and Catch Me (viewBox 0 0 40 40). Original drawings. */
(function () {
  const SHAPES = {
    circle:    { name: "circle",    svg: `<circle cx="20" cy="20" r="16"/>` },
    oval:      { name: "oval",      svg: `<ellipse cx="20" cy="20" rx="17" ry="11"/>` },
    semicircle:{ name: "half circle", svg: `<path d="M3 27a17 17 0 0 1 34 0Z"/>` },
    square:    { name: "square",    svg: `<rect x="5" y="5" width="30" height="30" rx="4"/>` },
    rectangle: { name: "rectangle", svg: `<rect x="2" y="10" width="36" height="20" rx="4"/>` },
    diamond:   { name: "diamond",   svg: `<path d="M20 2L37 20 20 38 3 20Z"/>` },
    kite:      { name: "kite",      svg: `<path d="M20 2L34 15 20 38 6 15Z"/>` },
    triangle:  { name: "triangle",  svg: `<path d="M20 4L37 35H3Z"/>` },
    rtriangle: { name: "right triangle", svg: `<path d="M5 4L36 35H5Z"/>` },
    trapezoid: { name: "trapezoid", svg: `<path d="M11 8H29L38 33H2Z"/>` },
    pentagon:  { name: "pentagon",  svg: `<path d="M20 3L37 16 30.5 36H9.5L3 16Z"/>` },
    hexagon:   { name: "hexagon",   svg: `<path d="M11 4H29L38 20 29 36H11L2 20Z"/>` },
    star:      { name: "star",      svg: `<path d="M20 2l5.3 11.3 12.2 1.5-9 8.4 2.4 12.1L20 29.3 9.1 35.3l2.4-12.1-9-8.4 12.2-1.5z"/>` },
    star6:     { name: "6-point star", svg: `<path d="M20 2l4.5 8h9l-4.5 10 4.5 10h-9L20 38l-4.5-8h-9L11 20 6.5 10h9z"/>` },
    cross:     { name: "plus",      svg: `<path d="M14 3h12v11h11v12H26v11H14V26H3V14h11z"/>` },
    heart:     { name: "heart",     svg: `<path d="M20 36C8 27 3 20 3 13.5a8.3 8.3 0 0 1 17-3 8.3 8.3 0 0 1 17 3C37 20 32 27 20 36z"/>` },
    drop:      { name: "drop",      svg: `<path d="M20 2C27 13 33 19 33 25.5a13 13 0 0 1-26 0C7 19 13 13 20 2z"/>` },
    moon:      { name: "moon",      svg: `<path d="M26 3a17 17 0 1 0 11 27A14 14 0 0 1 26 3z"/>` },
    arrow:     { name: "arrow",     svg: `<path d="M2 14h20V5l16 15-16 15v-9H2z"/>` }
  };
  // Shapes that look alike (used to make tricky look-alikes).
  const SIMILAR = {
    circle: ["oval", "semicircle", "hexagon"],
    oval: ["circle", "drop"],
    semicircle: ["moon", "circle"],
    square: ["rectangle", "diamond", "hexagon"],
    rectangle: ["square", "trapezoid"],
    diamond: ["kite", "square"],
    kite: ["diamond", "drop"],
    triangle: ["rtriangle", "trapezoid", "kite"],
    rtriangle: ["triangle"],
    trapezoid: ["triangle", "rectangle"],
    pentagon: ["hexagon", "circle"],
    hexagon: ["pentagon", "circle"],
    star: ["star6", "cross"],
    star6: ["star", "cross"],
    cross: ["star", "star6"],
    heart: ["drop", "semicircle"],
    drop: ["heart", "oval"],
    moon: ["semicircle", "circle"],
    arrow: ["trapezoid", "triangle"]
  };
  // Six colours that are easy to tell apart (also for most colour-blind children, thanks to the yellow and blue).
  const COLORS = { red: "#e53935", blue: "#1e88e5", green: "#43a047", yellow: "#fbc02d", purple: "#8e24aa", orange: "#fb8c00" };

  const svg = (shape, color, cls) =>
    `<svg viewBox="0 0 40 40" class="${cls || ""}" aria-hidden="true"><g fill="${COLORS[color] || color}" stroke="rgba(0,0,0,.18)" stroke-width="1.2" stroke-linejoin="round">${SHAPES[shape].svg}</g></svg>`;
  const label = (s) => `${s.color} ${SHAPES[s.shape].name}`;
  const same = (a, b) => a.shape === b.shape && a.color === b.color;

  window.TenXShapes = { SHAPES, SIMILAR, COLORS, svg, label, same, names: Object.keys(SHAPES), colors: Object.keys(COLORS) };
})();
