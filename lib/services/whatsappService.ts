export interface WhatsAppResult {
  sent:     boolean
  waPhone?: string
  warning?: string
}

function resolveConfig() {
  const url      = process.env.EVOLUTION_API_URL
  const apiKey   = process.env.EVOLUTION_API_KEY
  const instance = process.env.EVOLUTION_INSTANCE
  return url && apiKey && instance ? { url, apiKey, instance } : null
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  return digits.startsWith('55') ? digits : `55${digits}`
}

export async function sendMessage(phone: string, text: string): Promise<WhatsAppResult> {
  const cfg = resolveConfig()
  if (!cfg) return { sent: false, warning: 'Evolution API não configurada' }

  const waPhone = normalizePhone(phone)

  const res = await fetch(`${cfg.url}/message/sendText/${cfg.instance}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json', apikey: cfg.apiKey },
    body:    JSON.stringify({ number: waPhone, text }),
  })

  if (!res.ok) {
    console.error('[whatsappService] Error:', res.status, await res.text())
    return { sent: false, warning: 'Falha ao enviar WhatsApp' }
  }

  return { sent: true, waPhone }
}
