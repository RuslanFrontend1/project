const localHosts = new Set(["localhost", "127.0.0.1"]);

window.VV_CONFIG = Object.freeze({
  apiBaseUrl: localHosts.has(window.location.hostname)
    ? ""
    : "https://project-bj2y.onrender.com",
});
