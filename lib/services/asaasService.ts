import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// ─── Asaas API types ──────────────────────────────────────────────────────────

interface AsaasErrorBody {
  errors: { code: string; description: string }[]
}

interface AsaasCustomer {
  id: string
  name: string
  mobilePhone: string
}

interface AsaasCustomerList {
  data: AsaasCustomer[]
  totalCount: number
}

interface AsaasPayment {
  id: string
  status: 'PENDING' | 'RECEIVED' | 'CONFIRMED' | 'OVERDUE' | 'REFUNDED' | 'CANCELLED'
  value: number        // BRL decimal (e.g. 45.00)
  invoiceUrl: string   // link da fatura Asaas
  dueDate: string      // YYYY-MM-DD
  externalReference: string
}

interface AsaasPixQrCode {
  encodedImage: string   // PNG em base64
  payload: string        // copia-e-cola
  expirationDate: string // ISO 8601
}

// ─── Public result type ───────────────────────────────────────────────────────

export interface PixChargeResult {
  paymentId: string
  paymentLink: string
  pixPayload: string
  pixQrCodeBase64: string
  expiresAt: string
  clientName: string
  clientPhone: string
  userId: string
}

// ─── Errors ───────────────────────────────────────────────────────────────────

export class AsaasError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number = 400,
  ) {
    super(message)
    this.name = 'AsaasError'
  }
}

// ─── HTTP client ──────────────────────────────────────────────────────────────

function asaasUrl(path: string): string {
  const base = process.env.ASAAS_API_URL
  if (!base) throw new AsaasError('ASAAS_API_URL não configurada', 'CONFIG_MISSING', 503)
  return `${base.replace(/\/$/, '')}${path}`
}

async function asaasFetch<T>(path: string, apiKey: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(asaasUrl(path), {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      access_token: apiKey,
      ...options.headers,
    },
  })

  if (!res.ok) {
    let message = `Asaas HTTP ${res.status}`
    try {
      const body: AsaasErrorBody = await res.json()
      message = body.errors?.[0]?.description ?? message
    } catch { /* not JSON */ }
    throw new AsaasError(message, 'ASAAS_ERROR', res.status)
  }

  return res.json() as Promise<T>
}

// ─── Customers ────────────────────────────────────────────────────────────────

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  return digits.startsWith('55') && digits.length > 11 ? digits.slice(2) : digits
}

async function findOrCreateCustomer(name: string, phone: string, apiKey: string): Promise<string> {
  const mobilePhone = normalizePhone(phone)
  const list = await asaasFetch<AsaasCustomerList>(
    `/customers?mobilePhone=${mobilePhone}&limit=1`,
    apiKey,
  )
  if (list.data.length > 0) return list.data[0].id

  const created = await asaasFetch<AsaasCustomer>('/customers', apiKey, {
    method: 'POST',
    body: JSON.stringify({ name, mobilePhone }),
  })
  return created.id
}

// ─── Payments ─────────────────────────────────────────────────────────────────

function dueDateFromScheduled(scheduledAt: string): string {
  const scheduled = new Date(scheduledAt)
  const now = new Date()
  const due = scheduled > now ? scheduled : new Date(now.getTime() + 86_400_000)
  return due.toISOString().split('T')[0]
}

async function createPayment(
  customerId: string,
  amountCents: number,
  description: string,
  externalReference: string,
  dueDate: string,
  apiKey: string,
): Promise<AsaasPayment> {
  return asaasFetch<AsaasPayment>('/payments', apiKey, {
    method: 'POST',
    body: JSON.stringify({
      customer: customerId,
      billingType: 'PIX',
      value: amountCents / 100,
      dueDate,
      description,
      externalReference,
    }),
  })
}

async function fetchPixQrCode(paymentId: string, apiKey: string): Promise<AsaasPixQrCode> {
  return asaasFetch<AsaasPixQrCode>(`/payments/${paymentId}/pixQrCode`, apiKey)
}

// ─── Main export ──────────────────────────────────────────────────────────────

export async function createPixCharge(
  appointmentId: string,
  options: { adminMode?: boolean } = {},
): Promise<PixChargeResult> {
  const supabase = options.adminMode ? createAdminClient() : createClient()

  const { data: apt, error } = await supabase
    .from('appointments')
    .select('id, user_id, client_name, client_phone, service, amount_cents, scheduled_at, status, payment_id, payment_link, pix_payload, pix_qr_code, pix_expires_at')
    .eq('id', appointmentId)
    .single()

  if (error || !apt) throw new AsaasError('Agendamento não encontrado', 'NOT_FOUND', 404)

  if (apt.status !== 'pending') {
    throw new AsaasError(`Agendamento "${apt.status}" não pode ser cobrado`, 'INVALID_STATUS', 409)
  }
  if (apt.amount_cents <= 0) {
    throw new AsaasError('Valor inválido', 'INVALID_AMOUNT', 422)
  }

  // Idempotent: return cached charge if already created
  if (apt.payment_id && apt.payment_link && apt.pix_payload && apt.pix_qr_code) {
    return {
      paymentId:       apt.payment_id,
      paymentLink:     apt.payment_link,
      pixPayload:      apt.pix_payload,
      pixQrCodeBase64: apt.pix_qr_code,
      expiresAt:       apt.pix_expires_at ?? '',
      clientName:      apt.client_name,
      clientPhone:     apt.client_phone,
      userId:          apt.user_id,
    }
  }

  // Per-user key only — configure in /configuracoes/asaas
  const admin = createAdminClient()
  const { data: userRow } = await admin.from('users').select('asaas_api_key').eq('id', apt.user_id).single()
  const apiKey = userRow?.asaas_api_key
  if (!apiKey) throw new AsaasError('Chave Asaas não configurada. Acesse Configurações → Integração Asaas.', 'CONFIG_MISSING', 503)

  const customerId = await findOrCreateCustomer(apt.client_name, apt.client_phone, apiKey)
  const dueDate    = dueDateFromScheduled(apt.scheduled_at)
  const payment    = await createPayment(customerId, apt.amount_cents, `${apt.service} — Frosty Pay`, apt.id, dueDate, apiKey)
  const pix        = await fetchPixQrCode(payment.id, apiKey)

  const { error: updateError } = await supabase
    .from('appointments')
    .update({
      payment_id:     payment.id,
      payment_link:   payment.invoiceUrl,
      pix_payload:    pix.payload,
      pix_qr_code:    pix.encodedImage,
      pix_expires_at: pix.expirationDate,
    })
    .eq('id', appointmentId)

  if (updateError) {
    console.error('[asaasService] Falha ao persistir payment:', updateError)
    throw new AsaasError('Cobrança criada mas não foi possível salvar.', 'PERSIST_ERROR', 500)
  }

  return {
    paymentId:       payment.id,
    paymentLink:     payment.invoiceUrl,
    pixPayload:      pix.payload,
    pixQrCodeBase64: pix.encodedImage,
    expiresAt:       pix.expirationDate,
    clientName:      apt.client_name,
    clientPhone:     apt.client_phone,
    userId:          apt.user_id,
  }
}
