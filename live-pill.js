/* AGRi live online pill: anonymous Supabase Realtime presence count only.
   No name, account, IP or personal data is sent or shown. Always visible:
   real live count from 1 visitor, "Live" fallback if connection fails. */
(function () {
  var pill = document.getElementById('livePill');
  var text = document.getElementById('livePillText');
  if (!pill || !text) return;
  /* Premium compact glass pill (smaller, refined) */
  pill.style.cssText = 'display:inline-flex;align-items:center;gap:4px;margin-left:6px;padding:2px 7px 2px 6px;border-radius:999px;background:linear-gradient(135deg,rgba(6,40,29,.82),rgba(15,107,79,.72));-webkit-backdrop-filter:blur(8px) saturate(1.4);backdrop-filter:blur(8px) saturate(1.4);border:1px solid rgba(245,197,66,.55);color:#fff;font-family:"Hind Siliguri","Anek Bangla",sans-serif;font-weight:600;font-size:9.5px;line-height:1.35;letter-spacing:.02em;white-space:nowrap;box-shadow:0 1px 6px rgba(6,40,29,.28),inset 0 1px 0 rgba(255,255,255,.22);vertical-align:middle';
  var dot = pill.querySelector('span');
  if (dot && dot !== text) dot.style.cssText = 'width:5px;height:5px;flex:none;border-radius:50%;background:#7dffc4;box-shadow:0 0 0 0 rgba(125,255,196,.65);animation:livePulse 1.8s infinite';
  text.style.cssText = 'opacity:.96';
  var bn = function (n) { return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }); };
  var showLive = function () { text.textContent = 'Live'; pill.hidden = false; };
  var show = function (n) {
    if (n >= 1) { text.textContent = bn(n) + ' জন এখন পড়ছে'; pill.hidden = false; }
    else { showLive(); }
  };
  showLive();
  if (navigator.doNotTrack === '1') return;
  var cfg = window.AGRI_CFG;
  if (!cfg || !cfg.url || !cfg.key) return;
  try {
    var host = cfg.url.replace(/^https?:\/\//, '');
    var ws = new WebSocket('wss://' + host + '/realtime/v1/websocket?apikey=' + encodeURIComponent(cfg.key) + '&vsn=1.0.0');
    var topic = 'realtime:agri-live-presence';
    var key = 'anon-' + Math.random().toString(36).slice(2, 10);
    var presences = {};
    var ref = 0;
    var send = function (event, payload) {
      ws.send(JSON.stringify({ topic: topic, event: event, payload: payload || {}, ref: String(++ref) }));
    };
    ws.onopen = function () {
      send('phx_join', { config: { broadcast: { self: false }, presence: { key: key } } });
    };
    ws.onmessage = function (ev) {
      var msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.event === 'phx_reply' && msg.payload && msg.payload.status === 'ok' && !ws._tracked) {
        ws._tracked = true;
        send('presence', { event: 'track', payload: { online_at: new Date().toISOString() } });
      }
      if (msg.event === 'presence_state') {
        presences = msg.payload || {};
        show(Object.keys(presences).length);
      }
      if (msg.event === 'presence_diff' && msg.payload) {
        var joins = msg.payload.joins || {}, leaves = msg.payload.leaves || {};
        Object.keys(joins).forEach(function (k) { presences[k] = joins[k]; });
        Object.keys(leaves).forEach(function (k) { delete presences[k]; });
        show(Object.keys(presences).length);
      }
    };
    ws.onerror = showLive;
    ws.onclose = showLive;
    setInterval(function () {
      if (ws.readyState === 1) ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }));
    }, 25000);
    window.addEventListener('pagehide', function () { try { ws.close(); } catch (e) {} });
  } catch (e) { showLive(); }
})();
