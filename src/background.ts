import browser from "webextension-polyfill";
import { faceitAPI } from "./utils/api";

// Resolve the logged-in user from the same-origin session endpoint. Cookies
// (sent via credentials) authenticate the request — no token needed.
const getCurrentUser = async (): Promise<{ token: string | null; id: string | null }> => {
  try {
    const me = await faceitAPI("/users/v1/sessions/me");
    return { token: null, id: me?.payload?.id || null };
  } catch {
    return { token: null, id: null };
  }
};

// @ts-ignore
browser.runtime.onMessage.addListener((message: any, _, sendResponse) => {
  if (!message) return false;

  if (message.type === "getAuth") {
    getCurrentUser().then(sendResponse).catch(() => sendResponse({ token: null, id: null }));
    return true;
  }

  const { path } = message;

  faceitAPI(path)
    .then((res) => sendResponse(res))
    .catch((err) => {
      console.error(err);
      sendResponse(null);
    });

  return true;
});
