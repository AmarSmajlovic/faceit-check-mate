// src/utils/user.ts
var getCurrentUserId = () => {
  try {
    const legacyData = localStorage.getItem("C_UCURRENT_USER.data.CURRENT_USER");
    if (legacyData) {
      const legacyId = JSON.parse(legacyData)?.value?.currentUser?.id;
      if (legacyId)
        return legacyId;
    }
  } catch {
  }
  try {
    const authData = localStorage.getItem("prefetched-auth");
    if (authData) {
      const auth = JSON.parse(authData);
      if (auth?.session?.entity?.id)
        return auth.session.entity.id;
    }
  } catch {
  }
  try {
    for (const key in localStorage) {
      try {
        const isId1 = key.includes("ab.storage.userId.");
        const isId2 = key.includes("ab.storage.attributes.");
        const isId3 = key.includes("ab.storage.events.");
        let id = null;
        const item = localStorage.getItem(key);
        if (!item)
          continue;
        if (isId1) {
          const parsed = JSON.parse(item);
          id = parsed?.v?.g || parsed?.v?.u || (typeof parsed?.v === "string" ? parsed.v.split("|").find((p) => p.startsWith("g:"))?.slice(2) || null : null);
        } else if (isId2) {
          id = Object.keys(JSON.parse(item)?.v || {})?.[0];
        } else if (isId3) {
          id = JSON.parse(item)?.v?.[0]?.u;
        }
        if (id)
          return id;
      } catch (e) {
        continue;
      }
    }
  } catch {
  }
  try {
    const betaId = _getBetaUserId();
    if (betaId)
      return betaId;
  } catch {
  }
  return null;
};
var getAuthInfo = () => {
  let token = null;
  let id = null;
  try {
    const authData = localStorage.getItem("prefetched-auth");
    if (authData) {
      const auth = JSON.parse(authData);
      id = auth?.session?.entity?.id || null;
      token = auth?.session?.token || null;
    }
  } catch {
  }
  if (!id) {
    try {
      const legacyData = localStorage.getItem("C_UCURRENT_USER.data.CURRENT_USER");
      id = legacyData ? JSON.parse(legacyData)?.value?.currentUser?.id || null : null;
    } catch {
    }
  }
  if (!id)
    id = getCurrentUserId();
  if (!token) {
    try {
      token = localStorage.getItem("token");
    } catch {
    }
  }
  return { id, token };
};
var _getBetaUserId = () => {
  const cookies = document.cookie.split(";");
  const cookieContent = cookies.find((cookie) => cookie?.trim()?.startsWith("ab.storage.userId"))?.split("=")?.[1];
  if (cookieContent) {
    const parsed = JSON.parse(decodeURIComponent(cookieContent));
    const userId = parsed?.g || parsed?.v?.g || parsed?.v?.u || (typeof parsed?.v === "string" ? parsed.v.split("|").find((p) => p.startsWith("g:"))?.slice(2) || null : null);
    return userId;
  }
  return null;
};
var getMatchId = (match) => {
  return match.matchId || match._id?.matchId || match.match_id;
};
var findCommonMatches = (matches1, matches2) => {
  if (!Array.isArray(matches1) || !Array.isArray(matches2)) {
    return [];
  }
  const matchIds1 = new Set(matches1.map((match) => getMatchId(match)).filter(Boolean));
  return matches2.filter((match) => {
    const id = getMatchId(match);
    return id && matchIds1.has(id);
  });
};

// node_modules/mimic-fn/index.js
var copyProperty = (to, from, property, ignoreNonConfigurable) => {
  if (property === "length" || property === "prototype") {
    return;
  }
  if (property === "arguments" || property === "caller") {
    return;
  }
  const toDescriptor = Object.getOwnPropertyDescriptor(to, property);
  const fromDescriptor = Object.getOwnPropertyDescriptor(from, property);
  if (!canCopyProperty(toDescriptor, fromDescriptor) && ignoreNonConfigurable) {
    return;
  }
  Object.defineProperty(to, property, fromDescriptor);
};
var canCopyProperty = function(toDescriptor, fromDescriptor) {
  return toDescriptor === undefined || toDescriptor.configurable || toDescriptor.writable === fromDescriptor.writable && toDescriptor.enumerable === fromDescriptor.enumerable && toDescriptor.configurable === fromDescriptor.configurable && (toDescriptor.writable || toDescriptor.value === fromDescriptor.value);
};
var changePrototype = (to, from) => {
  const fromPrototype = Object.getPrototypeOf(from);
  if (fromPrototype === Object.getPrototypeOf(to)) {
    return;
  }
  Object.setPrototypeOf(to, fromPrototype);
};
var wrappedToString = (withName, fromBody) => `/* Wrapped ${withName}*/\n${fromBody}`;
var toStringDescriptor = Object.getOwnPropertyDescriptor(Function.prototype, "toString");
var toStringName = Object.getOwnPropertyDescriptor(Function.prototype.toString, "name");
var changeToString = (to, from, name) => {
  const withName = name === "" ? "" : `with ${name.trim()}() `;
  const newToString = wrappedToString.bind(null, withName, from.toString());
  Object.defineProperty(newToString, "name", toStringName);
  Object.defineProperty(to, "toString", { ...toStringDescriptor, value: newToString });
};
function mimicFunction(to, from, { ignoreNonConfigurable = false } = {}) {
  const { name } = to;
  for (const property of Reflect.ownKeys(from)) {
    copyProperty(to, from, property, ignoreNonConfigurable);
  }
  changePrototype(to, from);
  changeToString(to, from, name);
  return to;
}

// node_modules/p-memoize/dist/index.js
var cacheStore = new WeakMap;
function pMemoize(fn, { cacheKey = ([firstArgument]) => firstArgument, cache = new Map } = {}) {
  const promiseCache = new Map;
  const memoized = function(...arguments_) {
    const key = cacheKey(arguments_);
    if (promiseCache.has(key)) {
      return promiseCache.get(key);
    }
    const promise = (async () => {
      try {
        if (cache && await cache.has(key)) {
          return await cache.get(key);
        }
        const promise2 = fn.apply(this, arguments_);
        const result = await promise2;
        try {
          return result;
        } finally {
          if (cache) {
            await cache.set(key, result);
          }
        }
      } finally {
        promiseCache.delete(key);
      }
    })();
    promiseCache.set(key, promise);
    return promise;
  };
  mimicFunction(memoized, fn, {
    ignoreNonConfigurable: true
  });
  cacheStore.set(memoized, cache);
  return memoized;
}

// src/http/index.ts
var CACHE_TIME = 60000;
var BASE_URL = "https://www.faceit.com/api";
var playerMatchResults = {};
var activeFetches = {};
var getPlayerMatches = (game, playerId, to) => fetchAPIMemoized(`/stats/v1/stats/time/users/${playerId}/games/${game}?to=${to}`);
var getPlayerByNickname = (nickname) => fetchAPIMemoized(`/users/v1/nicknames/${nickname}`);
var fetchAllMatches = async (game, playerId, matchLimit = 6000, recursionLimit = 300, recursionLevel = 0, to = Date.now()) => {
  if (playerMatchResults[playerId]?.fetched) {
    return playerMatchResults[playerId].matches;
  }
  if (activeFetches[playerId]) {
    return activeFetches[playerId];
  }
  if (!playerMatchResults[playerId]) {
    playerMatchResults[playerId] = { matches: [], fetched: false };
  }
  const matchResult = playerMatchResults[playerId];
  const runFetch = async (currentTo, currentLevel) => {
    if (currentLevel >= recursionLimit || matchResult.matches.length >= matchLimit) {
      matchResult.fetched = true;
      return matchResult.matches;
    }
    try {
      const matches = await getPlayerMatches(game, playerId, currentTo);
      if (Array.isArray(matches) && matches.length > 0) {
        const matchIds = new Set(matchResult.matches.map(getMatchId).filter(Boolean));
        const filteredMatches = matches.filter((match) => {
          const id = getMatchId(match);
          if (!match || !id || matchIds.has(id))
            return false;
          matchIds.add(id);
          return true;
        });
        matchResult.matches = matchResult.matches.concat(filteredMatches);
        const lastMatchDate = matches[matches.length - 1]?.date;
        if (!lastMatchDate || filteredMatches.length === 0) {
          matchResult.fetched = true;
          return matchResult.matches;
        }
        return runFetch(lastMatchDate, currentLevel + 1);
      } else {
        matchResult.fetched = true;
        return matchResult.matches;
      }
    } catch (error) {
      console.error(`Error in runFetch for ${playerId}:`, error);
      return matchResult.matches;
    }
  };
  activeFetches[playerId] = runFetch(to, recursionLevel);
  try {
    return await activeFetches[playerId];
  } finally {
    delete activeFetches[playerId];
  }
};
var fetchAPI = async (path) => {
  if (typeof path !== "string")
    return null;
  try {
    const res = await fetch(`${BASE_URL}${path}`, { credentials: "include" });
    if (!res.ok)
      return null;
    const json = await res.json();
    const { result, code, payload } = json ?? {};
    if (result && String(result).toUpperCase() !== "OK" || code && String(code).toUpperCase() !== "OPERATION-OK") {
      return null;
    }
    return payload ?? json;
  } catch (err) {
    console.error("Error fetching API:", err);
    return null;
  }
};
var fetchAPIMemoized = pMemoize(fetchAPI, {
  maxAge: CACHE_TIME
});

// src/content.ts
var BAN_KEYWORDS = [
  "banned",
  "gesperrt",
  "banido",
  "baneado",
  "bloqueado",
  "banni",
  "bannato",
  "bannata",
  "bannito",
  "zbanowany",
  "zablokowany",
  "yasakland\u0131",
  "\u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D",
  "\u0437\u0430\u0431\u0430\u043D\u0435\u043D"
];
var style = document.createElement("style");
style.textContent = `
  @keyframes checkmate-spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  .checkmate-spinner {
    display: inline-block;
    width: 12px;
    height: 12px;
    border: 2px solid rgba(255,255,255,0.3);
    border-radius: 50%;
    border-top-color: #fff;
    animation: checkmate-spin 1s ease-in-out infinite;
    margin-right: 8px;
    vertical-align: middle;
  }
`;
document.head.appendChild(style);
var checkPlayerMatches = async (id) => {
  try {
    if (!id)
      return null;
    return await fetchAllMatches("cs2", id);
  } catch (error) {
    return null;
  }
};
var checkAndCompareMatches = async (bannedUserId, nickName) => {
  try {
    let auth = getAuthInfo();
    if (!auth.id) {
      const me = await fetch("https://www.faceit.com/api/users/v1/sessions/me", {
        credentials: "include"
      }).then((r) => r.ok ? r.json() : null).catch(() => null);
      if (me?.payload?.id)
        auth.id = me.payload.id;
    }
    if (!auth.id)
      return "ERROR";
    const currentPlayerMatches = await checkPlayerMatches(auth.id);
    if (!currentPlayerMatches)
      return "ERROR";
    const bannedPlayerMatches = await checkPlayerMatches(bannedUserId);
    if (!bannedPlayerMatches)
      return "ERROR";
    return findCommonMatches(currentPlayerMatches, bannedPlayerMatches);
  } catch (error) {
    return "ERROR";
  }
};
var getPlayerByNick = async (nick) => {
  try {
    return await getPlayerByNickname(nick);
  } catch (error) {
    return null;
  }
};
var observer = new MutationObserver(async () => {
  const elements = document.querySelectorAll('[class*="NotificationContainer"]');
  elements.forEach(async (element) => {
    if (!element.hasAttribute("data-processed")) {
      const bodyElement = element.querySelector('[class*="Body"]');
      const fullText = bodyElement?.textContent || element.textContent || "";
      const lowerText = fullText.toLowerCase();
      const isBanned = BAN_KEYWORDS.some((k) => lowerText.includes(k));
      const strongElement = bodyElement?.querySelector("strong") ?? element.querySelector("strong");
      const nickNameFromText = strongElement?.textContent?.trim();
      const profileAnchor = element.closest('a[href*="/players/"]');
      const nickNameFromUrl = profileAnchor?.pathname?.split("/players/")?.[1]?.split("/")?.[0];
      const nickName = nickNameFromUrl || nickNameFromText;
      if (!isBanned || !nickName)
        return;
      element.setAttribute("data-processed", "true");
      const button = document.createElement("button");
      button.innerHTML = '<span class="checkmate-spinner"></span>Searching...';
      button.style.borderRadius = "4px";
      button.style.height = "32px";
      button.style.padding = "8px 16px";
      button.style.border = "none";
      button.style.fontWeight = "bold";
      button.style.color = "white";
      button.style.cursor = "pointer";
      button.style.textTransform = "uppercase";
      button.style.backgroundColor = "rgb(100, 100, 100)";
      button.style.display = "flex";
      button.style.alignItems = "center";
      button.style.justifyContent = "center";
      button.disabled = true;
      button.style.marginTop = "10px";
      button.style.fontSize = "11px";
      button.addEventListener("mouseover", () => {
        if (!button.disabled)
          button.style.backgroundColor = "rgb(255, 120, 60)";
      });
      button.addEventListener("mouseout", () => {
        if (!button.disabled)
          button.style.backgroundColor = "rgb(255, 85, 0)";
      });
      bodyElement?.insertAdjacentElement("beforeend", button);
      try {
        let bannedUser = await getPlayerByNick(nickName);
        if ((!bannedUser || !bannedUser.id) && nickNameFromText && nickNameFromText !== nickName) {
          bannedUser = await getPlayerByNick(nickNameFromText);
        }
        const bannedUserId = bannedUser?.id || bannedUser?.guid || bannedUser?.player_id || bannedUser?.userId;
        if (!bannedUser || !bannedUserId) {
          button.innerHTML = "Player Not Found";
          button.style.backgroundColor = "rgb(60, 60, 60)";
          return;
        }
        const result = await checkAndCompareMatches(bannedUserId, nickName);
        if (result === "ERROR") {
          button.innerHTML = "Auth Error";
          button.style.backgroundColor = "rgb(60, 60, 60)";
        } else {
          const commonMatchId = Array.isArray(result) && result.length > 0 ? getMatchId(result[0]) : null;
          if (commonMatchId) {
            button.innerHTML = "Match Details";
            button.disabled = false;
            button.style.backgroundColor = "rgb(255, 85, 0)";
            button.onclick = () => window.open(`https://www.faceit.com/en/cs2/room/${commonMatchId}`, "_blank");
          } else {
            button.innerHTML = "No Matches Found";
            button.style.backgroundColor = "rgb(60, 60, 60)";
          }
        }
      } catch (error) {
        button.innerHTML = "Check Failed";
        button.style.backgroundColor = "rgb(60, 60, 60)";
      }
    }
  });
});
observer.observe(document.body, { childList: true, subtree: true });
