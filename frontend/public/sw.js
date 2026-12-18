/* ==========================================
   FACTORIALCUBE SERVICE WORKER
   Client Notifications
========================================== */

const DEFAULT_URL = "/client/dashboard";
const APP_ICON = "/Factorialcube-logo.png";

// ==========================================
// INSTALL
// ==========================================

self.addEventListener("install", (event) => {
   event.waitUntil(self.skipWaiting());
});

// ==========================================
// ACTIVATE
// ==========================================

self.addEventListener("activate", (event) => {
   event.waitUntil(self.clients.claim());
});

// ==========================================
// SAFE URL HELPER
// ==========================================

function getSafeUrl(requestedUrl) {
   try {
      const url = new URL(
         requestedUrl || DEFAULT_URL,
         self.location.origin
      );

      // Only allow URLs belonging to FactorialCube.
      if (url.origin !== self.location.origin) {
         return new URL(DEFAULT_URL, self.location.origin).href;
      }

      return url.href;
   } catch {
      return new URL(DEFAULT_URL, self.location.origin).href;
   }
}

// ==========================================
// SHOW PUSH NOTIFICATION
// ==========================================

self.addEventListener("push", (event) => {
   let payload = {};

   try {
      if (event.data) {
         payload = event.data.json();
      }
   } catch {
      payload = {
         body: event.data
            ? event.data.text()
            : "You have a new update.",
      };
   }

   const title =
      typeof payload.title === "string" && payload.title.trim()
         ? payload.title.trim()
         : "FactorialCube";

   const body =
      typeof payload.body === "string" && payload.body.trim()
         ? payload.body.trim()
         : "You have a new update in your client workspace.";

   const targetUrl = getSafeUrl(payload.url);

   const options = {
      body,

      icon: APP_ICON,
      badge: APP_ICON,

      tag:
         typeof payload.tag === "string"
            ? payload.tag
            : "factorialcube-client-update",

      data: {
         url: targetUrl,
      },

      vibrate: [200, 100, 200],

      timestamp: Date.now(),
   };

   event.waitUntil(
      self.registration.showNotification(title, options)
   );
});

// ==========================================
// NOTIFICATION CLICK
// ==========================================

self.addEventListener("notificationclick", (event) => {
   event.notification.close();

   const targetUrl = getSafeUrl(
      event.notification.data?.url
   );

   event.waitUntil(
      self.clients
         .matchAll({
            type: "window",
            includeUncontrolled: true,
         })
         .then(async (clientList) => {
            // Reuse an already-open FactorialCube tab.
            for (const client of clientList) {
               if (
                  client.url.startsWith(self.location.origin) &&
                  "focus" in client
               ) {
                  if ("navigate" in client) {
                     await client.navigate(targetUrl);
                  }

                  return client.focus();
               }
            }

            // Open the dashboard in a new tab.
            return self.clients.openWindow(targetUrl);
         })
   );
});

// ==========================================
// NOTIFICATION CLOSED
// ==========================================

self.addEventListener("notificationclose", () => {
   // Notification was dismissed by the user.
});

// ==========================================
// SERVICE WORKER MESSAGE
// ==========================================

self.addEventListener("message", (event) => {
   if (event.data?.type === "SKIP_WAITING") {
      self.skipWaiting();
   }
});