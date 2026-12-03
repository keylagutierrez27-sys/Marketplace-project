import { randomUUID, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { CASES, MIGRATION_HASH, newManifest, createJournal, ensure, isUuid, fingerprint, safeDiagnostic, classifyDiagnostic } from './t034/journal.mjs';
import { readInputs, createDriver, INPUTS } from './t034/transport.mjs';

const M = 'unimarket_demo_members', P = 'unimarket_products', R = 'unimarket_purchase_requests', V = 'unimarket_public_products';
const projection = {
  [M]: 'user_id,enabled',
  [P]: 'id,owner_id,title,description,category,price_amount::text,condition_description,is_available,created_at',
  [R]: 'id,product_id,buyer_id,seller_id,idempotency_key,status,created_at,decided_at',
};
const publicKeys = ['id', 'title', 'description', 'category', 'price_amount', 'condition_description', 'created_at'].sort();
const sorted = rows => [...rows].sort((a, b) => (a.id ?? a.user_id).localeCompare(b.id ?? b.user_id));
const canonical = value => JSON.stringify(value, (_key, row) => row && typeof row === 'object' && !Array.isArray(row)
  ? Object.fromEntries(Object.entries(row).sort(([a], [b]) => a.localeCompare(b))) : row);
const one = response => {
  ensure(response.status >= 200 && response.status < 300);
  const row = Array.isArray(response.data) ? response.data[0] : response.data;
  ensure(row && (!Array.isArray(response.data) || response.data.length === 1)); return row;
};

export function checkPrerequisites(text) {
  const done = new Set(text.split(/\r?\n/).map(line => line.match(/^- \[[xX]\] (T\d{3})\b/)?.[1]).filter(Boolean));
  for (const id of ['T006', 'T041', 'T069']) ensure(done.has(id), 'missing_input');
}

export async function executePreflight({ driver: d, manifest: m, journal, uuid = randomUUID, secret = () => 'Aa1!' + randomBytes(32).toString('base64url'), functionalOnly = null }) {
  let currentCase; let baseline; let technicalDone = false;
  const expected = { products: {}, requests: {} };
  const save = () => journal.save();
  const ids = () => Object.values(m.users).map(row => row.id);
  const idFilter = values => { ensure(values.every(isUuid)); return `in.(${values.join(',')})`; };
  const check = async (label, actor, channel, operation) => {
    try { await operation(); m.checks.push({ case: currentCase, label, actor, channel, result: 'passed' }); await save(); }
    catch (error) { m.checks.push({ case: currentCase, label, actor, channel, result: 'failed' }); await save(); throw error; }
  };
  const boundary = async phase => { m.phase = phase; d.setPhase(phase); await save(); await d.verifyTarget(); };
  const intent = async (label, operation) => {
    m.pending = label; await save(); const value = await operation(); m.pending = null; await save(); return value;
  };
  const rows = async (actor, table, extra = '') => {
    const response = await d.rest(actor, table, { query: `select=${projection[table]}${extra ? `&${extra}` : ''}` });
    ensure(response.status === 200 && Array.isArray(response.data)); return response.data;
  };
  const snapshot = async table => {
    const actors = table === M ? ['A', 'B', 'C', 'D', 'E'] : table === P ? ['A'] : ['A', 'B', 'C'];
    const byActor = {};
    for (const actor of actors) {
      const filter = table === M ? `user_id=eq.${m.users[actor].id}` : table === P ? `owner_id=${idFilter(ids())}`
        : `or=(buyer_id.${idFilter(ids())},seller_id.${idFilter(ids())})`;
      byActor[actor] = sorted(await rows(actor, table, filter));
    }
    return canonical(byActor);
  };
  const deny = async (label, actor, table, operation, { statuses = [401, 403], zero = false, field, channel = 'data' } = {}) => {
    await check(label, actor, channel, async () => {
      const before = await snapshot(table); const response = await operation();
      if (response.status >= 200 && response.status < 300) {
        const collection = table === M ? 'members' : table === P ? 'products' : 'requests';
        for (const row of Array.isArray(response.data) ? response.data : [response.data]) {
          const id = row?.id ?? row?.user_id;
          if (isUuid(id) && !m.unexpected[collection].includes(id)) m.unexpected[collection].push(id);
        }
        await save();
      }
      ensure(statuses.includes(response.status) || (zero && response.status === 200 && Array.isArray(response.data) && response.data.length === 0));
      if (field && channel === 'api') ensure(response.data?.error?.fields?.includes(field));
      if (field && channel === 'data') ensure(response.data?.code === '23514');
      ensure(await snapshot(table) === before, 'count_mismatch');
    });
  };
  const values = alias => ({ title: `T034 ${alias}`, description: 'Publicación sintética de comprobación',
    category: 'Prueba', price_amount: alias === 'P_N' ? '1.230' : '1.23', condition_description: 'Prueba sintética' });
  const addProduct = async (alias, actor, channel) => {
    ensure(Object.keys(m.products).length < 5, 'count_mismatch');
    return intent(`product_${alias}`, async () => {
      const response = channel === 'api' ? await d.api(actor, '/products', { method: 'POST', body: values(alias) })
        : await d.rest(actor, P, { method: 'POST', body: values(alias) });
      ensure(response.status === 201); const row = one(response); ensure(isUuid(row.id));
      ensure(!Object.values(m.products).some(record => record.id === row.id), 'count_mismatch');
      m.products[alias] = { id: row.id, actor, channel }; await save();
      ensure(row.owner_id === m.users[actor].id && row.is_available === true && Number(row.price_amount) === 1.23
        && typeof row.created_at === 'string' && Number.isFinite(Date.parse(row.created_at)));
      expected.products[alias] = row;
      const current = await rows('A', P, `owner_id=${idFilter(ids())}`);
      const wanted = Object.entries(m.products).filter(([key]) => !technicalDone || key !== 'P_D').map(([, value]) => value.id).sort();
      ensure(canonical(current.map(item => item.id).sort()) === canonical(wanted), 'count_mismatch');
      return row;
    });
  };
  const addRequest = async (alias, product, channel) => {
    ensure(Object.keys(m.requests).length < 4, 'count_mismatch'); m.attempts[alias] = uuid(); await save();
    return intent(`request_${alias}`, async () => {
      const body = { product_id: m.products[product].id, idempotency_key: m.attempts[alias] };
      const response = channel === 'api' ? await d.api('B', '/requests', { method: 'POST', body }) : await d.rest('B', R, { method: 'POST', body });
      ensure(response.status === 201); const row = one(response); ensure(isUuid(row.id));
      ensure(!Object.values(m.requests).some(record => record.id === row.id), 'count_mismatch');
      m.requests[alias] = { id: row.id, actor: 'B', channel }; await save();
      ensure(row.buyer_id === m.users.B.id && row.seller_id === m.users.A.id && row.product_id === m.products[product].id
        && row.idempotency_key === m.attempts[alias] && row.status === 'pending' && row.decided_at === null
        && typeof row.created_at === 'string' && Number.isFinite(Date.parse(row.created_at)));
      expected.requests[alias] = row;
      const current = await rows('A', R, `seller_id=eq.${m.users.A.id}`);
      ensure(canonical(current.map(item => item.id).sort()) === canonical(Object.values(m.requests).map(item => item.id).sort()), 'count_mismatch');
      return row;
    });
  };
  const requestBody = (product, key = uuid()) => ({ product_id: m.products[product].id, idempotency_key: key });
  const publicRow = row => ensure(canonical(Object.keys(row).sort()) === canonical(publicKeys));
  async function inventory() {
    const actual = await d.inventory();
    ensure(['members', 'products', 'requests'].every(k => Array.isArray(actual[k])), 'count_mismatch');
    const memberExpected = ['A', 'B', 'C', 'D'].map(actor => ({ user_id: m.users[actor].id, enabled: actor !== 'D' }));
    ensure(canonical(sorted(actual.members)) === canonical(sorted(memberExpected)), 'count_mismatch');
    for (const [collection, table] of [['products', P], ['requests', R]]) {
      ensure(canonical(actual[collection].map(row => row.id).sort()) === canonical(Object.values(m[collection]).map(row => row.id).sort()), 'count_mismatch');
      for (const row of actual[collection]) {
        const source = Object.values(expected[collection]).find(item => item.id === row.id); ensure(source, 'count_mismatch');
        const fields = table === P ? ['owner_id', 'title', 'description', 'category', 'condition_description', 'is_available']
          : ['product_id', 'buyer_id', 'seller_id', 'idempotency_key', 'status'];
        for (const key of fields) ensure(row[key] === source[key], 'count_mismatch');
        if (table === P) ensure(Number(row.price_amount) === Number(source.price_amount), 'count_mismatch');
        const initial = baseline?.[collection].find(item => item.id === row.id);
        if (initial) ensure(row.created_at === initial.created_at, 'count_mismatch');
        if (table === R) ensure(source.status === 'pending' ? row.decided_at === null : typeof row.decided_at === 'string', 'count_mismatch');
      }
    }
    return actual;
  }
  async function runCase(id, operation) {
    currentCase = id; await boundary('tests'); m.cases[id] = 'running'; await save();
    try { await operation(); m.cases[id] = 'observed'; await save(); }
    catch (error) { m.cases[id] = 'failed'; await save(); throw error; }
  }
  try {
    if (functionalOnly) {
      ensure(Object.values(m.cases).every(value => value === 'not_run'), 'functional_resume_requires_reconciliation');
      ensure(Object.keys(m.products).length === 4 && Object.keys(m.requests).length === 3 && m.members.length === 4, 'count_mismatch');
      for (const [alias, record] of Object.entries(m.products)) {
        const row = functionalOnly.products.find(item => item.id === record.id); ensure(row, 'count_mismatch'); expected.products[alias] = structuredClone(row);
      }
      for (const [alias, record] of Object.entries(m.requests)) {
        const row = functionalOnly.requests.find(item => item.id === record.id); ensure(row, 'count_mismatch'); expected.requests[alias] = structuredClone(row);
      }
      technicalDone = true; await boundary('preparation'); baseline = await inventory();
    } else {
    await boundary('preparation'); await d.ensureEmpty(); await d.startApi();
    for (const actor of ['A', 'B', 'C', 'D', 'E']) {
      await boundary('preparation'); const account = m.users[actor];
      const password = secret(); const email = `${actor.toLowerCase()}.t034.${m.run}@example.com`;
      account.state = 'inflight'; await save();
      await intent(`account_${actor}`, async () => {
        await d.createAccount(actor, account.id, email, password); account.state = 'created'; await save();
      });
      await d.login(actor, email, password);
    }
    await boundary('preparation'); await intent('members', async () => {
      await d.prepareMembers();
      const actual = await d.inventory();
      const wanted = ['A', 'B', 'C', 'D'].map(actor => ({ user_id: m.users[actor].id, enabled: true }));
      ensure(canonical(sorted(actual.members)) === canonical(sorted(wanted)) && actual.products.length === 0 && actual.requests.length === 0, 'count_mismatch');
      m.members = wanted.map(row => row.user_id); await save();
    });
    await boundary('preparation');
    await addProduct('P_A', 'A', 'api'); await addProduct('P_H', 'A', 'api');
    await addProduct('P_B', 'B', 'data'); await addProduct('P_D', 'D', 'data');
    await boundary('preparation');
    await addRequest('R_A', 'P_A', 'api'); await addRequest('R_R', 'P_A', 'data'); await addRequest('R_H', 'P_H', 'api');
    await boundary('preparation'); await intent('technical', () => d.technicalChanges());
    technicalDone = true; expected.products.P_H.is_available = false; baseline = await inventory();
    }

    await runCase('F01', async () => {
      for (const actor of ['A', 'B', 'C', 'D', 'E']) {
        await check('identity', actor, 'auth', async () => { const r = await d.identity(actor); ensure(r.status === 200 && r.data?.id === m.users[actor].id); });
        await check('session', actor, 'api', async () => { const r = await d.api(actor, '/session'); ensure(r.status === 200 && r.data?.user_id === m.users[actor].id && r.data.enabled === ['A', 'B', 'C'].includes(actor)); });
      }
      for (const actor of ['V', 'I', 'D', 'E']) await check('private_guard', actor, 'api', async () => ensure((await d.api(actor, '/requests?direction=sent')).status === (['V', 'I'].includes(actor) ? 401 : 403)));
      for (const actor of ['V', 'I']) await check('session_absent_or_invalid', actor, 'api', async () => ensure((await d.api(actor, '/session')).status === 401));
    });
    await runCase('F02', async () => {
      for (const actor of ['V', 'A', 'B', 'C', 'D', 'E']) await check('public_projection', actor, 'api+data', async () => {
        const response = await d.rest(actor, V, { query: `select=*&id=${idFilter(Object.values(m.products).map(row => row.id))}` });
        ensure(response.status === 200 && Array.isArray(response.data));
        const wanted = [m.products.P_A.id, m.products.P_B.id].sort();
        ensure(canonical(response.data.map(row => row.id).sort()) === canonical(wanted)); response.data.forEach(publicRow);
        const count = await d.rest(actor, V, { method: 'HEAD', query: 'select=id' }); ensure(count.status === 200 && count.count === 2, 'count_mismatch');
        const page = await d.api(actor, '/products?limit=50'); ensure(page.status === 200 && page.data.next_offset === null);
        ensure(canonical(page.data.items.map(row => row.id).sort()) === canonical(wanted), 'count_mismatch'); page.data.items.forEach(publicRow);
        for (const alias of ['P_A', 'P_B', 'P_H', 'P_D']) {
          const detail = await d.api(actor, `/products/${m.products[alias].id}`);
          ensure(detail.status === (['P_A', 'P_B'].includes(alias) ? 200 : 404)); if (detail.status === 200) publicRow(detail.data);
        }
      });
    });
    await runCase('F03', async () => {
      for (const table of [M, P, R]) {
        const column = table === M ? 'user_id' : 'id'; const id = table === M ? m.users.A.id : table === P ? m.products.P_A.id : m.requests.R_A.id;
        for (const select of ['*', column]) await deny(`anonymous_select_${table === M ? 'member' : table === P ? 'product' : 'request'}_${select === '*' ? 'all' : 'column'}`, 'V', table,
          () => d.rest('V', table, { query: `select=${select}&${column}=eq.${id}` }));
      }
      const targets = [
        [M, { user_id: m.users.E.id, enabled: true }, `user_id=eq.${m.users.A.id}`, { enabled: true }],
        [P, values('P_A'), `id=eq.${m.products.P_A.id}`, { title: 'Denied' }],
        [R, requestBody('P_A'), `id=eq.${m.requests.R_A.id}`, { status: 'accepted' }],
        [V, values('P_A'), `id=eq.${m.products.P_A.id}`, { title: 'Denied' }],
      ];
      for (let i = 0; i < targets.length; i++) {
        const [table, body, query, patch] = targets[i];
        for (const method of ['POST', 'PATCH', 'DELETE']) await deny(`anonymous_write_${i}_${method}`, 'V', table === V ? P : table,
          () => d.rest('V', table, { method, query: method === 'POST' ? '' : query, body: method === 'POST' ? body : method === 'PATCH' ? patch : undefined }));
      }
    });
    await runCase('F04', async () => {
      for (const actor of ['A', 'B', 'C', 'D', 'E']) {
        await check('own_membership', actor, 'data', async () => {
          const own = await rows(actor, M, `user_id=eq.${m.users[actor].id}`);
          ensure(actor === 'E' ? own.length === 0 : own.length === 1 && own[0].enabled === (actor !== 'D'));
          ensure((await rows(actor, M, `user_id=eq.${m.users[actor === 'A' ? 'B' : 'A'].id}`)).length === 0);
        });
        await deny('membership_insert', actor, M, () => d.rest(actor, M, { method: 'POST', body: { user_id: m.users[actor].id, enabled: true } }));
        await deny('membership_update', actor, M, () => d.rest(actor, M, { method: 'PATCH', query: `user_id=eq.${m.users[actor].id}`, body: { enabled: true } }));
      }
    });
    await runCase('F05', async () => {
      for (const actor of ['A', 'B', 'C', 'D', 'E']) await check('base_visibility', actor, 'data', async () => {
        const result = await rows(actor, P, `owner_id=${idFilter(ids())}`);
        const wanted = ['D', 'E'].includes(actor) ? [] : [m.products.P_A.id, m.products.P_B.id, ...(actor === 'A' ? [m.products.P_H.id] : [])];
        ensure(canonical(result.map(row => row.id).sort()) === canonical(wanted.sort()));
      });
    });
    await runCase('F06', async () => {
      await check('create_P_N_data', 'A', 'data', () => addProduct('P_N', 'A', 'data'));
      for (const actor of ['D', 'E']) for (const channel of ['api', 'data']) await deny('disabled_create', actor, P,
        () => channel === 'api' ? d.api(actor, '/products', { method: 'POST', body: values('P_A') }) : d.rest(actor, P, { method: 'POST', body: values('P_A') }), { channel });
      for (const [field, value] of Object.entries({ owner_id: m.users.B.id, id: uuid(), is_available: false, image_paths: ['synthetic-private'], created_at: '2020-01-01T00:00:00Z' })) {
        for (const channel of ['api', 'data']) await deny(`product_protected_${field}`, 'A', P,
          () => channel === 'api' ? d.api('A', '/products', { method: 'POST', body: { ...values('P_A'), [field]: value } }) : d.rest('A', P, { method: 'POST', body: { ...values('P_A'), [field]: value } }),
          { channel, statuses: channel === 'api' ? [422] : [403], ...(channel === 'api' ? { field } : {}) });
      }
      for (const method of ['PATCH', 'DELETE']) await deny(`product_${method}`, 'A', P,
        () => d.rest('A', P, { method, query: `id=eq.${m.products.P_A.id}`, ...(method === 'PATCH' ? { body: { title: 'Denied' } } : {}) }));
    });
    await runCase('F07', async () => {
      await check('exact_cents', 'A', 'data', async () => { const read = await rows('A', P, `id=eq.${m.products.P_N.id}`); ensure(read.length === 1 && Number(read[0].price_amount) === 1.23); });
      const invalid = [['price_amount', '1.231'], ['price_amount', '-1'], ...['title', 'description', 'category', 'condition_description'].flatMap(field => [[field, ''], [field, '   ']])];
      for (let i = 0; i < invalid.length; i++) {
        const [field, value] = invalid[i];
        for (const channel of ['api', 'data']) await deny(`invalid_product_${i}`, 'A', P,
          () => channel === 'api' ? d.api('A', '/products', { method: 'POST', body: { ...values('P_A'), [field]: value } }) : d.rest('A', P, { method: 'POST', body: { ...values('P_A'), [field]: value } }),
          { channel, statuses: channel === 'api' ? [422] : [400], field });
      }
    });
    await runCase('F08', async () => {
      await check('create_R_N_api', 'B', 'api', () => addRequest('R_N', 'P_A', 'api'));
      for (const [actor, product] of [['A', 'P_A'], ['B', 'P_B'], ['B', 'P_H'], ['B', 'P_D'], ['D', 'P_A'], ['E', 'P_A']]) {
        for (const channel of ['api', 'data']) await deny(`request_denied_${actor}_${product}`, actor, R,
          () => channel === 'api' ? d.api(actor, '/requests', { method: 'POST', body: requestBody(product) }) : d.rest(actor, R, { method: 'POST', body: requestBody(product) }), { channel, statuses: [403, 404] });
      }
      for (const [field, value] of Object.entries({ id: uuid(), buyer_id: m.users.C.id, seller_id: m.users.B.id, status: 'accepted', created_at: '2020-01-01T00:00:00Z', decided_at: '2020-01-01T00:00:00Z' })) {
        for (const channel of ['api', 'data']) await deny(`request_protected_${field}`, 'B', R,
          () => channel === 'api' ? d.api('B', '/requests', { method: 'POST', body: { ...requestBody('P_A'), [field]: value } }) : d.rest('B', R, { method: 'POST', body: { ...requestBody('P_A'), [field]: value } }),
          { channel, statuses: channel === 'api' ? [422] : [403], ...(channel === 'api' ? { field } : {}) });
      }
    });
    await runCase('F09', async () => {
      for (const alias of ['R_A', 'R_R', 'R_H']) for (const actor of ['A', 'B', 'C', 'D', 'E']) await check(`historical_${alias}`, actor, 'api+data', async () => {
        const result = await rows(actor, R, `id=eq.${m.requests[alias].id}`); const participant = ['A', 'B'].includes(actor);
        ensure(result.length === (participant ? 1 : 0));
        const response = await d.api(actor, `/requests/${m.requests[alias].id}`); ensure(response.status === (participant ? 200 : actor === 'C' ? 404 : 403));
      });
      ensure((await d.api('C', `/requests/${uuid()}`)).status === 404);
      for (const actor of ['A', 'B', 'C', 'D', 'E']) for (const direction of ['sent', 'received']) {
        await check(`historical_list_${direction}`, actor, 'api', async () => {
          const result = await d.api(actor, `/requests?direction=${direction}`);
          if (['D', 'E'].includes(actor)) { ensure(result.status === 403); return; }
          const wanted = (actor === 'A' && direction === 'received') || (actor === 'B' && direction === 'sent')
            ? Object.values(m.requests).map(row => row.id).sort() : [];
          ensure(result.status === 200 && Array.isArray(result.data?.items));
          ensure(canonical(result.data.items.map(row => row.id).sort()) === canonical(wanted));
        });
      }
    });
    await runCase('F10', async () => {
      for (const alias of ['R_A', 'R_R']) {
        for (const actor of ['B', 'C', 'D', 'E']) for (const channel of ['api', 'data']) await deny(`decision_denied_${alias}`, actor, R,
          () => channel === 'api' ? d.api(actor, `/requests/${m.requests[alias].id}/decision`, { method: 'POST', body: { status: 'accepted' } })
            : d.rest(actor, R, { method: 'PATCH', query: `id=eq.${m.requests[alias].id}`, body: { status: 'accepted' } }),
          { channel, statuses: [403, 404], zero: channel === 'data' });
      }
      for (const [alias, status] of [['R_A', 'accepted'], ['R_R', 'rejected']]) await check(`decision_${status}`, 'A', 'api', async () => {
        const initial = expected.requests[alias];
        const decided = one(await d.api('A', `/requests/${m.requests[alias].id}/decision`, { method: 'POST', body: { status } }));
        ensure(decided.status === status && typeof decided.decided_at === 'string');
        for (const key of ['id', 'product_id', 'buyer_id', 'seller_id', 'idempotency_key', 'created_at']) ensure(decided[key] === initial[key]);
        const repeat = await d.api('A', `/requests/${m.requests[alias].id}/decision`, { method: 'POST', body: { status } });
        ensure(repeat.status === 200 && canonical(repeat.data) === canonical(decided)); expected.requests[alias] = decided;
        await deny(`decision_conflict_${alias}`, 'A', R, () => d.api('A', `/requests/${m.requests[alias].id}/decision`, { method: 'POST', body: { status: status === 'accepted' ? 'rejected' : 'accepted' } }), { channel: 'api', statuses: [409] });
        await deny(`decision_reopen_${alias}`, 'A', R, () => d.rest('A', R, { method: 'PATCH', query: `id=eq.${m.requests[alias].id}`, body: { status: 'pending' } }), { statuses: [403], zero: true });
        for (const field of ['buyer_id', 'seller_id', 'product_id', 'created_at']) await deny(`decision_column_${alias}_${field}`, 'A', R,
          () => d.rest('A', R, { method: 'PATCH', query: `id=eq.${m.requests[alias].id}`, body: { [field]: field === 'created_at' ? '2020-01-01T00:00:00Z' : m.users.C.id } }));
        await deny(`request_delete_${alias}`, 'A', R, () => d.rest('A', R, { method: 'DELETE', query: `id=eq.${m.requests[alias].id}` }));
      });
    });
    await runCase('F11', async () => {
      for (const alias of ['R_N', 'R_H']) await check(`idempotency_${alias}`, 'B', 'api', async () => {
        const before = await snapshot(R);
        const response = await d.api('B', '/requests', { method: 'POST', body: { product_id: expected.requests[alias].product_id, idempotency_key: m.attempts[alias] } });
        ensure(response.status === 200 && canonical(response.data) === canonical(expected.requests[alias])); ensure(await snapshot(R) === before, 'count_mismatch');
      });
      await deny('hidden_new_attempt', 'B', R, () => d.api('B', '/requests', { method: 'POST', body: requestBody('P_H') }), { channel: 'api', statuses: [404] });
      await deny('same_key_other_product', 'B', R, () => d.api('B', '/requests', { method: 'POST', body: requestBody('P_B', m.attempts.R_H) }), { channel: 'api', statuses: [409] });
    });

    // Privileged inventory is a cleanup safety check, never a substitute for JWT/RLS tests.
    await boundary('cleanup'); await d.close(); await inventory();
    if (functionalOnly) {
      m.pending = 'delete_business'; await save();
      return { protocol: 'unimarket-t034-f01-f11-v1', stage: 'cleanup', category: 'cases_observed', cases: { ...m.cases } };
    }
    for (const id of CASES) { ensure(m.cases[id] === 'observed'); m.cases[id] = 'passed'; }
    await save();
    await intent('delete_business', () => d.cleanupBusiness());
    const empty = await d.inventory(); ensure(['members', 'products', 'requests'].every(k => Array.isArray(empty[k]) && empty[k].length === 0), 'cleanup_partial');
    m.cleanup = 'business_deleted'; await save();
    for (const actor of ['A', 'B', 'C', 'D', 'E']) {
      await boundary('cleanup'); await intent(`delete_user_${actor}`, () => d.deleteAccount(actor)); m.users[actor].state = 'deleted'; await save();
    }
    m.cleanup = 'complete'; m.outcome = 'passed'; m.phase = 'completed'; await save();
    return { protocol: 'unimarket-t034-f01-f11-v1', stage: 'completed', category: 'passed', targetMatches: true,
      cases: { ...m.cases }, cleanup: m.cleanup, manifestConserved: true, checks: m.checks.length, diagnostic: d.diagnostic?.() ?? null };
  } catch (error) {
    if (d.diagnostic) m.diagnostic = safeDiagnostic(d.diagnostic(error));
    m.outcome = 'failed'; if (m.phase === 'cleanup') m.cleanup = 'partial'; await save();
    const cause = ['target_mismatch', 'missing_input', 'count_mismatch', 'case_failed'].includes(error?.category) ? error.category : 'execution_failed';
    const category = m.phase === 'cleanup' ? 'cleanup_partial' : cause;
    return { protocol: 'unimarket-t034-f01-f11-v1', stage: m.phase === 'local' ? 'target' : m.phase,
      category, cause, targetMatches: error?.category === 'target_mismatch' ? false : 'unknown', cases: { ...m.cases }, cleanup: m.cleanup, manifestConserved: true, checks: m.checks.length, diagnostic: safeDiagnostic(m.diagnostic) };
  } finally { await d.close(); }
}

export async function main(env = process.env) {
  let config, manifest, journal;
  let journalSaved = false;
  try {
    config = readInputs(env); const root = fileURLToPath(new URL('../', import.meta.url));
    const executionContract = JSON.parse(await readFile(path.join(root, 'scripts/t034-rls-preflight.contract.json'), 'utf8'));
    ensure(executionContract.remoteExecutionReady === true, 'sql_editor_plan_pending');
    checkPrerequisites(await readFile(path.join(root, 'specs/002-first-delivery/tasks.md'), 'utf8'));
    ensure(fingerprint(await readFile(path.join(root, 'supabase/migrations/20261125000100_product_purchase_requests.sql'))) === MIGRATION_HASH, 'target_mismatch');
    manifest = newManifest(config.origin); journal = await createJournal(manifest); await journal.save(); journalSaved = true;
    for (const name of [...INPUTS, 'UNIMARKET_CONFIRMED_PROJECT_REF']) delete env[name];
    const driver = createDriver(config, { root, directory: journal.directory, manifest,
      onDiagnostic: async value => { manifest.diagnostic = safeDiagnostic(value); await journal.save(); } });
    const result = await executePreflight({ driver, manifest, journal });
    await journal.releaseIfComplete(); return result;
  } catch (error) {
    return { protocol: 'unimarket-t034-f01-f11-v1', stage: manifest?.phase ?? 'target',
      category: manifest?.phase === 'cleanup' ? 'cleanup_partial' : ['missing_input', 'target_mismatch', 'pending_manifest', 'sql_editor_plan_pending'].includes(error?.category) ? error.category : 'execution_failed',
      targetMatches: 'unknown', manifestConserved: journalSaved, diagnostic: classifyDiagnostic(error, manifest?.diagnostic ?? {}) };
  } finally {
    for (const name of [...INPUTS, 'UNIMARKET_CONFIRMED_PROJECT_REF']) delete env[name];
    if (config) { config.pat = null; config.key = null; }
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const result = process.argv.length === 3 && process.argv[2] === '--execute-f01-f11' ? await main()
    : { protocol: 'unimarket-t034-f01-f11-v1', stage: 'target', category: 'missing_input', targetMatches: 'unknown' };
  console.info(JSON.stringify(result)); process.exitCode = result.category === 'passed' ? 0 : 2;
}
