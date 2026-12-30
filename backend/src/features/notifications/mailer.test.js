import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEmailMailer } from './mailer.js';

test('Resend mailer sends with a stable idempotency key', async () => {
  const calls = [];
  const mailer = createEmailMailer(
    { apiKey: 'test', from: 'tickets@example.com' },
    {
      emails: {
        send: async (...args) => {
          calls.push(args);
          return { data: { id: 'email-id' }, error: null };
        },
      },
    },
  );
  assert.equal(
    await mailer.send({
      to: 'buyer@example.com',
      subject: 'Confirmed',
      text: 'Your tickets are ready',
      idempotencyKey: 'purchase/payment-id',
    }),
    'email-id',
  );
  assert.deepEqual(calls, [
    [
      {
        from: 'tickets@example.com',
        to: 'buyer@example.com',
        subject: 'Confirmed',
        text: 'Your tickets are ready',
      },
      { idempotencyKey: 'purchase/payment-id' },
    ],
  ]);
});

test('Resend mailer rejects API errors without exposing provider details', async () => {
  const mailer = createEmailMailer(
    { apiKey: 'test', from: 'tickets@example.com' },
    {
      emails: {
        send: async () => ({ data: null, error: { message: 'secret' } }),
      },
    },
  );
  await assert.rejects(
    mailer.send({ to: 'buyer@example.com', idempotencyKey: 'purchase/id' }),
    /Email provider rejected message/,
  );
});
