import lists from "../paginacia.json" with { type: "json" };

// A bookmarked Webnode query must serve the same list even with JavaScript disabled.
export function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const list = lists[url.pathname];
  const value = list && url.searchParams.get(list.key);
  if (!value || !list.offsets.includes(Number(value)) || String(Number(value)) !== value) return next();
  url.pathname += list.key + "/" + value + "/";
  url.search = "";
  return env.ASSETS.fetch(new Request(url, request));
}
