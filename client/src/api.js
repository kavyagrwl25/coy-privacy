// A pending decision survives a refresh. Retrying it is safe because the server
// stores one decision per pair and returns the original outcome on a retry.
const PENDING_KEY = "coy.pending-swipe";

export async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(
      data.error || "Something went wrong. Please try again.",
    );
    error.status = response.status;
    throw error;
  }
  return data;
}

export function readPendingSwipe() {
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_KEY));
    if (
      Number.isInteger(pending?.targetId) &&
      ["like", "pass"].includes(pending.decision)
    ) {
      return pending;
    }
  } catch {
    /* Storage can be unavailable; SQLite still preserves confirmed swipes. */
  }
  return null;
}

function clearPendingSwipe(action) {
  // Another tab may have started a different action while this request ran.
  const pending = readPendingSwipe();
  if (
    pending?.targetId !== action.targetId ||
    pending.decision !== action.decision
  )
    return;
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* Optional recovery cache. */
  }
}

export async function saveSwipe(targetId, decision) {
  const pending = { targetId, decision };
  const existing = readPendingSwipe();
  if (
    existing &&
    (existing.targetId !== targetId || existing.decision !== decision)
  ) {
    throw new Error("Retry the pending decision before making another choice.");
  }
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch {
    /* Optional recovery cache. */
  }
  try {
    const result = await request("/swipe", {
      method: "POST",
      body: JSON.stringify(pending),
    });
    clearPendingSwipe(pending);
    return result;
  } catch (error) {
    if (error.status === 409) {
      clearPendingSwipe(pending);
      return { alreadyDecided: true };
    }
    // Network failures and lost responses still need the original safe retry.
    throw error;
  }
}
