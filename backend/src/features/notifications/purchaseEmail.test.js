import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadEmailConfig } from '../../config/email.js';
import { deliverPendingPurchaseEmail } from './purchaseEmail.js';

const at = new Date('2026-12-31T08:00:00Z');

function fixture({ fail = false } = {}) {
  const sent = [];
  const updates = [];
  let claimed = false;
  const payment = {
    _id: 'payment-id',
    userId: 'user-id',
    eventId: 'event-id',
    reservationId: 'reservation-id',
    purchaseEmail: { attempts: 1 },
  };
  return {
    sent,
    updates,
    options: {
      now: () => at,
      logger: { warn: () => {} },
      mailer: {
        send: async (message) => {
          sent.push(message);
          if (fail) throw new Error('Email provider unavailable');
        },
      },
      paymentModel: {
        findOneAndUpdate: async (filter, update) => {
          assert.equal(filter.status, 'successful');
          assert.deepEqual(filter.refundStatus, { $exists: false });
          assert.equal(update.$set['purchaseEmail.status'], 'sending');
          if (claimed) return null;
          claimed = true;
          return payment;
        },
        updateOne: async (filter, update) => {
          assert.equal(filter._id, payment._id);
          assert.equal(typeof filter['purchaseEmail.claimToken'], 'string');
          updates.push(update);
          return { modifiedCount: 1 };
        },
      },
      userModel: {
        findById: async () => ({
          email: 'purchaser@example.com',
          verification: { emailVerified: true },
        }),
      },
      eventModel: {
        findById: async () => ({ name: 'Concert', startDate: at }),
      },
      reservationModel: {
        findById: async () => ({ status: 'confirmed', quantity: 2 }),
      },
      ticketModel: {
        countDocuments: async (filter) => {
          assert.equal(filter.reservationId, payment.reservationId);
          return 2;
        },
      },
    },
  };
}

test('purchase email config requires a valid sender and key together', () => {
  assert.equal(loadEmailConfig({}), null);
  assert.throws(() => loadEmailConfig({ RESEND_API_KEY: 'secret' }));
  assert.throws(() =>
    loadEmailConfig({
      RESEND_API_KEY: 'secret',
      RESEND_FROM_EMAIL: 'invalid',
    }),
  );
  assert.deepEqual(
    loadEmailConfig({
      RESEND_API_KEY: 'secret',
      RESEND_FROM_EMAIL: 'Tickets@Example.com',
    }),
    { apiKey: 'secret', from: 'tickets@example.com' },
  );
});

test('one claimed confirmed purchase sends one email and marks it sent', async () => {
  const { options, sent, updates } = fixture();
  assert.equal(await deliverPendingPurchaseEmail(options), true);
  assert.equal(await deliverPendingPurchaseEmail(options), false);
  assert.deepEqual(sent, [
    {
      to: 'purchaser@example.com',
      eventName: 'Concert',
      startDate: at,
      quantity: 2,
      idempotencyKey: 'purchase/payment-id',
    },
  ]);
  assert.equal(
    updates[0].$set['purchaseEmail.recipient'],
    'purchaser@example.com',
  );
  assert.equal(updates[1].$set['purchaseEmail.status'], 'sent');
});

test('a delivery failure leaves purchase email due for retry without leaking details', async () => {
  const { options, updates } = fixture({ fail: true });
  assert.equal(await deliverPendingPurchaseEmail(options), true);
  assert.equal(updates[1].$set['purchaseEmail.status'], 'pending');
  assert.ok(updates[1].$set['purchaseEmail.nextAttemptAt'] > at);
});
