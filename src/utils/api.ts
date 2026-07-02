import pRetry from "p-retry";

// FACEIT moved its internal API to the same-origin www.faceit.com/api and
// authenticates with cookies, so requests just need credentials included.
const BASE_URL = "https://www.faceit.com/api";

export const faceitAPI = async (
  path: string,
  token: string | undefined = undefined
): Promise<any | null> => {
  try {
    const response = await pRetry(
      () =>
        fetch(`${BASE_URL}${path}`, {
          credentials: "include",
          headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
          },
        }).then((res) => {
          if (res.status === 404) {
            // @ts-ignore
            throw new pRetry.AbortError(res.statusText);
          } else if (!res.ok) {
            throw new Error(res.statusText);
          }
          return res;
        }),
      {
        retries: 3,
      }
    );

    const json = await response.json();
    return json;
  } catch (err) {
    console.error("Error fetching from FACEIT API:", err);
    return null;
  }
};
