import { Resend } from 'resend'

const FROM = process.env.EMAIL_FROM ?? 'Frosty Pay <onboarding@resend.dev>'

function client() {
  const key = process.env.RESEND_API_KEY
  if (!key) return null
  return new Resend(key)
}

function brtTime(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit',
  })
}

function brl(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100)
}

export async function sendPaymentConfirmedEmail(opts: {
  to: string
  clientName: string
  service: string
  amountCents: number
  scheduledAt: string
}) {
  const resend = client()
  if (!resend) return

  await resend.emails.send({
    from: FROM,
    to: opts.to,
    subject: `✅ Pagamento confirmado — ${opts.service}`,
    text: [
      `Pagamento recebido!`,
      ``,
      `Cliente: ${opts.clientName}`,
      `Serviço: ${opts.service}`,
      `Valor:   ${brl(opts.amountCents)}`,
      `Data:    ${brtTime(opts.scheduledAt)}`,
      ``,
      `— Frosty Pay`,
    ].join('\n'),
  }).catch(err => console.error('[email] sendPaymentConfirmedEmail:', err))
}

export async function sendReminderEmail(opts: {
  to: string
  clientName: string
  service: string
  businessName: string
  scheduledAt: string
}) {
  const resend = client()
  if (!resend) return

  const time = new Date(opts.scheduledAt).toLocaleTimeString('pt-BR', {
    hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo',
  })

  await resend.emails.send({
    from: FROM,
    to: opts.to,
    subject: `⏰ Lembrete — ${opts.service} em 2 horas`,
    text: [
      `Olá, ${opts.clientName}!`,
      ``,
      `Seu agendamento está chegando:`,
      ``,
      `Serviço: ${opts.service}`,
      `Horário: ${time}`,
      `Local:   ${opts.businessName}`,
      ``,
      `— Frosty Pay`,
    ].join('\n'),
  }).catch(err => console.error('[email] sendReminderEmail:', err))
}
