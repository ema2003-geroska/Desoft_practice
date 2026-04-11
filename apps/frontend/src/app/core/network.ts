export function getBestBaseUrl() {
  const protocol = window.location.protocol;
  const host = window.location.hostname;
  const port = window.location.port;

  if (port) {
    return `${protocol}//${host}:${port}`;
  }

  return `${protocol}//${host}`;
}