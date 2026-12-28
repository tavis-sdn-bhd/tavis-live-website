/** A year's place in the journey's deck (story.tsx), by how far it is from the year on show. */
export function placeOf(offset: number) {
  if (offset === 0) return "now";
  if (offset > 0) return offset === 1 ? "next" : "later";
  if (offset === -1) return "last";
  return offset === -2 ? "before" : "gone";
}
