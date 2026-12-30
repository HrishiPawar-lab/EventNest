import { Resend } from 'resend';

export function createEmailMailer(
  { apiKey, from },
  client = new Resend(apiKey),
) {
  return {
    async send({ to, subject, text, idempotencyKey }) {
      const { data, error } = await client.emails.send(
        { from, to, subject, text },
        { idempotencyKey },
      );
      if (error || !data?.id)
        throw new Error('Email provider rejected message');
      return data.id;
    },
  };
}
