// Pure logic shared by index.html, overlay.html and test.mjs.

// Curated Google Fonts that cover Turkish letters; any other font name goes in the `gfont` setting.
export const FONTS = [
  'Inter', 'Roboto', 'Open Sans', 'Lato', 'Poppins', 'Montserrat', 'Nunito', 'Rubik', 'Ubuntu', 'Quicksand', 'Outfit', 'Lexend', 'Kanit', 'Exo 2',
  'Fredoka', 'Baloo 2', 'Comic Neue', 'Oswald', 'Bebas Neue', 'Anton', 'Russo One', 'Rajdhani', 'Chakra Petch', 'Righteous', 'Bangers',
  'Press Start 2P', 'Pixelify Sans', 'VT323', 'Silkscreen', 'Roboto Mono', 'JetBrains Mono', 'system-ui',
];

export const DEFAULTS = {
  tw: '', kick: '', kid: '',
  font: 'Inter', gfont: '', size: 18, color: '#ffffff',
  nameOn: 0, nameC: '#ffffff', ow: 0, oc: '#000000',
  bgOn: 0, bg: '#101014',
  box: '#000000', boxA: 60, radius: 8,
  bubble: 'box', bw: 0, bc: '#ffffff', pad: 5, gap: 5,
  icons: 1, badges: 1,
  fade: 0, max: 30,
  enter: 'up', exit: 'fade',
  width: 0,
  emotes: 0,
};

const CHOICES = { font: FONTS, bubble: ['box', 'wide', 'tail', 'stack', 'line', 'plain'], enter: ['none', 'fade', 'up', 'left', 'right', 'pop'], exit: ['none', 'fade', 'left', 'right', 'pop'] };

const LIMITS = { size: [8, 96], nameOn: [0, 1], ow: [0, 6], boxA: [0, 100], radius: [0, 40], bw: [0, 10], pad: [0, 20], gap: [0, 20], fade: [0, 600], max: [1, 200], width: [0, 3840], bgOn: [0, 1], icons: [0, 1], badges: [0, 1], emotes: [0, 1] };

// Every setting comes from a URL, so each one is validated here.
export function clean(key, value) {
  const v = String(value).trim();
  if (key in LIMITS) {
    const n = Math.round(Number(v));
    const [lo, hi] = LIMITS[key];
    return v !== '' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : DEFAULTS[key];
  }
  if (key in CHOICES) return CHOICES[key].includes(v) ? v : DEFAULTS[key];
  if (key === 'kid') return /^\d+$/.test(v) ? v : '';
  if (key === 'gfont') return /^[A-Za-z0-9 ]{1,40}$/.test(v) ? v : '';
  if (key === 'tw' || key === 'kick') return v.toLowerCase().split('/').pop().replace(/[^a-z0-9_-]/g, '');
  return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : DEFAULTS[key];
}

export function encode(settings) {
  const p = new URLSearchParams();
  for (const k in DEFAULTS) {
    const v = clean(k, settings[k] ?? DEFAULTS[k]);
    if (v !== DEFAULTS[k]) p.set(k, v);
  }
  return p.toString();
}

export function decode(hash) {
  const p = new URLSearchParams(String(hash).replace(/^#/, ''));
  const s = {};
  for (const k in DEFAULTS) s[k] = p.has(k) ? clean(k, p.get(k)) : DEFAULTS[k];
  return s;
}

// Text outline as 16 shadows on a circle; old OBS browsers ignore paint-order, so no text-stroke.
export function outline(width, color) {
  return Array.from({ length: width ? 16 : 0 }, (_, i) => {
    const a = (i * Math.PI) / 8;
    return `${(Math.cos(a) * width).toFixed(2)}px ${(Math.sin(a) * width).toFixed(2)}px 0 ${color}`;
  }).join(',');
}

// Accepts the bare number or the pasted body of kick.com/api/v2/channels/<slug>.
export function kickRoomId(text) {
  const t = String(text).trim();
  if (/^\d+$/.test(t)) return t;
  const m = t.match(/"chatroom"\s*:\s*\{[^{}]*?"id"\s*:\s*(\d+)/);
  return m ? m[1] : '';
}

// Kick's chat runs on Kick's own Pusher key, which Kick rotates; kick.json carries the current one.
export const KICK_DEFAULT = { key: '34bf7a0ff419a2a775b9', cluster: 'us2' };
const validKick = (c) => /^[0-9a-f]{20}$/.test(c?.key) && /^[a-z0-9]{2,5}$/.test(c?.cluster);

// Kick's realtime answer -> { key, cluster } of its Pusher connection, or null.
export function kickConfig(answer) {
  for (const c of Array.isArray(answer?.data?.connections) ? answer.data.connections : []) {
    const found = { key: c?.credentials?.app_key, cluster: c?.credentials?.cluster };
    if (c?.provider === 'pusher' && validKick(found)) return found;
  }
  return null;
}

// { key, cluster } read from kick.json -> WebSocket URL; anything invalid falls back to the built-in key.
export function kickUrl(config) {
  const { key, cluster } = validKick(config) ? config : KICK_DEFAULT;
  return `wss://ws-${cluster}.pusher.com/app/${key}?protocol=7&client=js&version=8.4.0&flash=false`;
}

// Badge kinds the overlay can draw itself when no badge image is known.
const KINDS = new Map([['broadcaster', 'broadcaster'], ['moderator', 'mod'], ['vip', 'vip'], ['subscriber', 'sub'], ['founder', 'sub']]);

// Helix-shaped badge sets (global first, channel last so it wins) -> Map('set/version' -> image URL).
export function badgeMap(lists) {
  const map = new Map();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const set of list) {
      for (const v of Array.isArray(set?.versions) ? set.versions : []) {
        const url = v?.image_url_2x;
        if (typeof url === 'string' && url.startsWith('https://static-cdn.jtvnw.net/')) map.set(`${set.set_id}/${v.id}`, url);
      }
    }
  }
  return map;
}

// 7TV entries carry `name`, BTTV entries carry `code`; later lists win. Ids are checked because they end up in a URL.
export function emoteMap(lists) {
  const map = new Map();
  for (const list of lists) {
    for (const e of Array.isArray(list) ? list : []) {
      if (typeof e?.id !== 'string' || !/^[\w-]+$/.test(e.id)) continue;
      if (typeof e.name === 'string') map.set(e.name, `https://cdn.7tv.app/emote/${e.id}/2x.webp`);
      else if (typeof e.code === 'string') map.set(e.code, `https://cdn.betterttv.net/emote/${e.id}/2x`);
    }
  }
  return map;
}

// Swaps whole words in the text parts for emotes from a name -> URL map.
export function applyEmotes(parts, emotes) {
  if (!emotes.size) return parts;
  const out = [];
  for (const p of parts) {
    if (p.emote) { out.push(p); continue; }
    for (const piece of p.text.split(/(\s+)/)) {
      const url = emotes.get(piece);
      const last = out.at(-1);
      if (url) out.push({ emote: url, name: piece });
      else if (last && !last.emote) last.text += piece;
      else if (piece) out.push({ text: piece });
    }
  }
  return out;
}

const unescapeTag =(s) => s.replace(/\\(.)/g, (_, c) => (c === 's' ? ' ' : c === ':' ? ';' : c === 'r' || c === 'n' ? '' : c));

// One IRC line from Twitch -> { type: 'msg' | 'ban' | 'clear' | 'delete' | 'ping' | 'ready' | 'room' } or null.
export function twitchEvent(line) {
  const m = line.match(/^(?:@(\S+) )?(?::(\S+) )?(\S+)(?: [^:]\S*)*(?: :(.*))?$/);
  if (!m) return null;
  const [, rawTags = '', prefix = '', cmd, trailing = ''] = m;
  const tags = new Map(rawTags.split(';').map((t) => {
    const i = t.indexOf('=');
    return i < 0 ? [t, ''] : [t.slice(0, i), unescapeTag(t.slice(i + 1))];
  }));
  const tag = (k) => tags.get(k) || '';

  if (cmd === 'PING') return { type: 'ping' };
  if (cmd === '366') return { type: 'ready' };
  if (cmd === 'ROOMSTATE') return { type: 'room', id: tag('room-id') };
  if (cmd === 'CLEARCHAT') return tag('target-user-id') ? { type: 'ban', user: tag('target-user-id') } : { type: 'clear' };
  if (cmd === 'CLEARMSG') return { type: 'delete', id: tag('target-msg-id') };
  if (cmd !== 'PRIVMSG') return null;

  // Emote ranges count code points, not UTF-16 units.
  const chars = Array.from(trailing.replace(/^\x01ACTION (.*)\x01$/, '$1'));
  const spans = tag('emotes').split('/').filter(Boolean).flatMap((e) => {
    const [id, ranges = ''] = e.split(':');
    return ranges.split(',').map((r) => {
      const [a, b] = r.split('-').map(Number);
      return { id, a, b };
    });
  }).filter((s) => Number.isInteger(s.a) && Number.isInteger(s.b)).sort((x, y) => x.a - y.a);

  const parts = [];
  let pos = 0;
  for (const { id, a, b } of spans) {
    if (a < pos) continue;
    if (a > pos) parts.push({ text: chars.slice(pos, a).join('') });
    parts.push({ emote: `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(id)}/default/dark/2.0`, name: chars.slice(a, b + 1).join('') });
    pos = b + 1;
  }
  if (pos < chars.length) parts.push({ text: chars.slice(pos).join('') });

  return {
    type: 'msg',
    msg: {
      platform: 'twitch',
      id: tag('id'),
      user: tag('user-id'),
      name: tag('display-name') || prefix.split('!')[0],
      color: tag('color'),
      badges: tag('badges').split(',').filter(Boolean).map((id) => ({ id, kind: KINDS.get(id.split('/')[0]) })),
      parts,
    },
  };
}

// Kick identity badges -> the kinds the overlay draws; a subscriber keeps its month count for the channel's own badge.
function kickBadgeList(badges) {
  const out = new Map();
  for (const b of badges) {
    const kind = KINDS.get(b?.type);
    if (!kind || out.has(kind)) continue;
    out.set(kind, b.type === 'subscriber' ? { kind, months: Number(b.count) || 0 } : { kind });
  }
  return [...out.values()];
}

// Kick channel info -> the channel's subscriber badge images, sorted by months.
export function kickSubBadges(channel) {
  return (Array.isArray(channel?.subscriber_badges) ? channel.subscriber_badges : [])
    .map((b) => ({ months: Number(b?.months), url: b?.badge_image?.src }))
    .filter((b) => Number.isFinite(b.months) && typeof b.url === 'string' && b.url.startsWith('https://'))
    .sort((a, b) => a.months - b.months);
}

// The image a subscriber of `months` months wears: the highest tier reached, if any.
export const kickSubBadge = (list, months) => list.findLast((b) => b.months <= months)?.url;

// One Pusher frame from Kick -> same event shape as twitchEvent, plus { type: 'open' }.
export function kickEvent(frame) {
  let m, d;
  try {
    m = JSON.parse(frame);
    d = (typeof m.data === 'string' ? JSON.parse(m.data) : m.data) || {};
  } catch {
    return null;
  }
  switch (m.event) {
    case 'pusher:connection_established': return { type: 'open' };
    case 'pusher:ping': return { type: 'ping' };
    case 'pusher_internal:subscription_succeeded': return { type: 'ready' };
    case 'App\\Events\\ChatroomClearEvent': return { type: 'clear' };
    case 'App\\Events\\MessageDeletedEvent': return { type: 'delete', id: String(d.message?.id ?? '') };
    case 'App\\Events\\UserBannedEvent': return { type: 'ban', user: String(d.user?.id ?? '') };
    case 'App\\Events\\ChatMessageEvent': break;
    default: return null;
  }

  const content = String(d.content ?? '');
  const parts = [];
  let pos = 0;
  for (const e of content.matchAll(/\[emote:(\d+):([^\]]*)\]/g)) {
    if (e.index > pos) parts.push({ text: content.slice(pos, e.index) });
    parts.push({ emote: `https://files.kick.com/emotes/${e[1]}/fullsize`, name: e[2] });
    pos = e.index + e[0].length;
  }
  if (pos < content.length) parts.push({ text: content.slice(pos) });

  const sender = d.sender || {};
  const badges = Array.isArray(sender.identity?.badges) ? sender.identity.badges : [];
  return {
    type: 'msg',
    msg: {
      platform: 'kick',
      id: String(d.id ?? ''),
      user: String(sender.id ?? ''),
      name: String(sender.username ?? ''),
      color: String(sender.identity?.color ?? ''),
      badges: kickBadgeList(badges),
      parts,
    },
  };
}
