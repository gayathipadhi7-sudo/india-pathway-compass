/**
 * Decides what happens to data kept in the browser when the signed-in student changes.
 * Saved data from one student must never be shown to the next person on the same device.
 */
export function cacheActionFor(
  event: "SIGNED_IN" | "SIGNED_OUT" | "USER_UPDATED",
  previousUserId: string | null,
  nextUserId: string | null,
): "clear" | "refresh" {
  if (event === "SIGNED_OUT" || !nextUserId) return "clear";
  if (previousUserId && previousUserId !== nextUserId) return "clear";
  return "refresh";
}
