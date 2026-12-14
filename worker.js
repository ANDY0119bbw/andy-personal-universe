/**
 * Andy Personal Universe — Cloudflare Worker Full-Stack API + Static Assets
 * Bindings: ASSETS, DB (D1), MEDIA (KV), ADMIN_PASS_HASH (Secret), SESSION_SECRET (Secret)
 */

const COOKIE_NAME = 'andy_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hmacKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function toBase64Url(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const pad = str.length % 4 ? '='.repeat(4 - (str.length % 4)) : '';
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function signSession(secret) {
  const payload = JSON.stringify({ role: 'admin', exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC });
  const payloadB64 = toBase64Url(new TextEncoder().encode(payload));
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  return `${payloadB64}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifySession(request, env) {
  if (!env.SESSION_SECRET) return false;
  const cookie = request.headers.get('Cookie') || '';
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`));
  if (!match) return false;
  const parts = match[1].split('.');
  if (parts.length !== 2) return false;
  try {
    const key = await hmacKey(env.SESSION_SECRET);
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(parts[1]),
      new TextEncoder().encode(parts[0])
    );
    if (!ok) return false;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0])));
    return payload.role === 'admin' && typeof payload.exp === 'number' && payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

async function verifyPassword(password, env) {
  const row = await env.DB.prepare("SELECT value FROM app_config WHERE key = 'admin_pass_hash'").first();
  const expectedHex = (row && row.value) || env.ADMIN_PASS_HASH;
  if (!expectedHex) return false;
  const actualHex = await sha256Hex(`andy-universe::${password}`);
  const key = await hmacKey(env.SESSION_SECRET || 'fallback');
  const a = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(actualHex));
  const b = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(expectedHex));
  const ua = new Uint8Array(a), ub = new Uint8Array(b);
  if (ua.length !== ub.length) return false;
  let diff = 0;
  for (let i = 0; i < ua.length; i++) diff |= ua[i] ^ ub[i];
  return diff === 0;
}

function sessionCookieHeader(token, maxAge) {
  return `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

function parseTags(raw) {
  if (Array.isArray(raw)) return raw.map(s => String(s).trim()).filter(Boolean).slice(0, 12);
  try {
    const arr = JSON.parse(raw || '[]');
    return Array.isArray(arr) ? arr.map(s => String(s).trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    try {
      const method = request.method;
      const isAdmin = await verifySession(request, env);

      /* ---------- AUTH ---------- */
      if ((pathname === '/api/auth/status' || pathname === '/api/auth/me') && method === 'GET') {
        return json({ authenticated: isAdmin });
      }

      if (pathname === '/api/auth/login' && method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const password = String(body.password || '');
        if (!password) return json({ error: '请输入管理密码' }, 400);
        const ok = await verifyPassword(password, env);
        if (!ok) return json({ error: '密码不正确' }, 401);
        const token = await signSession(env.SESSION_SECRET);
        return json(
          { authenticated: true },
          200,
          { 'Set-Cookie': sessionCookieHeader(token, SESSION_TTL_SEC) }
        );
      }

      if (pathname === '/api/auth/logout' && method === 'POST') {
        return json(
          { authenticated: false },
          200,
          { 'Set-Cookie': sessionCookieHeader('', 0) }
        );
      }

      if ((pathname === '/api/auth/change-password' || pathname === '/api/auth/password') && method === 'POST') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const body = await request.json().catch(() => ({}));
        if (body.currentPassword) {
          const curOk = await verifyPassword(String(body.currentPassword), env);
          if (!curOk) return json({ error: '当前密码不正确' }, 401);
        }
        const nextPw = String(body.newPassword || '').trim();
        if (nextPw.length < 6) return json({ error: '新密码至少需要 6 位字符' }, 400);
        const hash = await sha256Hex(`andy-universe::${nextPw}`);
        await env.DB.prepare(
          "INSERT INTO app_config (key, value) VALUES ('admin_pass_hash', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
        ).bind(hash).run();
        return json({ ok: true });
      }

      /* ---------- JOURNALS ---------- */
      if (pathname === '/api/journals' && method === 'GET') {
        const q = (url.searchParams.get('q') || '').trim();
        const tag = (url.searchParams.get('tag') || '').trim();
        const date = (url.searchParams.get('date') || '').trim();
        const month = (url.searchParams.get('month') || '').trim();
        const year = (url.searchParams.get('year') || '').trim();
        const onlyDrafts = isAdmin && (url.searchParams.get('drafts') === '1' || url.searchParams.get('onlyDrafts') === '1');

        const where = [];
        const binds = [];
        if (!isAdmin) {
          where.push('is_public = 1 AND is_draft = 0');
        } else if (onlyDrafts) {
          where.push('is_draft = 1');
        } else {
          where.push('is_draft = 0');
        }
        if (date) { where.push('entry_date = ?'); binds.push(date); }
        if (month) { where.push("substr(entry_date, 1, 7) = ?"); binds.push(month); }
        if (year) { where.push("substr(entry_date, 1, 4) = ?"); binds.push(year); }
        if (q) {
          const like = `%${q}%`;
          where.push('(title LIKE ? OR body LIKE ? OR today_record LIKE ? OR today_feeling LIKE ? OR today_review LIKE ? OR tomorrow_plan LIKE ? OR tags_json LIKE ?)');
          binds.push(like, like, like, like, like, like, like);
        }

        const sql = `SELECT * FROM journals ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY entry_date DESC, created_at DESC LIMIT 200`;
        const { results: rows } = await env.DB.prepare(sql).bind(...binds).all();

        let filtered = rows || [];
        if (tag) {
          filtered = filtered.filter(r => parseTags(r.tags_json).includes(tag));
        }

        const ids = filtered.map(r => r.id);
        const imagesByJournal = {};
        if (ids.length) {
          const placeholders = ids.map(() => '?').join(',');
          const { results: imgRows } = await env.DB.prepare(
            `SELECT id, journal_id, entry_date, storage_key, caption, sort_order, content_type, created_at FROM journal_images WHERE journal_id IN (${placeholders}) ORDER BY sort_order ASC, created_at ASC`
          ).bind(...ids).all();
          for (const im of (imgRows || [])) {
            if (!imagesByJournal[im.journal_id]) imagesByJournal[im.journal_id] = [];
            imagesByJournal[im.journal_id].push({ ...im, url: `/api/media/${encodeURIComponent(im.storage_key)}` });
          }
        }

        // Compute archive months, years, and tags across visible entries
        const metaSql = isAdmin
          ? 'SELECT entry_date, tags_json FROM journals ORDER BY entry_date DESC'
          : 'SELECT entry_date, tags_json FROM journals WHERE is_public = 1 AND is_draft = 0 ORDER BY entry_date DESC';
        const { results: allMeta } = await env.DB.prepare(metaSql).all();
        const tagSet = new Set();
        const monthSet = new Set();
        const yearSet = new Set();
        for (const m of (allMeta || [])) {
          if (m.entry_date && m.entry_date.length >= 7) {
            monthSet.add(m.entry_date.slice(0, 7));
            yearSet.add(m.entry_date.slice(0, 4));
          }
          for (const t of parseTags(m.tags_json)) tagSet.add(t);
        }

        const entries = filtered.map(r => ({
          ...r,
          tags: parseTags(r.tags_json),
          is_public: Boolean(r.is_public),
          is_draft: Boolean(r.is_draft),
          images: imagesByJournal[r.id] || []
        }));

        return json({
          authenticated: isAdmin,
          entries,
          tags: Array.from(tagSet),
          months: Array.from(monthSet).sort().reverse(),
          years: Array.from(yearSet).sort().reverse()
        });
      }

      if (pathname === '/api/journals' && method === 'POST') {
        if (!isAdmin) return json({ error: '需要管理员登录后才能新建日记' }, 401);
        const body = await request.json().catch(() => ({}));
        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        const entryDate = String(body.entry_date || now.slice(0, 10)).slice(0, 10);
        const tags = parseTags(body.tags);

        await env.DB.prepare(`
          INSERT INTO journals (id, entry_date, title, body, today_record, today_feeling, today_review, tomorrow_plan, tags_json, is_public, is_draft, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          id,
          entryDate,
          String(body.title || ''),
          String(body.body || ''),
          String(body.today_record || ''),
          String(body.today_feeling || ''),
          String(body.today_review || ''),
          String(body.tomorrow_plan || ''),
          JSON.stringify(tags),
          body.is_public ? 1 : 0,
          body.is_draft ? 1 : 0,
          now,
          now
        ).run();

        // Bind any pre-uploaded images if supplied
        const imgs = Array.isArray(body.images) ? body.images : [];
        for (let i = 0; i < imgs.length; i++) {
          const im = imgs[i];
          if (im && im.id) {
            await env.DB.prepare(
              'UPDATE journal_images SET journal_id = ?, entry_date = ?, caption = ?, sort_order = ? WHERE id = ?'
            ).bind(id, entryDate, String(im.caption || ''), i, String(im.id)).run();
          }
        }

        const saved = await env.DB.prepare('SELECT * FROM journals WHERE id = ?').bind(id).first();
        const { results: savedImgs } = await env.DB.prepare(
          'SELECT * FROM journal_images WHERE journal_id = ? ORDER BY sort_order ASC'
        ).bind(id).all();
        return json({
          entry: {
            ...saved,
            tags: parseTags(saved.tags_json),
            is_public: Boolean(saved.is_public),
            is_draft: Boolean(saved.is_draft),
            images: (savedImgs || []).map(im => ({ ...im, url: `/api/media/${encodeURIComponent(im.storage_key)}` }))
          }
        }, 201);
      }

      const journalMatch = pathname.match(/^\/api\/journals\/([^/]+)$/);
      if (journalMatch && method === 'PUT') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const id = decodeURIComponent(journalMatch[1]);
        const existing = await env.DB.prepare('SELECT * FROM journals WHERE id = ?').bind(id).first();
        if (!existing) return json({ error: '日记不存在' }, 404);

        const body = await request.json().catch(() => ({}));
        const now = new Date().toISOString();
        const entryDate = String(body.entry_date || existing.entry_date).slice(0, 10);
        const tags = body.tags !== undefined ? parseTags(body.tags) : parseTags(existing.tags_json);

        await env.DB.prepare(`
          UPDATE journals
          SET entry_date = ?, title = ?, body = ?, today_record = ?, today_feeling = ?, today_review = ?, tomorrow_plan = ?, tags_json = ?, is_public = ?, is_draft = ?, updated_at = ?
          WHERE id = ?
        `).bind(
          entryDate,
          body.title !== undefined ? String(body.title) : existing.title,
          body.body !== undefined ? String(body.body) : existing.body,
          body.today_record !== undefined ? String(body.today_record) : existing.today_record,
          body.today_feeling !== undefined ? String(body.today_feeling) : existing.today_feeling,
          body.today_review !== undefined ? String(body.today_review) : existing.today_review,
          body.tomorrow_plan !== undefined ? String(body.tomorrow_plan) : existing.tomorrow_plan,
          JSON.stringify(tags),
          body.is_public !== undefined ? (body.is_public ? 1 : 0) : existing.is_public,
          body.is_draft !== undefined ? (body.is_draft ? 1 : 0) : existing.is_draft,
          now,
          id
        ).run();

        if (Array.isArray(body.images)) {
          const keepIds = new Set(body.images.map(x => x && x.id).filter(Boolean));
          const { results: curImgs } = await env.DB.prepare('SELECT id, storage_key FROM journal_images WHERE journal_id = ?').bind(id).all();
          for (const ci of (curImgs || [])) {
            if (!keepIds.has(ci.id)) {
              await env.DB.prepare('DELETE FROM journal_images WHERE id = ?').bind(ci.id).run();
              await env.MEDIA.delete(ci.storage_key);
            }
          }
          for (let i = 0; i < body.images.length; i++) {
            const im = body.images[i];
            if (im && im.id) {
              await env.DB.prepare(
                'UPDATE journal_images SET journal_id = ?, entry_date = ?, caption = ?, sort_order = ? WHERE id = ?'
              ).bind(id, entryDate, String(im.caption || ''), i, String(im.id)).run();
            }
          }
        }

        const saved = await env.DB.prepare('SELECT * FROM journals WHERE id = ?').bind(id).first();
        const { results: savedImgs } = await env.DB.prepare(
          'SELECT * FROM journal_images WHERE journal_id = ? ORDER BY sort_order ASC'
        ).bind(id).all();
        return json({
          entry: {
            ...saved,
            tags: parseTags(saved.tags_json),
            is_public: Boolean(saved.is_public),
            is_draft: Boolean(saved.is_draft),
            images: (savedImgs || []).map(im => ({ ...im, url: `/api/media/${encodeURIComponent(im.storage_key)}` }))
          }
        });
      }

      if (journalMatch && method === 'DELETE') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const id = decodeURIComponent(journalMatch[1]);
        const { results: imgs } = await env.DB.prepare('SELECT storage_key FROM journal_images WHERE journal_id = ?').bind(id).all();
        for (const im of (imgs || [])) {
          await env.MEDIA.delete(im.storage_key);
        }
        await env.DB.prepare('DELETE FROM journal_images WHERE journal_id = ?').bind(id).run();
        await env.DB.prepare('DELETE FROM journals WHERE id = ?').bind(id).run();
        return json({ ok: true });
      }

      /* ---------- MEDIA UPLOAD & SERVE ---------- */
      if (pathname === '/api/media/upload' && method === 'POST') {
        if (!isAdmin) return json({ error: '需要管理员登录后才能上传图片' }, 401);
        const form = await request.formData();
        const file = form.get('file');
        if (!file || typeof file === 'string') return json({ error: '未选择图片文件' }, 400);
        if (file.size > 10 * 1024 * 1024) return json({ error: '单张图片请控制在 10MB 以内' }, 413);

        const scope = String(form.get('scope') || 'journal');
        const id = crypto.randomUUID();
        const storageKey = `${scope}/${id}`;
        const contentType = file.type || 'image/jpeg';
        const buf = await file.arrayBuffer();

        await env.MEDIA.put(storageKey, buf, { metadata: { contentType, scope } });
        const now = new Date().toISOString();

        if (scope === 'journal') {
          const journalId = String(form.get('journal_id') || 'pending');
          const entryDate = String(form.get('entry_date') || now.slice(0, 10)).slice(0, 10);
          const caption = String(form.get('caption') || '');
          const sortOrder = Number(form.get('sort_order') || 0);
          await env.DB.prepare(`
            INSERT INTO journal_images (id, journal_id, entry_date, storage_key, caption, sort_order, content_type, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).bind(id, journalId, entryDate, storageKey, caption, sortOrder, contentType, now).run();
          return json({ id, journal_id: journalId, entry_date: entryDate, storage_key: storageKey, caption, sort_order: sortOrder, url: `/api/media/${encodeURIComponent(storageKey)}` }, 201);
        }

        if (scope === 'world') {
          const category = String(form.get('category') || 'Everyday');
          const caption = String(form.get('caption') || '');
          const takenDate = String(form.get('taken_date') || now.slice(0, 10)).slice(0, 10);
          await env.DB.prepare(`
            INSERT INTO world_photos (id, category, storage_key, caption, taken_date, sort_order, created_at)
            VALUES (?, ?, ?, ?, ?, 0, ?)
          `).bind(id, category, storageKey, caption, takenDate, now).run();
          return json({ id, category, storage_key: storageKey, caption, taken_date: takenDate, url: `/api/media/${encodeURIComponent(storageKey)}` }, 201);
        }

        return json({ id, storage_key: storageKey, url: `/api/media/${encodeURIComponent(storageKey)}` }, 201);
      }

      const mediaMatch = pathname.match(/^\/api\/media\/(.+)$/);
      if (mediaMatch && method === 'GET') {
        const storageKey = decodeURIComponent(mediaMatch[1]);
        // Enforce privacy on journal images
        if (storageKey.startsWith('journal/') && !isAdmin) {
          const row = await env.DB.prepare(`
            SELECT j.is_public, j.is_draft
            FROM journal_images ji
            JOIN journals j ON j.id = ji.journal_id
            WHERE ji.storage_key = ?
          `).bind(storageKey).first();
          if (!row || !row.is_public || row.is_draft) {
            return new Response('Unauthorized', { status: 401 });
          }
        }
        const { value, metadata } = await env.MEDIA.getWithMetadata(storageKey, { type: 'arrayBuffer' });
        if (!value) return new Response('Not Found', { status: 404 });
        return new Response(value, {
          headers: {
            'Content-Type': (metadata && metadata.contentType) || 'image/jpeg',
            'Cache-Control': storageKey.startsWith('journal/') ? 'private, max-age=3600' : 'public, max-age=86400'
          }
        });
      }

      /* ---------- DAILY MOMENTS ---------- */
      if (pathname === '/api/moments' && method === 'GET') {
        const month = (url.searchParams.get('month') || '').trim();
        const conds = [];
        const binds = [];
        if (!isAdmin) conds.push('j.is_public = 1 AND j.is_draft = 0');
        if (month) { conds.push("substr(ji.entry_date, 1, 7) = ?"); binds.push(month); }
        const sql = `
          SELECT ji.id, ji.journal_id, ji.entry_date, ji.storage_key, ji.caption, j.title AS journal_title, j.is_public
          FROM journal_images ji
          JOIN journals j ON j.id = ji.journal_id
          ${conds.length ? 'WHERE ' + conds.join(' AND ') : ''}
          ORDER BY ji.entry_date DESC, ji.sort_order ASC, ji.created_at DESC
          LIMIT 200
        `;
        const { results: rows } = await env.DB.prepare(sql).bind(...binds).all();
        const monthSql = isAdmin
          ? 'SELECT DISTINCT substr(entry_date, 1, 7) AS m FROM journal_images WHERE journal_id != "pending" ORDER BY m DESC'
          : 'SELECT DISTINCT substr(ji.entry_date, 1, 7) AS m FROM journal_images ji JOIN journals j ON j.id = ji.journal_id WHERE j.is_public = 1 AND j.is_draft = 0 ORDER BY m DESC';
        const { results: mRows } = await env.DB.prepare(monthSql).all();
        return json({
          moments: (rows || []).map(r => ({ ...r, is_public: Boolean(r.is_public), url: `/api/media/${encodeURIComponent(r.storage_key)}` })),
          months: (mRows || []).map(r => r.m).filter(Boolean)
        });
      }

      /* ---------- SITE CONTENT (CMS: Hero / About / Journey / Contact) ---------- */
      if (pathname === '/api/content' && method === 'GET') {
        const { results: rows } = await env.DB.prepare('SELECT key, value_json, updated_at FROM site_content').all();
        const content = {};
        for (const r of (rows || [])) {
          try { content[r.key] = JSON.parse(r.value_json); } catch { content[r.key] = null; }
        }
        return json({ content });
      }

      const contentMatch = pathname.match(/^\/api\/content\/([a-z0-9_-]+)$/);
      if (contentMatch && method === 'PUT') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const key = contentMatch[1];
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') return json({ error: '无效内容格式' }, 400);
        const now = new Date().toISOString();
        await env.DB.prepare(
          'INSERT INTO site_content (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at'
        ).bind(key, JSON.stringify(body), now).run();
        return json({ ok: true, key, updated_at: now });
      }

      /* ---------- DAILY ENGLISH NOTES WALL ---------- */
      if (pathname === '/api/english' && method === 'GET') {
        const date = (url.searchParams.get('date') || '').trim();
        const q = (url.searchParams.get('q') || '').trim();
        const onlyDrafts = isAdmin && url.searchParams.get('drafts') === '1';
        const where = [];
        const binds = [];
        if (!isAdmin) {
          where.push('is_public = 1 AND is_draft = 0');
        } else if (onlyDrafts) {
          where.push('is_draft = 1');
        } else {
          where.push('is_draft = 0');
        }
        if (date) { where.push('note_date = ?'); binds.push(date); }
        if (q) {
          const like = `%${q}%`;
          where.push('(title LIKE ? OR content LIKE ?)');
          binds.push(like, like);
        }
        const sql = `SELECT * FROM english_notes ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY sort_order ASC, note_date DESC, created_at DESC LIMIT 200`;
        const { results: rows } = await env.DB.prepare(sql).bind(...binds).all();
        return json({
          authenticated: isAdmin,
          notes: (rows || []).map(r => ({
            ...r,
            image_url: r.image_key ? `/api/media/${encodeURIComponent(r.image_key)}` : '',
            is_public: Boolean(r.is_public),
            is_draft: Boolean(r.is_draft)
          }))
        });
      }

      if (pathname === '/api/english' && method === 'POST') {
        if (!isAdmin) return json({ error: '需要管理员登录后才能保存英语便签' }, 401);
        const b = await request.json().catch(() => ({}));
        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        const noteDate = String(b.note_date || now.slice(0, 10)).slice(0, 10);
        const paperStyle = Number.isFinite(Number(b.paper_style)) ? Number(b.paper_style) : Math.floor(Math.random() * 4);
        await env.DB.prepare(`
          INSERT INTO english_notes (id, note_date, title, content, paper_style, image_key, sort_order, is_public, is_draft, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          id, noteDate, String(b.title || ''), String(b.content || ''),
          paperStyle, String(b.image_key || ''), Number(b.sort_order || 0),
          b.is_public ? 1 : 0, b.is_draft ? 1 : 0, now, now
        ).run();
        const saved = await env.DB.prepare('SELECT * FROM english_notes WHERE id = ?').bind(id).first();
        return json({ note: { ...saved, image_url: saved.image_key ? `/api/media/${encodeURIComponent(saved.image_key)}` : '', is_public: Boolean(saved.is_public), is_draft: Boolean(saved.is_draft) } }, 201);
      }

      const engMatch = pathname.match(/^\/api\/english\/([^/]+)$/);
      if (engMatch && method === 'PUT') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const id = decodeURIComponent(engMatch[1]);
        const existing = await env.DB.prepare('SELECT * FROM english_notes WHERE id = ?').bind(id).first();
        if (!existing) return json({ error: '便签不存在' }, 404);
        const b = await request.json().catch(() => ({}));
        const now = new Date().toISOString();
        await env.DB.prepare(`
          UPDATE english_notes
          SET note_date=?, title=?, content=?, paper_style=?, image_key=?, sort_order=?, is_public=?, is_draft=?, updated_at=?
          WHERE id = ?
        `).bind(
          String(b.note_date || existing.note_date).slice(0, 10),
          b.title !== undefined ? String(b.title) : existing.title,
          b.content !== undefined ? String(b.content) : existing.content,
          b.paper_style !== undefined ? Number(b.paper_style) : existing.paper_style,
          b.image_key !== undefined ? String(b.image_key) : (existing.image_key || ''),
          b.sort_order !== undefined ? Number(b.sort_order) : (existing.sort_order || 0),
          b.is_public !== undefined ? (b.is_public ? 1 : 0) : existing.is_public,
          b.is_draft !== undefined ? (b.is_draft ? 1 : 0) : existing.is_draft,
          now, id
        ).run();
        const saved = await env.DB.prepare('SELECT * FROM english_notes WHERE id = ?').bind(id).first();
        return json({ note: { ...saved, image_url: saved.image_key ? `/api/media/${encodeURIComponent(saved.image_key)}` : '', is_public: Boolean(saved.is_public), is_draft: Boolean(saved.is_draft) } });
      }

      if (engMatch && method === 'DELETE') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const id = decodeURIComponent(engMatch[1]);
        await env.DB.prepare('DELETE FROM english_notes WHERE id = ?').bind(id).run();
        return json({ ok: true });
      }

      /* ---------- MY WORLD PRIVATE COLLECTION GIFT BOXES ---------- */
      if (pathname === '/api/collections' && method === 'GET') {
        const { results: rows } = await env.DB.prepare('SELECT * FROM collections ORDER BY sort_order ASC, created_at DESC').all();
        return json({
          collections: (rows || []).map(c => ({
            ...c,
            url: c.storage_key ? `/api/media/${encodeURIComponent(c.storage_key)}` : ''
          }))
        });
      }

      if (pathname === '/api/collections' && method === 'POST') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const b = await request.json().catch(() => ({}));
        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        await env.DB.prepare(`
          INSERT INTO collections (id, name, tag, note, storage_key, box_style, sort_order, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          id, String(b.name || '私人收藏'), String(b.tag || ''), String(b.note || ''),
          String(b.storage_key || ''), Number(b.box_style || 0), Number(b.sort_order || 0), now, now
        ).run();
        return json({ id }, 201);
      }

      const colMatch = pathname.match(/^\/api\/collections\/([^/]+)$/);
      if (colMatch && method === 'PUT') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const id = decodeURIComponent(colMatch[1]);
        const b = await request.json().catch(() => ({}));
        const now = new Date().toISOString();
        await env.DB.prepare(`
          UPDATE collections SET name=?, tag=?, note=?, storage_key=?, box_style=?, sort_order=?, updated_at=? WHERE id=?
        `).bind(
          String(b.name || '私人收藏'), String(b.tag || ''), String(b.note || ''),
          String(b.storage_key || ''), Number(b.box_style || 0), Number(b.sort_order || 0), now, id
        ).run();
        return json({ ok: true });
      }

      if (colMatch && method === 'DELETE') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const id = decodeURIComponent(colMatch[1]);
        const row = await env.DB.prepare('SELECT storage_key FROM collections WHERE id = ?').bind(id).first();
        if (row && row.storage_key) await env.MEDIA.delete(row.storage_key);
        await env.DB.prepare('DELETE FROM collections WHERE id = ?').bind(id).run();
        return json({ ok: true });
      }

      /* ---------- MY WORLD PHOTOS & COLLECTIONS ---------- */
      if (pathname.startsWith('/api/world')) {
        try { await env.DB.prepare("ALTER TABLE world_photos ADD COLUMN images_json TEXT DEFAULT '[]'").run(); } catch {}
      }

      if (pathname === '/api/world' && method === 'GET') {
        const cat = (url.searchParams.get('category') || '').trim();
        const sql = cat && cat !== 'All'
          ? 'SELECT * FROM world_photos WHERE category = ? ORDER BY sort_order ASC, taken_date DESC, created_at DESC'
          : 'SELECT * FROM world_photos ORDER BY sort_order ASC, taken_date DESC, created_at DESC';
        const { results: rows } = cat && cat !== 'All'
          ? await env.DB.prepare(sql).bind(cat).all()
          : await env.DB.prepare(sql).all();
        return json({
          photos: (rows || []).map(p => {
            let keys = [];
            try {
              const parsed = JSON.parse(p.images_json || '[]');
              if (Array.isArray(parsed)) keys = parsed.map(k => String(k || '').trim()).filter(Boolean);
            } catch {}
            if (p.storage_key && !keys.includes(p.storage_key)) keys.unshift(p.storage_key);
            const images = keys.map(k => ({ key: k, url: `/api/media/${encodeURIComponent(k)}` }));
            return { ...p, url: images[0]?.url || '', images };
          })
        });
      }

      if (pathname === '/api/world' && method === 'POST') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const b = await request.json().catch(() => ({}));
        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        const rawImgs = Array.isArray(b.images) ? b.images.map(k => String(k || '').trim()).filter(Boolean) : [];
        if (b.storage_key && !rawImgs.includes(String(b.storage_key))) rawImgs.unshift(String(b.storage_key));
        const primaryKey = rawImgs[0] || '';
        await env.DB.prepare(`
          INSERT INTO world_photos (id, category, storage_key, images_json, caption, title, note, taken_date, sort_order, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          id, String(b.category || 'Everyday'), primaryKey, JSON.stringify(rawImgs),
          String(b.caption || ''), String(b.title || ''), String(b.note || ''),
          String(b.taken_date || now.slice(0, 10)).slice(0, 10), Number(b.sort_order || 0), now
        ).run();
        return json({ id }, 201);
      }

      const worldItem = pathname.match(/^\/api\/world\/([^/]+)$/);
      if (worldItem && method === 'PUT') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const id = decodeURIComponent(worldItem[1]);
        const b = await request.json().catch(() => ({}));
        const hasImagesArray = Array.isArray(b.images);
        const rawImgs = hasImagesArray ? b.images.map(k => String(k || '').trim()).filter(Boolean) : null;
        if (hasImagesArray) {
          const primaryKey = rawImgs[0] || '';
          await env.DB.prepare(`
            UPDATE world_photos SET category=?, title=?, caption=?, note=?, taken_date=?, sort_order=?, storage_key=?, images_json=? WHERE id=?
          `).bind(
            String(b.category || 'Everyday'), String(b.title || ''), String(b.caption || ''),
            String(b.note || ''), String(b.taken_date || ''), Number(b.sort_order || 0),
            primaryKey, JSON.stringify(rawImgs), id
          ).run();
        } else {
          await env.DB.prepare(`
            UPDATE world_photos SET category=?, title=?, caption=?, note=?, taken_date=?, sort_order=?, storage_key=COALESCE(NULLIF(?, ''), storage_key) WHERE id=?
          `).bind(
            String(b.category || 'Everyday'), String(b.title || ''), String(b.caption || ''),
            String(b.note || ''), String(b.taken_date || ''), Number(b.sort_order || 0),
            String(b.storage_key || ''), id
          ).run();
        }
        return json({ ok: true });
      }

      if (worldItem && method === 'DELETE') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const id = decodeURIComponent(worldItem[1]);
        const row = await env.DB.prepare('SELECT storage_key, images_json FROM world_photos WHERE id = ?').bind(id).first();
        if (row) {
          const toDel = new Set();
          if (row.storage_key) toDel.add(row.storage_key);
          try {
            const parsed = JSON.parse(row.images_json || '[]');
            if (Array.isArray(parsed)) parsed.forEach(k => { if (k) toDel.add(k); });
          } catch {}
          for (const k of toDel) await env.MEDIA.delete(k).catch(() => {});
        }
        await env.DB.prepare('DELETE FROM world_photos WHERE id = ?').bind(id).run();
        return json({ ok: true });
      }

      /* ---------- PROJECTS ---------- */
      if (pathname === '/api/projects' && method === 'GET') {
        const { results: rows } = await env.DB.prepare('SELECT * FROM projects ORDER BY sort_order ASC, updated_at DESC').all();
        return json({
          projects: (rows || []).map(p => ({
            ...p,
            cover_url: p.cover_key ? `/api/media/${encodeURIComponent(p.cover_key)}` : '',
            media: JSON.parse(p.media_json || '[]'),
            docs: JSON.parse(p.docs_json || '[]')
          }))
        });
      }

      if (pathname === '/api/projects' && method === 'POST') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const b = await request.json().catch(() => ({}));
        const id = crypto.randomUUID();
        const slug = String(b.slug || id.slice(0, 8)).toLowerCase().replace(/[^a-z0-9-]/g, '-');
        const now = new Date().toISOString();
        await env.DB.prepare(`
          INSERT INTO projects (id, slug, title, subtitle, role, timeframe, status, cover_key, link_url, overview, background, research, solution, process, outcome, media_json, docs_json, sort_order, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          id, slug, String(b.title || '未命名项目'), String(b.subtitle || ''), String(b.role || ''),
          String(b.timeframe || ''), String(b.status || 'In Progress'), String(b.cover_key || ''),
          String(b.link_url || ''),
          String(b.overview || ''), String(b.background || ''), String(b.research || ''),
          String(b.solution || ''), String(b.process || ''), String(b.outcome || ''),
          JSON.stringify(Array.isArray(b.media) ? b.media : []),
          JSON.stringify(Array.isArray(b.docs) ? b.docs : []),
          Number(b.sort_order || 0), now
        ).run();
        return json({ id, slug }, 201);
      }

      const projMatch = pathname.match(/^\/api\/projects\/([^/]+)$/);
      if (projMatch && method === 'PUT') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const id = decodeURIComponent(projMatch[1]);
        const b = await request.json().catch(() => ({}));
        const now = new Date().toISOString();
        await env.DB.prepare(`
          UPDATE projects
          SET title=?, subtitle=?, role=?, timeframe=?, status=?, cover_key=?, link_url=?, overview=?, background=?, research=?, solution=?, process=?, outcome=?, media_json=?, docs_json=?, sort_order=?, updated_at=?
          WHERE id = ?
        `).bind(
          String(b.title || ''), String(b.subtitle || ''), String(b.role || ''),
          String(b.timeframe || ''), String(b.status || 'In Progress'), String(b.cover_key || ''),
          String(b.link_url || ''),
          String(b.overview || ''), String(b.background || ''), String(b.research || ''),
          String(b.solution || ''), String(b.process || ''), String(b.outcome || ''),
          JSON.stringify(Array.isArray(b.media) ? b.media : []),
          JSON.stringify(Array.isArray(b.docs) ? b.docs : []),
          Number(b.sort_order || 0), now, id
        ).run();
        return json({ ok: true });
      }

      if (projMatch && method === 'DELETE') {
        if (!isAdmin) return json({ error: '需要管理员权限' }, 401);
        const id = decodeURIComponent(projMatch[1]);
        await env.DB.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();
        return json({ ok: true });
      }

      /* ---------- EXPORT / BACKUP ---------- */
      if (pathname === '/api/export' && method === 'GET') {
        if (!isAdmin) return json({ error: '需要管理员登录后才能导出备份' }, 401);
        const [cRes, jRes, iRes, eRes, pRes, wRes, colRes] = await Promise.all([
          env.DB.prepare('SELECT * FROM site_content').all(),
          env.DB.prepare('SELECT * FROM journals ORDER BY entry_date DESC').all(),
          env.DB.prepare('SELECT * FROM journal_images ORDER BY entry_date DESC, sort_order ASC').all(),
          env.DB.prepare('SELECT * FROM english_notes ORDER BY sort_order ASC, note_date DESC').all(),
          env.DB.prepare('SELECT * FROM projects ORDER BY sort_order ASC').all(),
          env.DB.prepare('SELECT * FROM world_photos ORDER BY sort_order ASC, taken_date DESC').all(),
          env.DB.prepare('SELECT * FROM collections ORDER BY sort_order ASC, created_at DESC').all()
        ]);
        const payload = {
          exported_at: new Date().toISOString(),
          site: 'Andy Personal Universe',
          site_content: cRes.results || [],
          journals: jRes.results || [],
          journal_images: iRes.results || [],
          english_notes: eRes.results || [],
          projects: pRes.results || [],
          world_photos: wRes.results || [],
          collections: colRes.results || []
        };
        return new Response(JSON.stringify(payload, null, 2), {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Disposition': `attachment; filename="andy-universe-backup-${new Date().toISOString().slice(0, 10)}.json"`,
            'Cache-Control': 'no-store'
          }
        });
      }

      return json({ error: 'Not Found' }, 404);
    } catch (err) {
      console.error(JSON.stringify({ level: 'error', path: pathname, message: String(err) }));
      return json({ error: '服务器内部错误', detail: String(err) }, 500);
    }
  }
};
