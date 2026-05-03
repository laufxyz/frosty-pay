import { createAdminClient } from '@/lib/supabase/admin'
import { AsaasError } from './asaasService'

// ─── Platform key — never uses per-user key ───────────────────────────────────

function platformKey(): string {
  const key = process.env.ASAAS_API_KEY
  if (!key) throw new AsaasError('ASAAS_API_KEY não configurada', 'CONFIG_MISSING', 503)
  return key
}

// ─── HTTP client ──────────────────────────────────────────────────────────────

async function asaasFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const base = process.env.ASAAS_API_URL
  if (!base) throw new AsaasError('ASAAS_API_URL não configurada', 'CONFIG_MISSING', 503)

  const res = await fetch(`${base.replace(/\/$/, '')}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      access_token: platformKey(),
      ...options.headers,
    },
  })

  if (!res.ok) {
    let message = `Asaas HTTP ${res.status}`
    try {
      const body = await res.json() as { errors?: { description: string }[] }
      message = body.errors?.[0]?.description ?? message
    } catch { /* not JSON */ }
    throw new AsaasError(message, 'ASAAS_ERROR', res.status)
  }

  return res.json() as Promise<T>
}

// ─── Customers ────────────────────────────────────────────────────────────────

async function findOrCreateCustomer(name: string, email: string): Promise<string> {
  const list = await asaasFetch<{ data: { id: string }[] }>(
    `/customers?email=${encodeURIComponent(email)}&limit=1`,
  )
  if (list.data.length > 0) return list.data[0].id

  const created = await asaasFetch<{ id: string }>('/customers', {
    method: 'POST',
    body: JSON.stringify({ name, email }),
  })
  return created.id
}

// ─── Export ───────────────────────────────────────────────────────────────────

export interface PlatformChargeResult {
  paymentId:   string
  paymentLink: string
  pixPayload:  string
  expiresAt:   string
}

export async function createPlatformCharge(
  userId: string,
  amountCents: number,
  description: string,
): Promise<PlatformChargeResult> {
  const admin = createAdminClient()
  const { data: user } = await admin
    .from('users')
    .select('full_name, email')
    .eq('id', userId)
    .single()

  if (!user) throw new AsaasError('Usuário não encontrado', 'NOT_FOUND', 404)

  const customerId = await findOrCreateCustomer(user.full_name, user.email)

  const dueDate = new Date(Date.now() + 86_400_000).toISOString().split('T')[0]

  const payment = await asaasFetch<{ id: string; invoiceUrl: string }>('/payments', {
    method: 'POST',
    body: JSON.stringify({
      customer:          customerId,
      billingType:       'PIX',
      value:             amountCents / 100,
      dueDate,
      description,
      externalReference: `platform:${userId}`,
    }),
  })

  const pix = await asaasFetch<{ payload: string; expirationDate: string }>(
    `/payments/${payment.id}/pixQrCode`,
  )

  return {
    paymentId:   payment.id,
    paymentLink: payment.invoiceUrl,
    pixPayload:  pix.payload,
    expiresAt:   pix.expirationDate,
  }
}
