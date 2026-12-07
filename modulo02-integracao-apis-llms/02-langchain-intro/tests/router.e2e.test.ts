import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.ts';

test('command upper transforms messages into upper case', async () => {
    const app = createServer();
    const msg = 'Make this message UPPER please!';
    const expected = msg.toUpperCase();

    const response = await app.inject({
        method: 'POST',
        url: '/chat',
        body: { question: msg }
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.body, expected);
});