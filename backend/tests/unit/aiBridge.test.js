const request = require('supertest');
const app = require('../../src/app');

function mockJson(payload, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(JSON.stringify(payload)),
  });
}

describe('Unit Tests — AI Service Bridge', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /api/ai/health wraps AI health payload', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() => mockJson({ status: 'ok', total_items: 179 }));

    const res = await request(app).get('/api/ai/health');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'AI service health retrieved',
      data: { status: 'ok', total_items: 179 },
    });
    expect(fetchSpy.mock.calls[0][0]).toMatch(/\/api\/health$/);
  });

  test('POST /api/ai/recommendations forwards body and returns root fields', async () => {
    const aiResult = {
      mode: 'session_hybrid',
      clicked_items: ['Batagor'],
      session_recommendations: [],
      similar_items: [],
      frequently_ordered_together: [],
    };
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() => mockJson(aiResult));

    const body = { clicked_items: ['Batagor'], top_k: 4 };
    const res = await request(app).post('/api/ai/recommendations').send(body);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ success: true, ...aiResult });
    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toMatch(/\/api\/recommendations$/);
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual(body);
  });

  test('GET /api/ai/recommendations forwards query and returns root fields', async () => {
    const aiResult = {
      mode: 'cold_start',
      clicked_items: [],
      session_recommendations: [],
      similar_items: [],
      frequently_ordered_together: [],
    };
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() => mockJson(aiResult));

    const res = await request(app).get('/api/ai/recommendations?item=Batagor&top_k=3&decay=0.5');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ success: true, ...aiResult });
    const url = fetchSpy.mock.calls[0][0];
    expect(url).toContain('/api/recommendations?');
    expect(url).toContain('item=Batagor');
    expect(url).toContain('top_k=3');
    expect(url).toContain('decay=0.5');
  });

  test('GET /api/ai/katalog forwards all filters including kelompok', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() =>
        mockJson({ total: 1, items: [{ nama_item: 'Batagor' }] })
      );

    const res = await request(app).get(
      '/api/ai/katalog?q=ba&kategori=Joglo&kelompok=Menu%20Joglo&limit=5'
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toEqual([{ nama_item: 'Batagor' }]);
    expect(res.body.meta).toEqual({ total: 1 });
    const url = fetchSpy.mock.calls[0][0];
    expect(url).toContain('q=ba');
    expect(url).toContain('kategori=Joglo');
    expect(url).toContain('kelompok=Menu+Joglo');
    expect(url).toContain('limit=5');
  });

  test('POST /api/ai/chat forwards body and wraps RAG reply', async () => {
    const aiResult = { reply: 'Paket Ekonomis 2 seharga Rp 34.000 per pax.', sources: ['Paket Ekonomis 2'] };
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() => mockJson(aiResult));

    const body = {
      message: 'Berapa harga Paket Ekonomis 2?',
      history: [{ role: 'user', content: 'Halo' }],
      clicked_items: ['Batagor'],
    };
    const res = await request(app).post('/api/ai/chat').send(body);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'AI chat reply retrieved',
      data: aiResult,
    });
    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toMatch(/\/api\/chat$/);
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual(body);
  });

  test('POST /api/ai/chat maps AI validation error and keeps friendly message', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(() =>
      mockJson({ error: 'invalid_message', message: 'Pesan wajib diisi.' }, 400)
    );

    const res = await request(app).post('/api/ai/chat').send({ message: '' });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('AI_VALIDATION_ERROR');
    expect(res.body.message).toBe('Pesan wajib diisi.');
  });

  test('POST /api/ai/chat maps AI 503 unavailable/upstream errors', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(() =>
      mockJson(
        { error: 'chat_unavailable', message: 'Layanan chat belum siap.' },
        503
      )
    );
    const unavailable = await request(app).post('/api/ai/chat').send({ message: 'Halo' });
    expect(unavailable.statusCode).toBe(503);
    expect(unavailable.body.code).toBe('AI_SERVICE_UNAVAILABLE');
    expect(unavailable.body.message).toBe('Layanan chat belum siap.');

    jest.spyOn(global, 'fetch').mockImplementation(() =>
      mockJson(
        { error: 'chat_upstream_error', message: 'Kuota Gemini habis.' },
        503
      )
    );
    const upstream = await request(app).post('/api/ai/chat').send({ message: 'Halo' });
    expect(upstream.statusCode).toBe(503);
    expect(upstream.body.code).toBe('AI_UPSTREAM_ERROR');
    expect(upstream.body.message).toBe('Kuota Gemini habis.');
  });

  test('maps AI 400 to AI_VALIDATION_ERROR and network failure to 502', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(() => mockJson({ error: 'top_k harus berupa angka bulat' }, 400));
    const bad = await request(app)
      .post('/api/ai/recommendations')
      .send({ top_k: 'abc' });
    expect(bad.statusCode).toBe(400);
    expect(bad.body.code).toBe('AI_VALIDATION_ERROR');
    expect(bad.body.message).toBe('top_k harus berupa angka bulat');

    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('connect ECONNREFUSED'));
    const down = await request(app).get('/api/ai/health');
    expect(down.statusCode).toBe(502);
    expect(down.body.code).toBe('AI_SERVICE_UNAVAILABLE');
  });
});
