process.env.SESSION_SECRET = 'test-secret-value-for-tests-only';
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://unused';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod; let agent; let app;
const H = { 'X-Requested-With': 'portfolio-admin' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const { createApp } = require('../app');
  const Admin = require('../models/Admin');
  const { seedDefaults } = require('../utils/seedDefaults');
  await seedDefaults();
  await Admin.create({ username: 'owner', email: 'o@example.com', passwordHash: await Admin.hashPassword('correct-horse-battery') });
  app = createApp();
  agent = request.agent(app);
});
after(async () => { await mongoose.disconnect(); await mongod.stop(); });

test('public cannot reach admin endpoints', async () => {
  assert.equal((await request(app).post('/api/projects').set(H).send({ title: 'x', shortDescription: 'y' })).status, 401);
  assert.equal((await request(app).get('/api/projects/admin/all')).status, 401);
  assert.equal((await request(app).put('/api/profile').set(H).send({ name: 'x' })).status, 401);
  assert.equal((await request(app).post('/api/skills').set(H).send({ name: 'x' })).status, 401);
  assert.equal((await request(app).get('/api/messages')).status, 401);
  assert.equal((await request(app).post('/api/uploads')).status, 403); // missing CSRF header
});

test('login rejects bad credentials and accepts good ones', async () => {
  assert.equal((await agent.post('/api/auth/login').set(H).send({ username: 'owner', password: 'nope' })).status, 401);
  const ok = await agent.post('/api/auth/login').set(H).send({ username: 'owner', password: 'correct-horse-battery' });
  assert.equal(ok.status, 200);
  assert.equal((await agent.get('/api/auth/me')).status, 200);
});

test('state-changing request without CSRF header is blocked even when logged in', async () => {
  assert.equal((await agent.post('/api/projects').send({ title: 'A', shortDescription: 'B' })).status, 403);
});

let created;
test('create project: validation, unique slugs, drafts hidden from public', async () => {
  assert.equal((await agent.post('/api/projects').set(H).send({ title: '' })).status, 422);
  assert.equal((await agent.post('/api/projects').set(H).send({ title: 'T', shortDescription: 'S', githubUrl: 'javascript:alert(1)' })).status, 422);
  const a = await agent.post('/api/projects').set(H).send({ title: 'My App', shortDescription: 'Desc <script>x</script>', technologies: ['React', 'React', 'Node.js'], category: 'Full-Stack Development', status: 'Completed' });
  const b = await agent.post('/api/projects').set(H).send({ title: 'My App', shortDescription: 'Second' });
  assert.equal(a.status, 201);
  assert.equal(a.body.data.slug, 'my-app');
  assert.equal(b.body.data.slug, 'my-app-2');
  assert.equal(a.body.data.shortDescription.includes('<script>'), false);
  assert.deepEqual(a.body.data.technologies, ['React', 'Node.js']);
  created = a.body.data;
  const pub = await request(app).get('/api/projects');
  assert.equal(pub.body.data.length, 0); // not published yet
});

test('publish, filter, search, planned/archived visibility', async () => {
  await agent.put(`/api/projects/${created._id}`).set(H).send({ published: true });
  let pub = await request(app).get('/api/projects');
  assert.equal(pub.body.data.length, 1);
  assert.equal((await request(app).get('/api/projects?technology=react')).body.data.length, 1);
  assert.equal((await request(app).get('/api/projects?q=zzz')).body.data.length, 0);
  assert.equal((await request(app).get('/api/projects/my-app')).status, 200);

  await agent.put(`/api/projects/${created._id}`).set(H).send({ status: 'Planned' });
  assert.equal((await request(app).get('/api/projects')).body.data.length, 0);
  assert.equal((await request(app).get('/api/projects/my-app')).status, 404);
  await agent.put('/api/settings').set(H).send({ showPlannedProjects: true });
  assert.equal((await request(app).get('/api/projects')).body.data.length, 1);
  await agent.put(`/api/projects/${created._id}`).set(H).send({ status: 'Completed' });
});

test('regex injection in search does not crash', async () => {
  assert.equal((await request(app).get('/api/projects?q=(((')).status, 200);
});

test('NoSQL operator injection is neutralised', async () => {
  const r = await request(app).post('/api/auth/login').set(H).send({ username: { $gt: '' }, password: { $gt: '' } });
  assert.ok([401, 422].includes(r.status));
});

test('upload accepts real images only and project edit removes orphan files', async () => {
  const bad = await agent.post('/api/uploads').set(H).attach('images', Buffer.from('<?php echo 1;'), { filename: 'x.png', contentType: 'image/png' });
  assert.equal(bad.status, 400);
  const wrongMime = await agent.post('/api/uploads').set(H).attach('images', Buffer.from('hello'), { filename: 'x.txt', contentType: 'text/plain' });
  assert.equal(wrongMime.status, 400);
  const good = await agent.post('/api/uploads').set(H).attach('images', PNG, { filename: 'a.png', contentType: 'image/png' });
  assert.equal(good.status, 201);
  const img = good.body.data[0];
  assert.match(img.url, /^\/uploads\/[a-f0-9]{32}\.png$/);
  assert.equal((await request(app).get(img.url)).status, 200);
  await agent.put(`/api/projects/${created._id}`).set(H).send({ thumbnail: img });
  await agent.put(`/api/projects/${created._id}`).set(H).send({ thumbnail: null });
  assert.equal((await request(app).get(img.url)).status, 404);
});

test('reorder and delete', async () => {
  const list = (await agent.get('/api/projects/admin/all')).body.data;
  const ids = list.map((p) => p._id).reverse();
  assert.equal((await agent.patch('/api/projects/reorder').set(H).send({ ids })).status, 200);
  const after = (await agent.get('/api/projects/admin/all')).body.data.map((p) => p._id);
  assert.deepEqual(after, ids);
  assert.equal((await agent.delete(`/api/projects/${created._id}`).set(H)).status, 200);
  assert.equal((await agent.delete(`/api/projects/${created._id}`).set(H)).status, 404);
  assert.equal((await agent.delete('/api/projects/not-an-id').set(H)).status, 400);
});

test('profile, skills and settings management', async () => {
  const p = await agent.put('/api/profile').set(H).send({ name: 'Ada', socialLinks: { github: 'https://github.com/ada' }, availability: { enabled: true } });
  assert.equal(p.body.data.name, 'Ada');
  assert.equal((await agent.put('/api/profile').set(H).send({ socialLinks: { github: 'javascript:x' } })).status, 422);
  assert.equal((await request(app).get('/api/profile')).body.data.title, 'Full-Stack Web Developer');
  const sk = await agent.post('/api/skills').set(H).send({ name: 'React', category: 'Frontend', level: 'Familiar' });
  assert.equal(sk.status, 201);
  assert.equal((await agent.put(`/api/skills/${sk.body.data._id}`).set(H).send({ level: 'Comfortable' })).body.data.level, 'Comfortable');
  assert.equal((await agent.delete(`/api/skills/${sk.body.data._id}`).set(H)).status, 200);
  const stats = await agent.get('/api/stats');
  assert.equal(stats.status, 200);
});

test('contact form: validation, honeypot, timing, storage, inbox', async () => {
  const valid = { name: 'Bob', email: 'bob@example.com', subject: 'Hello there', message: 'This is a real message.', startedAt: Date.now() - 5000 };
  assert.equal((await request(app).post('/api/contact').send({ ...valid, email: 'bad' })).status, 422);
  assert.equal((await request(app).post('/api/contact').send({ ...valid, startedAt: Date.now() })).status, 400);
  const Message = require('../models/Message');
  const before = await Message.countDocuments();
  assert.equal((await request(app).post('/api/contact').send({ ...valid, website: 'http://spam' })).status, 201);
  assert.equal(await Message.countDocuments(), before); // honeypot stores nothing
  const res = await request(app).post('/api/contact').send(valid);
  assert.equal(res.status, 201);
  assert.equal(await Message.countDocuments(), before + 1);
  const inbox = await agent.get('/api/messages');
  assert.equal(inbox.body.data[0].subject, 'Hello there');
  assert.equal((await agent.patch(`/api/messages/${inbox.body.data[0]._id}`).set(H).send({ read: true })).body.data.read, true);
});

test('logout ends the session', async () => {
  assert.equal((await agent.post('/api/auth/logout').set(H)).status, 200);
  assert.equal((await agent.get('/api/auth/me')).status, 401);
});

test('unknown API route returns JSON 404', async () => {
  const r = await request(app).get('/api/nope');
  assert.equal(r.status, 404);
  assert.equal(r.body.success, false);
});
