import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import {
  buildPlace, emptyInput, formatRupiah, normalizeUrl, parseBackup, parseBudget,
  addComment, pendingInvites, queryPlaces, reply, setVisited, stats, toInput, validate, type Query,
} from '../src/lib/logic.ts';
import { deletePlace, migrate, selectPlaces, upsertPlace, type Db } from '../src/lib/sql.ts';

const make = (name: string, extra = {}, day = 1) =>
  buildPlace({ ...emptyInput(), name, category_id: 'cafe', ...extra }, name, new Date(2026, 0, day));
const q: Query = { text: '', status: null, category: null, priority: null, sort: 'recent' };
const names = (p: { name: string }[]) => p.map((x) => x.name);

test('validasi form', () => {
  assert.deepEqual(Object.keys(validate(emptyInput())).sort(), ['category_id', 'name']);
  const bad = { ...emptyInput(), name: 'x', category_id: 'cafe', maps_url: 'bukan link', budget: '-5' };
  assert.deepEqual(Object.keys(validate(bad)).sort(), ['budget', 'maps_url']);
});

test('url dan budget', () => {
  assert.equal(normalizeUrl('maps.app.goo.gl/abc'), 'https://maps.app.goo.gl/abc');
  assert.equal(normalizeUrl('javascript:alert(1)'), null);
  assert.equal(normalizeUrl('  '), '');
  assert.equal(parseBudget('Rp 150.000'), 150000);
  assert.equal(parseBudget(''), null);
  assert.ok(Number.isNaN(parseBudget('1,5')));
  assert.equal(formatRupiah(1500000), 'Rp 1.500.000');
});

test('cari, filter, urutkan', () => {
  const list = [
    make('beta', { city: 'Bandung', priority: 'Low' }, 1),
    make('Alpha', { priority: 'High', planned_date: '2026-05-01' }, 2),
    make('Gamma', { category_id: 'nature' }, 3),
  ];
  assert.deepEqual(names(queryPlaces(list, q)), ['Gamma', 'Alpha', 'beta']);
  assert.deepEqual(names(queryPlaces(list, { ...q, sort: 'az' })), ['Alpha', 'beta', 'Gamma']);
  assert.deepEqual(names(queryPlaces(list, { ...q, sort: 'priority' })), ['Alpha', 'Gamma', 'beta']);
  assert.equal(queryPlaces(list, { ...q, sort: 'planned' })[0].name, 'Alpha');
  assert.deepEqual(names(queryPlaces(list, { ...q, text: 'BANDUNG' })), ['beta']);
  assert.deepEqual(names(queryPlaces(list, { ...q, text: 'nature' })), ['Gamma']);
  assert.deepEqual(names(queryPlaces(list, { ...q, priority: 'High' })), ['Alpha']);
});

test('status kunjungan dan edit', () => {
  const visited = setVisited(make('a'), true, new Date(2026, 11, 16));
  assert.equal(visited.visited_date, '2026-12-16');
  assert.deepEqual(stats([visited, make('b')]), { total: 2, visited: 1, want: 1 });
  const edited = buildPlace({ ...toInput(visited), name: 'A2' }, visited.id, new Date(), visited);
  assert.equal(edited.status, 'visited');
  assert.equal(edited.created_at, visited.created_at);
  assert.equal(setVisited(visited, false, new Date()).visited_date, '');
});

test('SQL: simpan, ubah, hapus di SQLite asli', async () => {
  const raw = new DatabaseSync(':memory:');
  const db: Db = {
    execAsync: async (s) => raw.exec(s),
    runAsync: async (s, p) => raw.prepare(s).run(...p),
    getAllAsync: async <T>(s: string) => raw.prepare(s).all() as T[],
  };
  await migrate(db);
  await migrate(db);
  const p = make("Kopi 'Toko'", { budget: '25000' });
  await upsertPlace(db, p);
  await upsertPlace(db, { ...p, name: 'Baru', memories: ['a.jpg'] });
  const rows = await selectPlaces(db);
  assert.deepEqual({ ...rows[0] }, { ...p, name: 'Baru', memories: ['a.jpg'] });
  assert.equal(rows.length, 1);
  await deletePlace(db, p.id);
  assert.equal((await selectPlaces(db)).length, 0);
});

test('backup', () => {
  const p = make('a', { maps_url: 'https://maps.google.com/x' });
  const text = JSON.stringify({ app: 'jalanyuk', version: 1, places: [p], photos: {} });
  assert.deepEqual(parseBackup(text).places, [p]);
  assert.throws(() => parseBackup('halo'));
  assert.throws(() => parseBackup('{"app":"lain"}'));
});

test('SQLite lama tanpa kolom memories ikut diperbarui', async () => {
  const raw = new DatabaseSync(':memory:');
  const db: Db = {
    execAsync: async (s) => raw.exec(s),
    runAsync: async (s, p) => raw.prepare(s).run(...p),
    getAllAsync: async <T>(s: string) => raw.prepare(s).all() as T[],
  };
  raw.exec(`CREATE TABLE places (id TEXT PRIMARY KEY, name TEXT NOT NULL, category_id TEXT NOT NULL,
    address TEXT, city TEXT, maps_url TEXT, notes TEXT, photo_path TEXT, priority TEXT NOT NULL, status TEXT NOT NULL,
    planned_date TEXT, visited_date TEXT, estimated_budget REAL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`);
  await migrate(db);
  await upsertPlace(db, make('x'));
  assert.deepEqual((await selectPlaces(db))[0].memories, []);
});

test('ajakan: jawab, ganti jawaban, daftar ajakan baru', () => {
  const p = make('Pantai', { invite_on: true, invite_from: 'Dina', invite_message: 'Yuk!' });
  assert.deepEqual(p.invite, { message: 'Yuk!', from: 'Dina', replies: {}, comments: [] });
  assert.deepEqual(pendingInvites([p], 'dina'), []); // ajakan sendiri
  assert.equal(pendingInvites([p], 'Rafi').length, 1);
  const yes = reply(p, 'Rafi', 'yes', new Date());
  assert.equal(pendingInvites([yes], 'rafi').length, 0);
  const later = reply(yes, 'rafi', 'later', new Date()); // huruf beda = orang yang sama
  assert.deepEqual(later.invite!.replies, { rafi: 'later' });
  const edited = buildPlace({ ...toInput(later), invite_message: 'Besok?' }, later.id, new Date(), later);
  assert.deepEqual(edited.invite!.replies, { rafi: 'later' }); // edit tidak menghapus jawaban
  assert.equal(buildPlace({ ...toInput(edited), invite_on: false }, edited.id, new Date(), edited).invite, null);
  assert.deepEqual(validate({ ...emptyInput(), name: 'x', category_id: 'cafe', invite_on: true }), { invite_from: 'Isi namamu dulu ya.' });
});

test('ajakan: balasan pesan', () => {
  const p = make('Pantai', { invite_on: true, invite_from: 'Dina' });
  const a = addComment(p, 'Rafi', '  Boleh, hari apa?  ', 'c1', new Date(2026, 0, 1));
  const b = addComment(a, 'Dina', 'Sabtu!', 'c2', new Date(2026, 0, 2));
  assert.deepEqual(b.invite!.comments.map((c) => `${c.name}:${c.text}`), ['Rafi:Boleh, hari apa?', 'Dina:Sabtu!']);
  assert.equal(addComment(b, 'Rafi', '   ', 'c3', new Date()), b); // kosong diabaikan
  assert.equal(addComment(make('x'), 'Rafi', 'hi', 'c4', new Date()).invite, null); // tanpa ajakan
  const edited = buildPlace({ ...toInput(b), invite_message: 'Baru' }, b.id, new Date(), b);
  assert.equal(edited.invite!.comments.length, 2); // edit tidak menghapus percakapan
});
