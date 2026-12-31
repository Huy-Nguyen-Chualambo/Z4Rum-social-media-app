import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'socket.io';
import type { PrismaClient } from '@prisma/client';
import './testEnv';
import { initSocket } from '../src/socket';

type Row = { id: string; userAId: string; userBId: string; status: string; startedAt: Date };
type Stored = { id: string; sessionId: string; senderId: string; content: string; createdAt: Date };
type Resumed = { session: { id: string; messages: { from: string; content: string }[] } | null };

/** The real socket handlers on an in-memory Socket.IO and database. */
function setup() {
  const sessions: Row[] = [];
  const messages: Stored[] = [];
  const member = (row: Row, where: any) => where.OR.some((side: any) => side.userAId === row.userAId || side.userBId === row.userBId);
  const inSession = (where: any) => messages.filter(m => m.sessionId === where.sessionId).reverse();
  const prisma = {
    user: { findUnique: async ({ where }: any) => ({ id: where.id, username: where.id, gender: 'male' }) },
    matchSession: {
      create: async ({ data }: any) => { const row = { id: `s${sessions.length + 1}`, startedAt: new Date(), ...data }; sessions.push(row); return row; },
      findFirst: async ({ where }: any) => [...sessions].reverse().find(r => (!where.id || r.id === where.id) && (!where.status || r.status === where.status) && member(r, where)) ?? null,
      update: async ({ where, data }: any) => Object.assign(sessions.find(r => r.id === where.id)!, data),
    },
    message: {
      create: async ({ data }: any) => { const row = { id: `m${messages.length + 1}`, createdAt: new Date(), ...data }; messages.push(row); return row; },
      findFirst: async ({ where }: any) => inSession(where)[0] ?? null,
      findMany: async ({ where, take }: any) => inSession(where).slice(0, take),
    },
  };
  const live = new Map<string, any>();
  let connect: (socket: any) => void = () => {};
  const io = {
    use: () => {}, of: () => ({ use: () => {}, on: () => {} }),
    on: (_: string, handler: typeof connect) => { connect = handler; },
    to: (room: string) => {
      const send = (skip?: string) => (event: string, payload: unknown) => { for (const s of live.values()) if (s.rooms.has(room) && !s.rooms.has(skip)) s.emit(event, payload); };
      return { emit: send(), except: (skip: string) => ({ emit: send(skip) }) };
    },
    sockets: { sockets: live },
  };
  initSocket(io as unknown as Server, prisma as unknown as PrismaClient);
  let count = 0;
  const client = (userId: string) => {
    const handlers = new Map<string, (...args: any[]) => unknown>();
    const got: { event: string; payload: any }[] = [];
    const socket = { id: `c${++count}`, userId, rooms: new Set<string>(), join: (room: string) => { socket.rooms.add(room); },
      on: (event: string, handler: (...args: any[]) => unknown) => { handlers.set(event, handler); }, emit: (event: string, payload: unknown) => { got.push({ event, payload }); } };
    live.set(socket.id, socket);
    connect(socket);
    return {
      send: async (event: string, payload?: unknown) => { await handlers.get(event)!(payload); },
      ask: <T>(event: string, payload?: unknown) => new Promise<T>(resolve => { void handlers.get(event)!(payload, resolve); }),
      drop: () => { live.delete(socket.id); handlers.get('disconnect')!(); },
      texts: () => got.filter(g => g.event === 'message:receive').map(g => g.payload.content),
      got,
      found: () => got.filter(g => g.event === 'match:found').length,
    };
  };
  const pair = async () => {
    const a = client('user-an'), b = client('user-binh');
    await a.send('match:join', {});
    await b.send('match:join', {});
    return { a, b, id: sessions.at(-1)!.id };
  };
  return { client, pair, sessions, messages };
}

test('a dropped connection comes back to the chat with what it missed', async () => {
  const { client, pair } = setup();
  const { a, b, id } = await pair();
  b.drop();
  assert.deepEqual(await a.ask('message:send', { sessionId: id, content: 'còn đó không' }), { ok: true });
  const back = client('user-binh');
  const { session } = await back.ask<Resumed>('match:resume', { sessionId: id });
  assert.deepEqual(session?.messages.map(m => [m.from, m.content]), [['stranger', 'còn đó không']]);
  await a.send('message:send', { sessionId: id, content: 'tin mới' });
  assert.deepEqual(back.texts(), ['tin mới'], 'live again without sending first');
});

test('a reload finds the chat without knowing its id, unless it went quiet or ended', async () => {
  const { client, pair, sessions } = setup();
  const { a, id } = await pair();
  assert.equal((await client('user-binh').ask<Resumed>('match:resume')).session?.id, id);
  sessions[0].startedAt = new Date(Date.now() - 60 * 60 * 1000);
  assert.equal((await client('user-binh').ask<Resumed>('match:resume')).session, null, 'an old chat stays closed');
  assert.equal((await client('user-binh').ask<Resumed>('match:resume', { sessionId: id })).session?.id, id, 'a client still in it goes on');
  await a.send('session:end', { sessionId: id });
  assert.equal((await client('user-binh').ask<Resumed>('match:resume', { sessionId: id })).session, null);
});

test('an ended chat does not uncover an older one left open', async () => {
  const { client, pair } = setup();
  await pair();
  const { a, id } = await pair();
  await a.send('session:end', { sessionId: id });
  assert.equal((await client('user-an').ask<Resumed>('match:resume')).session, null);
});

test('nobody can resume or write in a chat that is not theirs', async () => {
  const { client, pair, messages } = setup();
  const { id } = await pair();
  const other = client('c');
  assert.equal((await other.ask<Resumed>('match:resume', { sessionId: id })).session, null);
  assert.deepEqual(await other.ask('message:send', { sessionId: id, content: 'hé lô' }), { ok: false });
  assert.equal(messages.length, 0);
});

test('an old connection closing late does not cancel the new search', async () => {
  const { client, sessions } = setup();
  const old = client('user-an');
  await old.send('match:join', {});
  const fresh = client('user-an');
  await fresh.send('match:join', {});
  assert.equal(sessions.length, 0, 'never matched with yourself');
  old.drop();
  await client('user-binh').send('match:join', {});
  assert.equal(fresh.found(), 1);
});

test('nothing either side receives says who the other is', async () => {
  const { client, pair } = setup();
  const { a, b, id } = await pair();
  await a.send('message:send', { sessionId: id, content: 'chào' });
  await b.send('message:send', { sessionId: id, content: 'hi' });
  const resumed = await client('user-binh').ask<Resumed>('match:resume', { sessionId: id });
  assert.deepEqual(resumed.session?.messages.map(m => m.from), ['stranger', 'user-binh']);
  await a.send('session:end', { sessionId: id });
  assert.deepEqual(a.got.map(g => g.event).filter(e => e !== 'match:queueStatus'), ['match:found', 'message:receive', 'message:receive', 'session:ended'], 'each event once');
  assert.deepEqual(a.got.filter(g => g.event === 'message:receive').map(g => g.payload.from), ['user-an', 'stranger']);
  assert.ok(!JSON.stringify(a.got).includes('user-binh'));
  assert.ok(!JSON.stringify([b.got, resumed]).includes('user-an'));
});
