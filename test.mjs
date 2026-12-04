// Self-check for lib.js: node test.mjs
import assert from 'node:assert/strict';
import { DEFAULTS, outline, clean, encode, decode, kickRoomId, twitchEvent, kickEvent, badgeMap, emoteMap, applyEmotes, kickConfig, kickUrl, KICK_DEFAULT, kickSubBadges, kickSubBadge } from './lib.js';

// kick key: taken from Kick's answer, and a broken kick.json falls back to the built-in key
const answer = { data: { connections: [{ provider: 'centrifugo', credentials: { url: 'wss://x' } }, { provider: 'pusher', credentials: { app_key: 'abcdef0123456789abcd', cluster: 'eu' } }] } };
assert.deepEqual(kickConfig(answer), { key: 'abcdef0123456789abcd', cluster: 'eu' });
assert.equal(kickConfig({ data: { connections: [{ provider: 'pusher', credentials: { app_key: 'x/../y', cluster: 'eu' } }] } }), null);
assert.equal(kickConfig({ message: 'error' }), null);
assert.equal(kickUrl({ key: 'abcdef0123456789abcd', cluster: 'eu', checked: '2026-12-05' }), 'wss://ws-eu.pusher.com/app/abcdef0123456789abcd?protocol=7&client=js&version=8.4.0&flash=false');
for (const bad of [null, {}, { key: 'evil.example/x', cluster: 'us2' }]) assert.equal(kickUrl(bad), kickUrl(KICK_DEFAULT));

// kick subscriber badges: highest tier reached, bad entries dropped, months carried on the message badge
const tiers = kickSubBadges({ subscriber_badges: [
  { months: 6, badge_image: { src: 'https://files.kick.com/b/6' } },
  { months: 1, badge_image: { src: 'https://files.kick.com/b/1' } },
  { months: 3, badge_image: { src: 'javascript:alert(1)' } },
  { badge_image: {} },
] });
assert.deepEqual(tiers.map((t) => t.months), [1, 6]);
assert.equal(kickSubBadge(tiers, 0), undefined);
assert.equal(kickSubBadge(tiers, 5), 'https://files.kick.com/b/1');
assert.equal(kickSubBadge(tiers, 16), 'https://files.kick.com/b/6');
assert.deepEqual(kickSubBadges({ message: 'not found' }), []);
assert.deepEqual(kickEvent(JSON.stringify({ event: 'App\\Events\\ChatMessageEvent', data: JSON.stringify({
  id: 'm2', content: 'hi', sender: { id: 1, username: 'a', identity: { color: '', badges: [{ type: 'subscriber', count: 16 }, { type: 'founder' }, { type: 'vip' }] } },
}) })).msg.badges, [{ kind: 'sub', months: 16 }, { kind: 'vip' }]);
assert.equal(clean('bubble', 'tail'), 'tail');
assert.equal(clean('bubble', 'nope'), 'box');

// third-party emotes: 7TV wins over BTTV when listed later, bad ids are dropped, only whole words match
const emotes = emoteMap([
  [{ id: 'b1', code: 'KEKW' }, { id: 'b2', code: 'catJAM' }, { id: '../x', code: 'bad' }],
  [{ id: 's1', name: 'KEKW' }],
  null,
]);
assert.deepEqual([...emotes], [['KEKW', 'https://cdn.7tv.app/emote/s1/2x.webp'], ['catJAM', 'https://cdn.betterttv.net/emote/b2/2x']]);
const native = { emote: 'https://static-cdn.jtvnw.net/emoticons/v2/25/default/dark/2.0', name: 'Kappa' };
assert.deepEqual(applyEmotes([{ text: 'lol KEKW  KEKWait ' }, native, { text: ' catJAM' }], emotes), [
  { text: 'lol ' }, { emote: 'https://cdn.7tv.app/emote/s1/2x.webp', name: 'KEKW' }, { text: '  KEKWait ' },
  native, { text: ' ' }, { emote: 'https://cdn.betterttv.net/emote/b2/2x', name: 'catJAM' },
]);
assert.deepEqual(applyEmotes([{ text: 'constructor toString' }], emotes), [{ text: 'constructor toString' }]);
assert.deepEqual(twitchEvent('@emote-only=0;room-id=71092938 :tmi.twitch.tv ROOMSTATE #xqc'), { type: 'room', id: '71092938' });

// badge images: channel list wins, foreign hosts and failed fetches are dropped
const cdn = 'https://static-cdn.jtvnw.net/badges/v1';
assert.deepEqual([...badgeMap([
  [{ set_id: 'subscriber', versions: [{ id: '0', image_url_2x: `${cdn}/global/2` }] }, { set_id: 'moderator', versions: [{ id: '1', image_url_2x: `${cdn}/mod/2` }] }],
  [{ set_id: 'subscriber', versions: [{ id: '0', image_url_2x: `${cdn}/channel/2` }, { id: '12', image_url_2x: 'https://evil.example/x' }] }],
  undefined,
])], [['subscriber/0', `${cdn}/channel/2`], ['moderator/1', `${cdn}/mod/2`]]);

// settings round trip, only non-defaults reach the link
const link = encode({ ...DEFAULTS, tw: 'https://twitch.tv/Some_Chan', font: 'Open Sans', size: '24', box: '#FF0000', icons: 0 });
assert.equal(link, 'tw=some_chan&font=Open+Sans&size=24&box=%23ff0000&icons=0');
assert.deepEqual(decode('#' + link), { ...DEFAULTS, tw: 'some_chan', font: 'Open Sans', size: 24, box: '#ff0000', icons: 0 });
assert.equal(encode(DEFAULTS), '');

// hostile values fall back or get clamped
assert.deepEqual(decode('#nameOn=1&nameC=%23FF0000&ow=99&oc=red'), { ...DEFAULTS, nameOn: 1, nameC: '#ff0000', ow: 6 });
assert.equal(outline(0, '#000000'), '');
assert.equal(outline(2, '#000000').split(',').length, 16);
assert.ok(outline(2, '#000000').startsWith('2.00px 0.00px 0 #000000,'));
assert.equal(clean('font', 'x;}body{display:none'), 'Inter');
assert.equal(clean('color', 'red;background:url(x)'), '#ffffff');
assert.equal(clean('enter', 'spin;x'), 'up');
assert.equal(clean('exit', 'pop'), 'pop');
assert.equal(clean('width', '400'), 400);
assert.equal(clean('width', '-5'), 0);
assert.equal(clean('gfont', ' Bungee Shade '), 'Bungee Shade');
assert.equal(clean('gfont', 'x";}body{display:none'), '');
assert.equal(clean('bc', '#ABCDEF'), '#abcdef');
assert.equal(clean('bw', '99'), 10);
assert.equal(clean('size', '9999'), 96);
assert.equal(clean('size', ''), 18);
assert.equal(clean('kid', '12abc'), '');
assert.equal(clean('tw', '<script>'), 'script');

// kick chatroom id: bare number, API body, junk
assert.equal(kickRoomId(' 668 '), '668');
assert.equal(kickRoomId('{"id":1,"slug":"x","chatroom":{"chatable_type":"App","id":4242,"channel_id":1}}'), '4242');
assert.equal(kickRoomId('<html>Just a moment...</html>'), '');

// twitch message: badges, emote after a multi-unit emoji
const tw = twitchEvent('@badges=broadcaster/1,subscriber/12;color=#FF7F50;display-name=Ay\\sşe;emotes=25:5-9;id=abc;user-id=42 :ayse!ayse@ayse.tmi.twitch.tv PRIVMSG #chan :😀 hi Kappa !');
assert.deepEqual(tw, {
  type: 'msg',
  msg: {
    platform: 'twitch', id: 'abc', user: '42', name: 'Ay şe', color: '#FF7F50', badges: [{ id: 'broadcaster/1', kind: 'broadcaster' }, { id: 'subscriber/12', kind: 'sub' }],
    parts: [{ text: '😀 hi ' }, { emote: 'https://static-cdn.jtvnw.net/emoticons/v2/25/default/dark/2.0', name: 'Kappa' }, { text: ' !' }],
  },
});
assert.deepEqual(twitchEvent('@display-name=x :x!x@x PRIVMSG #chan :\x01ACTION dances\x01').msg.parts, [{ text: 'dances' }]);
assert.deepEqual(twitchEvent('@badges=__proto__/1,constructor/1;emotes=bad :x!x@x PRIVMSG #chan :a:b').msg, {
  platform: 'twitch', id: '', user: '', name: 'x', color: '', badges: [{ id: '__proto__/1', kind: undefined }, { id: 'constructor/1', kind: undefined }], parts: [{ text: 'a:b' }],
});

// twitch control lines
assert.deepEqual(twitchEvent('PING :tmi.twitch.tv'), { type: 'ping' });
assert.deepEqual(twitchEvent(':justinfan1.tmi.twitch.tv 366 justinfan1 #chan :End of /NAMES list'), { type: 'ready' });
assert.deepEqual(twitchEvent('@ban-duration=600;target-user-id=42 :tmi.twitch.tv CLEARCHAT #chan :ayse'), { type: 'ban', user: '42' });
assert.deepEqual(twitchEvent(':tmi.twitch.tv CLEARCHAT #chan'), { type: 'clear' });
assert.deepEqual(twitchEvent('@login=ayse;target-msg-id=abc :tmi.twitch.tv CLEARMSG #chan :hi'), { type: 'delete', id: 'abc' });
assert.equal(twitchEvent(':tmi.twitch.tv 001 justinfan1 :Welcome, GLHF!'), null);

// kick frames
const frame = (event, data) => JSON.stringify({ event, data: JSON.stringify(data), channel: 'chatrooms.1.v2' });
assert.deepEqual(kickEvent(frame('App\\Events\\ChatMessageEvent', {
  id: 'm1', content: 'gg [emote:37226:KEKW] wp',
  sender: { id: 7, username: 'mehmet', identity: { color: '#53fc18', badges: [{ type: 'moderator' }, { type: 'og' }] } },
})), {
  type: 'msg',
  msg: {
    platform: 'kick', id: 'm1', user: '7', name: 'mehmet', color: '#53fc18', badges: [{ kind: 'mod' }],
    parts: [{ text: 'gg ' }, { emote: 'https://files.kick.com/emotes/37226/fullsize', name: 'KEKW' }, { text: ' wp' }],
  },
});
assert.deepEqual(kickEvent('{"event":"pusher:connection_established","data":"{\\"socket_id\\":\\"1.2\\"}"}'), { type: 'open' });
assert.deepEqual(kickEvent(frame('App\\Events\\MessageDeletedEvent', { id: 'x', message: { id: 'm1' } })), { type: 'delete', id: 'm1' });
assert.deepEqual(kickEvent(frame('App\\Events\\UserBannedEvent', { user: { id: 7, username: 'mehmet' } })), { type: 'ban', user: '7' });
assert.equal(kickEvent('not json'), null);
assert.equal(kickEvent('{"event":"pusher:pong","data":{}}'), null);

console.log('ok');
