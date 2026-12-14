/* ==========================================================================
   NOCTIS — Site Configuration
   Adjust frame counts, scroll heights, and dismantle callout coordinates here.
   ========================================================================== */

window.NOCTIS_CONFIG = {
  preloader: {
    initialHeroFrames: 40,
  },

  sequences: {
    hero: {
      frameCount: 303,
      desktopPath: "assets/frames/hero/frame_",
      mobilePath: "assets/frames/hero-mobile/frame_",
      ext: ".webp",
      padDigits: 4,
      scrollHeightVh: 600,
    },
    dismantle: {
      frameCount: 101,
      desktopPath: "assets/frames/dismantle/frame_",
      mobilePath: "assets/frames/dismantle-mobile/frame_",
      ext: ".webp",
      padDigits: 4,
      scrollHeightVh: 350,
    },
  },

  mobileBreakpoint: 768,
  frameSmoothing: 0.15,
  cursorLerp: 0.18,

  heroChapters: [
    { id: "01", start: 0.0, end: 0.12 },
    { id: "02", start: 0.22, end: 0.4 },
    { id: "03", start: 0.5, end: 0.68 },
    { id: "04", start: 0.8, end: 1.0 },
  ],

  /* Percentage coordinates (0–100) relative to the 16:9 dismantle frame.
     Tweak x, y, and labelOffset to align the xenon dot and 1px hairline
     with each physical component in the exploded frame. */
  dismantleCallouts: [
    {
      id: "body",
      label: "BODY",
      detail: "Carbon composite monocoque",
      x: 52,
      y: 21,
      lineToX: 68,
      lineToY: 13,
      align: "left",
      threshold: 0.72,
    },
    {
      id: "light",
      label: "LIGHT",
      detail: "Single-line LED signature",
      x: 19,
      y: 74,
      lineToX: 12,
      lineToY: 86,
      align: "left",
      threshold: 0.78,
    },
    {
      id: "battery",
      label: "BATTERY",
      detail: "110 kWh structural pack",
      x: 49,
      y: 82,
      lineToX: 54,
      lineToY: 90,
      align: "left",
      threshold: 0.84,
    },
    {
      id: "drive",
      label: "DRIVE",
      detail: "Dual axial-flux motors, 680 kW",
      x: 78,
      y: 55,
      lineToX: 90,
      lineToY: 32,
      align: "right",
      threshold: 0.90,
    },
  ],

  lineup: [
    {
      id: "gt-e",
      num: "01",
      name: "GT-E",
      tagline: "The grand tourer.",
      specs: [
        { label: "RANGE", value: "640 KM" },
        { label: "0–100 KM/H", value: "3.1 S" },
        { label: "POWER", value: "680 KW" },
      ],
      image: "assets/cars/gt-e.webp",
      alt: "NOCTIS GT-E matte graphite electric grand tourer coupe side profile",
      swatches: [
        { name: "Matte Graphite", hex: "#2A2D34" },
        { name: "Asphalt Black", hex: "#14161A" },
        { name: "Bone Satin", hex: "#D6D2C9" },
        { name: "Xenon Slate", hex: "#4D596A" },
      ],
    },
    {
      id: "s",
      num: "02",
      name: "S",
      tagline: "Four doors, no compromise.",
      specs: [
        { label: "RANGE", value: "600 KM" },
        { label: "0–100 KM/H", value: "3.6 S" },
        { label: "POWER", value: "520 KW" },
      ],
      image: "assets/cars/s.webp",
      alt: "NOCTIS S satin bone white four-door electric sport sedan side profile",
      swatches: [
        { name: "Satin Bone", hex: "#DDD9D0" },
        { name: "Graphite", hex: "#2A2D34" },
        { name: "Midnight Blue", hex: "#131D2E" },
        { name: "Obsidian", hex: "#121316" },
      ],
    },
    {
      id: "x",
      num: "03",
      name: "X",
      tagline: "Higher, never heavier.",
      specs: [
        { label: "RANGE", value: "560 KM" },
        { label: "0–100 KM/H", value: "4.2 S" },
        { label: "POWER", value: "480 KW" },
      ],
      image: "assets/cars/x.webp",
      alt: "NOCTIS X midnight blue electric coupe SUV side profile",
      swatches: [
        { name: "Midnight Blue", hex: "#152238" },
        { name: "Asphalt", hex: "#181A1F" },
        { name: "Satin Bone", hex: "#D8D4CB" },
        { name: "Fog Grey", hex: "#5A606B" },
      ],
    },
    {
      id: "r",
      num: "04",
      name: "R",
      tagline: "Built for the track.",
      specs: [
        { label: "RANGE", value: "420 KM" },
        { label: "0–100 KM/H", value: "2.4 S" },
        { label: "POWER", value: "900 KW" },
      ],
      image: "assets/cars/r.webp",
      alt: "NOCTIS R satin black electric track coupe with fixed rear wing side profile",
      swatches: [
        { name: "Track Black", hex: "#141518" },
        { name: "Taillight Trim", hex: "#8B1D18" },
        { name: "Carbon Grey", hex: "#2E3138" },
        { name: "Raw Titanium", hex: "#6E737B" },
      ],
    },
    {
      id: "one",
      num: "05",
      name: "ONE",
      tagline: "The future, early.",
      specs: [
        { label: "RANGE", value: "CONCEPT" },
        { label: "0–100 KM/H", value: "< 1.9 S" },
        { label: "POWER", value: "1,200 KW" },
      ],
      image: "assets/cars/one.webp",
      alt: "NOCTIS ONE liquid silver concept electric hypercar side profile",
      swatches: [
        { name: "Liquid Silver", hex: "#AEB4BE" },
        { name: "Raw Carbon", hex: "#1E2025" },
        { name: "Xenon Chrome", hex: "#9CB2CC" },
        { name: "Stealth Black", hex: "#101215" },
      ],
    },
  ],
};
