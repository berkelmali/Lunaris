/* ==========================================================
   LUNARIS — Firebase Cloud Messaging Service Worker
   (firebase-messaging-sw.js)
   Handles background notifications for Cosmic Twins, Arcana Echo,
   Daily Tarot, and Natal Chart completion alerts.
   ========================================================== */

importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js");

/* Yapılandırma, kaydı yapan sayfadan adres parametresiyle gelir
   (firebase-config.js → register("/firebase-messaging-sw.js?apiKey=…")).
   Anahtar bu dosyaya yazılmaz: depoda sır taraması uyarısı üretiyordu. */
const cfgParams = new URL(self.location.href).searchParams;
const swConfig = {
  apiKey: cfgParams.get("apiKey"),
  authDomain: cfgParams.get("authDomain"),
  projectId: cfgParams.get("projectId"),
  storageBucket: cfgParams.get("storageBucket"),
  messagingSenderId: cfgParams.get("messagingSenderId"),
  appId: cfgParams.get("appId")
};
const configured = !!(swConfig.apiKey && swConfig.projectId && swConfig.messagingSenderId && swConfig.appId);
if (configured) firebase.initializeApp(swConfig);

if (configured) firebase.messaging().onBackgroundMessage((payload) => {
  const notif = payload.notification || {};
  const data = payload.data || {};
  const title = notif.title || "✦ LUNARIS Kozmik Bildirim";
  const options = {
    body: notif.body || "Yeni bir kozmik mesaj belirdi.",
    icon: "/assets/brand/icon-192.png",
    badge: "/assets/brand/icon-192.png",
    data: data,
    tag: data.type || "lunaris-alert"
  };

  self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const urlToOpen = (event.notification.data && event.notification.data.deepLink) || "/";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (let client of windowClients) {
        if (client.url.includes(self.location.origin) && "focus" in client) {
          client.navigate(urlToOpen);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
