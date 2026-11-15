(function (C) {
  'use strict';
  var urls = [C.page, C.logo];
  self.addEventListener('install', function (e) {
    self.skipWaiting();
    e.waitUntil(caches.open(C.cache).then(function (c) {
      return Promise.all(urls.map(function (u) { return c.add(u).catch(function () {}); }));
    }));
  });
  self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== C.cache && k.indexOf('twa-offline-') === 0; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
  });
  self.addEventListener('fetch', function (e) {
    var nav = e.request.mode === 'navigate';
    if (!nav && urls.indexOf(e.request.url) < 0 && urls.indexOf(new URL(e.request.url).pathname) < 0) return;
    e.respondWith(fetch(e.request).catch(function () {
      return caches.match(nav ? C.page : e.request).then(function (r) { return r || Response.error(); });
    }));
  });
})(self.__TWA_OFFLINE__);
