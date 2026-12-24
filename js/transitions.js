const pageOrder = [/^\/$/, /^\/portfolio$/, /^\/portfolio\/.+/, /^\/resume$/];

function pagePosition(url) {
  const path = new URL(url).pathname.replace(/(\.html|\/)$/, "") || "/";
  return pageOrder.findIndex((page) => page.test(path));
}

addEventListener("pagereveal", (event) => {
  const from = window.navigation?.activation?.from?.url || document.referrer;
  if (!event.viewTransition?.types || !from) return;
  const to = pagePosition(location.href);
  if (to !== -1 && to < pagePosition(from)) event.viewTransition.types.add("down");
});
