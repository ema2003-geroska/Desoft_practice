const host = window.location.hostname; // localhost OR your LAN IP (192.168.x.x)

export const environment = {
  apiUrl: `http://${host}:3000`,
  wsUrl: `http://${host}:3000`,
};