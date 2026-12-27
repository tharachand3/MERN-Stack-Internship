// What the timeline shows: the whole song, or the part with a little room around it.
// In a long song ten seconds are a few pixels, too small to set by hand.
//
// The room is in whole seconds. The handles move in steps of 0.1 counted from "from",
// so a "from" like 31.05 would put every step between two tenths, and the arrow keys
// would jump back to where they were.
export const viewOf = (part, length) => {
  if (!part) return { from: 0, to: length || 1 };
  const room = Math.ceil(Math.max(5, (part.end - part.start) / 2));
  return { from: Math.max(0, part.start - room), to: Math.min(length, part.end + room) };
};
