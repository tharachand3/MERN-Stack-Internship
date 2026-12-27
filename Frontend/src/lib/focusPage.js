// Puts the keyboard at the start of the page's own content. Used when the thing that
// had the keyboard goes away: otherwise the next Tab would start at the very top.
export const focusPage = () => document.getElementById("main").focus({ preventScroll: true });
