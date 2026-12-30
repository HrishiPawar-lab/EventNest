import { randomUUID } from 'node:crypto';
import { clearInterval, setInterval } from 'node:timers';
import { Event } from '../../models/Event.js';
import { Payment } from '../../models/Payment.js';
import { Ticket } from '../../models/Ticket.js';
import { TicketReservation } from '../../models/TicketReservation.js';
import { User } from '../../models/User.js';
import { createEmailMailer } from './mailer.js';
import { deliverPendingEventReminder } from './eventReminder.js';

export function createPurchaseMailer({ apiKey, from }) {
  const mailer = createEmailMailer({ apiKey, from });
  return {
    send: ({ to, eventName, startDate, quantity, idempotencyKey }) =>
      mailer.send({
        to,
        subject: 'Your EventNest tickets are confirmed',
        text: `Your purchase is confirmed.\n\nEvent: ${eventName}\nDate: ${new Date(startDate).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}\nTickets: ${quantity}\n\nOpen EventNest to view your tickets and QR codes.`,
        idempotencyKey,
      }),
  };
}

export async function deliverPendingPurchaseEmail({
  mailer,
  paymentModel = Payment,
  reservationModel = TicketReservation,
  eventModel = Event,
  ticketModel = Ticket,
  userModel = User,
  now = () => new Date(),
  logger = console,
}) {
  const at = now();
  const claimToken = randomUUID();
  const payment = await paymentModel.findOneAndUpdate(
    {
      status: 'successful',
      refundStatus: { $exists: false },
      $or: [
        {
          'purchaseEmail.status': 'pending',
          'purchaseEmail.nextAttemptAt': { $lte: at },
        },
        {
          'purchaseEmail.status': 'sending',
          'purchaseEmail.leaseUntil': { $lte: at },
        },
      ],
    },
    {
      $set: {
        'purchaseEmail.status': 'sending',
        'purchaseEmail.claimToken': claimToken,
        'purchaseEmail.leaseUntil': new Date(at.getTime() + 60_000),
      },
      $inc: { 'purchaseEmail.attempts': 1 },
    },
    { new: true, sort: { _id: 1 } },
  );
  if (!payment) return false;

  const claim = { _id: payment._id, 'purchaseEmail.claimToken': claimToken };
  try {
    const [user, event, reservation, ticketCount] = await Promise.all([
      userModel.findById(payment.userId),
      eventModel.findById(payment.eventId),
      reservationModel.findById(payment.reservationId),
      ticketModel.countDocuments({
        reservationId: payment.reservationId,
        status: { $in: ['valid', 'used'] },
      }),
    ]);
    if (
      (!payment.purchaseEmail.recipient &&
        (!user?.email || user.verification?.emailVerified !== true)) ||
      !event ||
      !reservation ||
      reservation.status !== 'confirmed' ||
      ticketCount !== reservation.quantity
    )
      throw new Error('Purchase email prerequisites are unavailable');
    const recipient = payment.purchaseEmail.recipient ?? user.email;
    if (!payment.purchaseEmail.recipient) {
      const saved = await paymentModel.updateOne(claim, {
        $set: { 'purchaseEmail.recipient': recipient },
      });
      if (saved.modifiedCount !== 1)
        throw new Error('Purchase email claim was lost');
    }
    await mailer.send({
      to: recipient,
      eventName: event.name,
      startDate: event.startDate,
      quantity: ticketCount,
      idempotencyKey: `purchase/${payment._id}`,
    });
    await paymentModel.updateOne(claim, {
      $set: { 'purchaseEmail.status': 'sent', 'purchaseEmail.sentAt': now() },
      $unset: {
        'purchaseEmail.claimToken': '',
        'purchaseEmail.leaseUntil': '',
        'purchaseEmail.nextAttemptAt': '',
      },
    });
  } catch {
    const attempts = payment.purchaseEmail.attempts;
    const delay = Math.min(3_600_000, 30_000 * 2 ** Math.min(attempts, 7));
    await paymentModel.updateOne(claim, {
      $set: {
        'purchaseEmail.status': 'pending',
        'purchaseEmail.nextAttemptAt': new Date(now().getTime() + delay),
      },
      $unset: {
        'purchaseEmail.claimToken': '',
        'purchaseEmail.leaseUntil': '',
      },
    });
    logger.warn('EventNest purchase email delivery will retry.');
  }
  return true;
}

export function startPurchaseEmailWorker(config, { logger = console } = {}) {
  if (!config) return () => {};
  const mailer = createPurchaseMailer(config);
  const reminderMailer = createEmailMailer(config);
  let active = false;
  const tick = async () => {
    if (active) return;
    active = true;
    try {
      while (await deliverPendingPurchaseEmail({ mailer, logger })) {
        // Drain due messages without overlapping worker runs.
      }
      while (
        await deliverPendingEventReminder({ mailer: reminderMailer, logger })
      ) {
        // Drain due reminders without overlapping worker runs.
      }
    } catch {
      logger.warn('EventNest purchase email worker will retry.');
    } finally {
      active = false;
    }
  };
  const timer = setInterval(() => void tick(), 15_000);
  timer.unref?.();
  void tick();
  return () => clearInterval(timer);
}
