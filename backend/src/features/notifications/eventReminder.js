import { randomUUID } from 'node:crypto';
import { Event } from '../../models/Event.js';
import { Payment } from '../../models/Payment.js';
import { Ticket } from '../../models/Ticket.js';
import { TicketReservation } from '../../models/TicketReservation.js';
import { User } from '../../models/User.js';

export async function deliverPendingEventReminder({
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
          'eventReminder.status': 'pending',
          'eventReminder.nextAttemptAt': { $lte: at },
        },
        {
          'eventReminder.status': 'sending',
          'eventReminder.leaseUntil': { $lte: at },
        },
      ],
    },
    {
      $set: {
        'eventReminder.status': 'sending',
        'eventReminder.claimToken': claimToken,
        'eventReminder.leaseUntil': new Date(at.getTime() + 60_000),
      },
      $inc: { 'eventReminder.attempts': 1 },
    },
    { new: true, sort: { 'eventReminder.nextAttemptAt': 1 } },
  );
  if (!payment) return false;

  const claim = { _id: payment._id, 'eventReminder.claimToken': claimToken };
  try {
    const [user, event, reservation, ticketCount] = await Promise.all([
      userModel.findById(payment.userId),
      eventModel.findById(payment.eventId),
      reservationModel.findById(payment.reservationId),
      ticketModel.countDocuments({
        reservationId: payment.reservationId,
        status: 'valid',
      }),
    ]);
    const clearClaim = {
      'eventReminder.claimToken': '',
      'eventReminder.leaseUntil': '',
      'eventReminder.nextAttemptAt': '',
    };
    if (
      !event ||
      event.status !== 'published' ||
      event.startDate <= at ||
      reservation?.status !== 'confirmed' ||
      ticketCount !== reservation.quantity
    ) {
      await paymentModel.updateOne(claim, {
        $set: { 'eventReminder.status': 'skipped' },
        $unset: clearClaim,
      });
      return true;
    }
    if (
      !payment.eventReminder.recipient &&
      (!user?.email || user.verification?.emailVerified !== true)
    )
      throw new Error('Reminder recipient is unavailable');
    const recipient = payment.eventReminder.recipient ?? user.email;
    if (!payment.eventReminder.recipient) {
      const saved = await paymentModel.updateOne(claim, {
        $set: { 'eventReminder.recipient': recipient },
      });
      if (saved.modifiedCount !== 1) throw new Error('Reminder claim was lost');
    }
    await mailer.send({
      to: recipient,
      subject: 'Your EventNest event is tomorrow',
      text: `Your event is coming up.\n\nEvent: ${event.name}\nDate: ${new Date(event.startDate).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}\nTickets: ${ticketCount}\n\nOpen EventNest to view your tickets and QR codes.`,
      idempotencyKey: `reminder/${payment._id}`,
    });
    await paymentModel.updateOne(claim, {
      $set: { 'eventReminder.status': 'sent', 'eventReminder.sentAt': now() },
      $unset: clearClaim,
    });
  } catch {
    const attempts = payment.eventReminder.attempts;
    const delay = Math.min(3_600_000, 30_000 * 2 ** Math.min(attempts, 7));
    await paymentModel.updateOne(claim, {
      $set: {
        'eventReminder.status': 'pending',
        'eventReminder.nextAttemptAt': new Date(now().getTime() + delay),
      },
      $unset: {
        'eventReminder.claimToken': '',
        'eventReminder.leaseUntil': '',
      },
    });
    logger.warn('EventNest event reminder delivery will retry.');
  }
  return true;
}
