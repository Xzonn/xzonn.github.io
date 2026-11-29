export async function initialize(signal: AbortSignal) {
  let url = location.pathname;
  if (url.includes("-To-")) {
    url = url.replace("-To-", "-to-");
  } else if (url.includes("/posts/")) {
    url = url.replace("/posts/", "/study/");
  } else if (/\/(?:ParanormasightChsLocalization|ChokuretsuChsLocalization)\//.test(url)) {
    url = `//7.xzonn.top${url}`;
  }
  if (url !== location.pathname) {
    const response = await fetch(url, { method: "HEAD" });
    if (!signal.aborted && response.status === 200) location.href = url;
  }
}
