import type { Match } from "../types";

export const getCurrentUserId = (): string | null => {
  // Each source is guarded on its own: a single malformed localStorage/cookie
  // value must not abort the remaining lookup methods (this was the cause of
  // "Auth Error" for users whose `prefetched-auth` etc. failed to JSON.parse).
  try {
    const legacyData = localStorage.getItem("C_UCURRENT_USER.data.CURRENT_USER");
    if (legacyData) {
      const legacyId = JSON.parse(legacyData)?.value?.currentUser?.id;
      if (legacyId) return legacyId;
    }
  } catch {}

  try {
    const authData = localStorage.getItem("prefetched-auth");
    if (authData) {
      const auth = JSON.parse(authData);
      if (auth?.session?.entity?.id) return auth.session.entity.id;
    }
  } catch {}

  try {
    for (const key in localStorage) {
      try {
        const isId1 = key.includes("ab.storage.userId.");
        const isId2 = key.includes("ab.storage.attributes.");
        const isId3 = key.includes("ab.storage.events.");
        let id = null;

        const item = localStorage.getItem(key);
        if (!item) continue;

        if (isId1) {
          const parsed = JSON.parse(item);
          id = parsed?.v?.g || parsed?.v?.u || (typeof parsed?.v === "string"
            ? parsed.v.split("|").find((p: string) => p.startsWith("g:"))?.slice(2) || null
            : null);
        } else if (isId2) {
          id = Object.keys(JSON.parse(item)?.v || {})?.[0];
        } else if (isId3) {
          id = JSON.parse(item)?.v?.[0]?.u;
        }

        if (id) return id;
      } catch (e) {
        // Skip keys that aren't valid JSON
        continue;
      }
    }
  } catch {}

  try {
    const betaId = _getBetaUserId();
    if (betaId) return betaId;
  } catch {}

  return null;
};

export const isLoggedIn = () =>
  document.cookie.includes(" ab.storage.userId.") || !!getCurrentUserId();

export const getAuthInfo = (): { id: string | null; token: string | null } => {
  let token: string | null = null;
  let id: string | null = null;

  // Guard every source independently so one bad value never wipes the rest.
  try {
    const authData = localStorage.getItem("prefetched-auth");
    if (authData) {
      const auth = JSON.parse(authData);
      id = auth?.session?.entity?.id || null;
      token = auth?.session?.token || null;
    }
  } catch {}

  if (!id) {
    try {
      const legacyData = localStorage.getItem("C_UCURRENT_USER.data.CURRENT_USER");
      id = legacyData ? JSON.parse(legacyData)?.value?.currentUser?.id || null : null;
    } catch {}
  }

  // Use all fallbacks from getCurrentUserId if still no ID found
  if (!id) id = getCurrentUserId();

  if (!token) {
    try {
      token = localStorage.getItem("token");
    } catch {}
  }

  return { id, token };
};

const _getBetaUserId = (): string | null => {
  const cookies = document.cookie.split(";");
  const cookieContent = cookies
    .find((cookie) => cookie?.trim()?.startsWith("ab.storage.userId"))
    ?.split("=")?.[1];
  if (cookieContent) {
    const parsed = JSON.parse(decodeURIComponent(cookieContent));
    const userId = parsed?.g || parsed?.v?.g || parsed?.v?.u || (typeof parsed?.v === "string"
      ? parsed.v.split("|").find((p: string) => p.startsWith("g:"))?.slice(2) || null
      : null);
    return userId;
  }
  return null;
};

export const getMatchId = (match: Match): string | undefined => {
  return (match as any).matchId || (match as any)._id?.matchId || (match as any).match_id;
};


export const findCommonMatches = (matches1: Match[], matches2: Match[]) => {
  if (!Array.isArray(matches1) || !Array.isArray(matches2)) {
    return [];
  }
  const matchIds1 = new Set(
    matches1.map((match) => getMatchId(match)).filter(Boolean)
  );
  return matches2.filter((match) => {
    const id = getMatchId(match);
    return id && matchIds1.has(id);
  });
};
