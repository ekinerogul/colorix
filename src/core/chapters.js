export const CHAPTER_ORDER = [
  "red",
  "red-orange",
  "orange",
  "yellow-orange",
  "yellow",
  "yellow-green",
  "green",
  "blue-green",
  "blue",
  "blue-violet",
  "violet",
  "red-violet",
];

export const CHAPTER_META = {
  red: {
    displayName: "Red",
    hue: 0,
    wheelColor: "#e63946",
    polygonSides: 3,
    shapeName: "Triangle",
  },
  "red-orange": {
    displayName: "Red-Orange",
    hue: 15,
    wheelColor: "#e76f51",
    polygonSides: 4,
    shapeName: "Square",
  },
  orange: {
    displayName: "Orange",
    hue: 30,
    wheelColor: "#f4a261",
    polygonSides: 5,
    shapeName: "Pentagon",
  },
  "yellow-orange": {
    displayName: "Yellow-Orange",
    hue: 44,
    wheelColor: "#e9c46a",
    polygonSides: 6,
    shapeName: "Hexagon",
  },
  yellow: {
    displayName: "Yellow",
    hue: 58,
    wheelColor: "#f2cc0c",
    polygonSides: 7,
    shapeName: "Heptagon",
  },
  "yellow-green": {
    displayName: "Yellow-Green",
    hue: 78,
    wheelColor: "#a7c957",
    polygonSides: 8,
    shapeName: "Octagon",
  },
  green: {
    displayName: "Green",
    hue: 130,
    wheelColor: "#2d6a4f",
    polygonSides: 9,
    shapeName: "Nonagon",
  },
  "blue-green": {
    displayName: "Blue-Green",
    hue: 168,
    wheelColor: "#52b788",
    polygonSides: 10,
    shapeName: "Decagon",
  },
  blue: {
    displayName: "Blue",
    hue: 215,
    wheelColor: "#457b9d",
    polygonSides: 11,
    shapeName: "Hendecagon",
  },
  "blue-violet": {
    displayName: "Blue-Violet",
    hue: 248,
    wheelColor: "#6a4c93",
    polygonSides: 12,
    shapeName: "Dodecagon",
  },
  violet: {
    displayName: "Violet",
    hue: 278,
    wheelColor: "#7b2cbf",
    polygonSides: 12,
    shapeName: "Dodecagon",
  },
  "red-violet": {
    displayName: "Red-Violet",
    hue: 325,
    wheelColor: "#c9184a",
    polygonSides: 12,
    shapeName: "Dodecagon",
  },
};

export function getNextChapter(chapterId) {
  const idx = CHAPTER_ORDER.indexOf(chapterId);
  if (idx === -1 || idx === CHAPTER_ORDER.length - 1) return null;
  return CHAPTER_ORDER[idx + 1];
}

export function isLastChapter(chapterId) {
  return CHAPTER_ORDER.indexOf(chapterId) === CHAPTER_ORDER.length - 1;
}
