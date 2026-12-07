import api from "@/lib/api";

/**
 * The church a person picks while registering. Joining a church needs a signed-in
 * account, so the choice is kept in this browser and applied on their first sign-in.
 * It is tied to the email address, so it never applies to someone else's account.
 */
const KEY = "pcea.pendingChurch";

interface PendingChurch {
  email: string;
  congregationId: string;
}

export function savePendingChurch(email: string, congregationId: string) {
  try {
    if (congregationId) {
      localStorage.setItem(KEY, JSON.stringify({ email: email.trim().toLowerCase(), congregationId }));
    } else {
      localStorage.removeItem(KEY);
    }
  } catch {
    // Storage can be unavailable (private browsing). The member can still join from Explore.
  }
}

/**
 * Joins the church chosen at registration, once, after a successful sign-in.
 * Returns true when a church was joined. Failures are ignored: the member can
 * still join from the church's page in Explore.
 */
export async function applyPendingChurch(email: string): Promise<boolean> {
  let pending: PendingChurch | null = null;
  try {
    pending = JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    pending = null;
  }
  if (!pending?.congregationId || pending.email !== email.trim().toLowerCase()) return false;
  try {
    localStorage.removeItem(KEY);
    await api.put("/api/members/me/congregation", { congregationId: pending.congregationId });
    return true;
  } catch {
    return false;
  }
}
