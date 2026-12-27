// 75 -> "1:15", and with "exact" 75.5 -> "1:15.5"
export const clock = (seconds, exact = false) => {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const tenths = exact ? Math.round(safe * 10) : Math.floor(safe) * 10;
  const minutes = Math.floor(tenths / 600);
  const rest = String(Math.floor((tenths % 600) / 10)).padStart(2, "0");
  return `${minutes}:${rest}${exact && tenths % 10 ? `.${tenths % 10}` : ""}`;
};

// A date from the server -> "3 January", in the time zone of the visitor
export const day = (date) => new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "long" });
