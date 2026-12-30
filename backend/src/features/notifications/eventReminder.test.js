import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deliverPendingEventReminder } from './eventReminder.js';

const at = new Date('2026-12-31T08:00:00Z');

function fixture({
  eventStatus = 'published',
  ticketCount = 2,
  fail = false,
} = {}) {
  const sent = [];
  const updates = [];
  let claimed = false;
  const payment = {
    _id: 'payment-id',
    userId: 'user-id',
    eventId: 'event-id',
    reservationId: 'reservation-id',
    eventReminder: { attempts: 1 },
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
          if (fail) throw new Error('Provider failed');
        },
      },
      paymentModel: {
        findOneAndUpdate: async (filter, update) => {
          assert.equal(filter.status, 'successful');
          assert.deepEqual(filter.refundStatus, { $exists: false });
          assert.equal(filter.$or[0]['eventReminder.nextAttemptAt'].$lte, at);
          assert.equal(update.$set['eventReminder.status'], 'sending');
          if (claimed) return null;
          claimed = true;
          return payment;
        },
        updateOne: async (filter, update) => {
          assert.equal(filter._id, payment._id);
          assert.equal(typeof filter['eventReminder.claimToken'], 'string');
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
        findById: async () => ({
          name: 'Concert',
          status: eventStatus,
          startDate: new Date(at.getTime() + 24 * 3600000),
        }),
      },
      reservationModel: {
        findById: async () => ({ status: 'confirmed', quantity: 2 }),
      },
      ticketModel: {
        countDocuments: async (filter) => {
          assert.equal(filter.reservationId, payment.reservationId);
          assert.equal(filter.status, 'valid');
          return ticketCount;
        },
      },
    },
  };
}

test('one due reminder goes to the ticket purchaser for a group checkout', async () => {
  const { options, sent, updates } = fixture();
  assert.equal(await deliverPendingEventReminder(options), true);
  assert.equal(await deliverPendingEventReminder(options), false);
  assert.deepEqual(sent, [
    {
      to: 'purchaser@example.com',
      subject: 'Your EventNest event is tomorrow',
      text: 'Your event is coming up.\n\nEvent: Concert\nDate: 1/1/2027, 1:30:00 pm\nTickets: 2\n\nOpen EventNest to view your tickets and QR codes.',
      idempotencyKey: 'reminder/payment-id',
    },
  ]);
  assert.equal(
    updates[0].$set['eventReminder.recipient'],
    'purchaser@example.com',
  );
  assert.equal(updates[1].$set['eventReminder.status'], 'sent');
});

test('cancelled event or missing valid tickets skips the reminder', async () => {
  for (const setup of [{ eventStatus: 'cancelled' }, { ticketCount: 0 }]) {
    const { options, sent, updates } = fixture(setup);
    assert.equal(await deliverPendingEventReminder(options), true);
    assert.equal(sent.length, 0);
    assert.equal(updates[0].$set['eventReminder.status'], 'skipped');
  }
});

test('reminder provider failures return to the queue', async () => {
  const { options, updates } = fixture({ fail: true });
  assert.equal(await deliverPendingEventReminder(options), true);
  assert.equal(updates[1].$set['eventReminder.status'], 'pending');
  assert.ok(updates[1].$set['eventReminder.nextAttemptAt'] > at);
});
