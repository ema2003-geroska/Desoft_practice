export function getBestBaseUrl(): string {
  const protocol = window.location.protocol; // http:
  const host = window.location.hostname;     // localhost OR 192.168...
  return `${protocol}//${host}:4200`;
}
