export type LiveClassStatus = "cancelled" | "upcoming" | "live" | "ended";

export const computeLiveClassStatus = (
  now: Date,
  start: Date,
  end: Date,
  dbStatus: string,
): LiveClassStatus => {
  if (dbStatus === "cancelled") return "cancelled";
  if (now < start) return "upcoming";
  if (now <= end) return "live";
  return "ended";
};
