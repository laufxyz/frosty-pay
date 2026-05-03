import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createPixCharge, AsaasError as PaymentServiceError } from '@/lib/services/asaasService'
import { sendMessage as sendWhatsApp } from '@/lib/services/whatsappService'

// ─── Config ───────────────────────────────────────────────────────────────────

const MODEL = 'claude-sonnet-4-6'
const MAX_HISTORY = 20  // últimas 20 mensagens por conversa (~10 turnos)

// ─── Conversation persistence (Supabase) ──────────────────────────────────────

async function loadHistory(businessId: string, clientPhone: string): Promise<Anthropic.MessageParam[]> {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('bot_conversations')
    .select('messages')
    .eq('business_id', businessId)
    .eq('client_phone', clientPhone)
    .single()
  return (data?.messages as Anthropic.MessageParam[]) ?? []
}

async function saveHistory(
  businessId: string,
  clientPhone: string,
  messages: Anthropic.MessageParam[],
): Promise<void> {
  const supabase = createAdminClient()
  await supabase
    .from('bot_conversations')
    .upsert(
      { business_id: businessId, client_phone: clientPhone, messages },
      { onConflict: 'business_id,client_phone' },
    )
}

// ─── Evolution API types ───────────────────────────────────────────────────────

interface EvolutionMessage {
  conversation?: string
  extendedTextMessage?: { text: string }
}

interface EvolutionData {
  key: { remoteJid: string; fromMe: boolean; id: string }
  message?: EvolutionMessage
  messageType: string
  pushName?: string
}

interface EvolutionWebhookBody {
  event: string
  instance: string
  data: EvolutionData
}

// ─── Tool definitions ──────────────────────────────────────────────────────────

const TOOLS: Anthropic.Tool[] = [
  {
    name: 'consultar_servicos',
    description:
      'Lista todos os serviços disponíveis com nome, preço e duração. Use quando o cliente perguntar o que está disponível ou quanto custa.',
    input_schema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'consultar_horarios_disponiveis',
    description:
      'Consulta os horários livres para agendamento em uma data específica.',
    input_schema: {
      type: 'object',
      properties: {
        data: {
          type: 'string',
          description: 'Data no formato YYYY-MM-DD. Omita para consultar hoje.',
        },
      },
      required: [],
    },
  },
  {
    name: 'criar_agendamento',
    description:
      'Cria um novo agendamento após o cliente confirmar nome, serviço, data e horário.',
    input_schema: {
      type: 'object',
      properties: {
        client_name:  { type: 'string', description: 'Nome completo do cliente.' },
        service_name: { type: 'string', description: 'Nome exato do serviço escolhido.' },
        scheduled_at: {
          type: 'string',
          description: 'Data e hora ISO 8601 com fuso (ex: 2025-05-20T10:00:00-03:00).',
        },
        amount_cents: { type: 'number', description: 'Valor do serviço em centavos.' },
      },
      required: ['client_name', 'service_name', 'scheduled_at', 'amount_cents'],
    },
  },
  {
    name: 'gerar_link_pagamento',
    description:
      'Gera o link de pagamento PIX para um agendamento. Use somente após criar_agendamento.',
    input_schema: {
      type: 'object',
      properties: {
        appointment_id: {
          type: 'string',
          description: 'ID do agendamento retornado por criar_agendamento.',
        },
      },
      required: ['appointment_id'],
    },
  },
]

// ─── Helpers ───────────────────────────────────────────────────────────────────

function extractPhone(jid: string): string {
  return jid.split('@')[0]
}

function extractText(msg?: EvolutionMessage): string | null {
  if (!msg) return null
  return msg.conversation ?? msg.extendedTextMessage?.text ?? null
}

// ─── Tool execution ────────────────────────────────────────────────────────────

async function execTool(
  name: string,
  input: Record<string, unknown>,
  userId: string,
  clientPhone: string,
): Promise<string> {
  const supabase = createAdminClient()

  // ── consultar_servicos ─────────────────────────────────────────────────────
  if (name === 'consultar_servicos') {
    const { data } = await supabase
      .from('services')
      .select('name, price_cents, duration_minutes, emoji')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('name')

    if (!data?.length) return 'Nenhum serviço cadastrado no momento.'

    return data
      .map((s) => {
        const price = (s.price_cents / 100).toLocaleString('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        })
        return `${s.emoji ?? '•'} ${s.name} — ${price} (${s.duration_minutes}min)`
      })
      .join('\n')
  }

  // ── consultar_horarios_disponiveis ─────────────────────────────────────────
  if (name === 'consultar_horarios_disponiveis') {
    const dateStr =
      (input.data as string | undefined) ??
      new Date().toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 10)

    const dayStart = new Date(`${dateStr}T00:00:00-03:00`)
    const dayEnd   = new Date(`${dateStr}T23:59:59-03:00`)

    const { data: booked } = await supabase
      .from('appointments')
      .select('scheduled_at')
      .eq('user_id', userId)
      .not('status', 'in', '(cancelled,no_show)')
      .gte('scheduled_at', dayStart.toISOString())
      .lte('scheduled_at', dayEnd.toISOString())

    // Convert booked times to BRT hours
    const bookedHours = new Set(
      booked?.map((a) => {
        const d = new Date(a.scheduled_at)
        return ((d.getUTCHours() - 3 + 24) % 24)
      }) ?? []
    )

    const available: string[] = []
    for (let h = 9; h < 18; h++) {
      if (!bookedHours.has(h)) available.push(`${String(h).padStart(2, '0')}:00`)
    }

    const [y, m, d] = dateStr.split('-').map(Number)
    const dateLabel = new Date(y, m - 1, d).toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
    })

    if (!available.length) return `Não há horários disponíveis em ${dateLabel}.`
    return `Horários livres em ${dateLabel}:\n${available.map((h) => `• ${h}`).join('\n')}`
  }

  // ── criar_agendamento ──────────────────────────────────────────────────────
  if (name === 'criar_agendamento') {
    const { data: apt, error } = await supabase
      .from('appointments')
      .insert({
        user_id:      userId,
        client_name:  input.client_name  as string,
        client_phone: clientPhone,
        service:      input.service_name as string,
        scheduled_at: input.scheduled_at as string,
        amount_cents: input.amount_cents as number,
        status:       'pending',
      })
      .select('id, scheduled_at')
      .single()

    if (error || !apt) {
      console.error('[bot] criar_agendamento error:', error)
      return 'Não foi possível criar o agendamento. Tente novamente.'
    }

    const dt = new Date(apt.scheduled_at).toLocaleString('pt-BR', {
      weekday: 'long',
      day:     '2-digit',
      month:   'long',
      hour:    '2-digit',
      minute:  '2-digit',
      timeZone: 'America/Sao_Paulo',
    })

    return JSON.stringify({
      appointment_id: apt.id,
      confirmacao: `Agendamento marcado para ${dt}.`,
    })
  }

  // ── gerar_link_pagamento ───────────────────────────────────────────────────
  if (name === 'gerar_link_pagamento') {
    try {
      const charge = await createPixCharge(input.appointment_id as string, { adminMode: true })
      return JSON.stringify({
        payment_link:   charge.paymentLink,
        pix_copia_cola: charge.pixPayload,
      })
    } catch (e) {
      if (e instanceof PaymentServiceError) return `Erro ao gerar PIX: ${e.message}`
      return 'Erro interno ao gerar o pagamento PIX.'
    }
  }

  return 'Ferramenta desconhecida.'
}

// ─── Claude agent loop ─────────────────────────────────────────────────────────

async function runAgentLoop(
  messages: Anthropic.MessageParam[],
  systemPrompt: string,
  userId: string,
  clientPhone: string,
): Promise<{ finalText: string; updatedMessages: Anthropic.MessageParam[] }> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  let currentMessages = [...messages]

  for (let iteration = 0; iteration < 8; iteration++) {
    const response = await anthropic.messages.create({
      model:      MODEL,
      max_tokens: 1024,
      system:     systemPrompt,
      tools:      TOOLS,
      messages:   currentMessages,
    })

    currentMessages = [
      ...currentMessages,
      { role: 'assistant' as const, content: response.content },
    ]

    if (response.stop_reason !== 'tool_use') {
      const finalText = response.content
        .filter((b): b is Anthropic.TextBlock => b.type === 'text')
        .map((b) => b.text)
        .join('')
      return { finalText, updatedMessages: currentMessages }
    }

    // Execute all tool calls in this turn
    const toolUseBlocks = response.content.filter(
      (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use'
    )

    const toolResults: Anthropic.ToolResultBlockParam[] = await Promise.all(
      toolUseBlocks.map(async (tool) => ({
        type:        'tool_result' as const,
        tool_use_id: tool.id,
        content:     await execTool(
          tool.name,
          tool.input as Record<string, unknown>,
          userId,
          clientPhone
        ),
      }))
    )

    currentMessages = [
      ...currentMessages,
      { role: 'user' as const, content: toolResults },
    ]
  }

  // Safety: max iterations reached
  return {
    finalText: 'Não consegui concluir a operação. Por favor, tente novamente.',
    updatedMessages: currentMessages,
  }
}

// ─── Route handler ─────────────────────────────────────────────────────────────

export async function POST(request: Request) {
  // ── 1. Validate webhook secret ─────────────────────────────────────────────

  const webhookSecret = process.env.EVOLUTION_WEBHOOK_SECRET
  if (webhookSecret) {
    const received = request.headers.get('x-webhook-secret')
    if (received !== webhookSecret) {
      console.warn('[bot] Webhook secret inválido — requisição descartada')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  // ── 2. Parse body ──────────────────────────────────────────────────────────

  let body: EvolutionWebhookBody
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Payload inválido' }, { status: 400 })
  }

  const { event, instance, data } = body

  // ── 3. Filter irrelevant events ────────────────────────────────────────────

  if (event !== 'messages.upsert')            return NextResponse.json({ received: true })
  if (data?.key?.fromMe)                      return NextResponse.json({ received: true })
  if (data?.messageType === 'protocolMessage') return NextResponse.json({ received: true })

  const text = extractText(data?.message)
  if (!text?.trim()) return NextResponse.json({ received: true })

  // ── 4. Validate instance ───────────────────────────────────────────────────

  const expectedInstance = process.env.EVOLUTION_INSTANCE
  if (expectedInstance && instance !== expectedInstance) {
    return NextResponse.json({ error: 'Instância inválida' }, { status: 403 })
  }

  // ── 4. Extract sender info ─────────────────────────────────────────────────

  const clientPhone = extractPhone(data.key.remoteJid)
  const clientName  = data.pushName ?? 'Cliente'

  // ── 5. Get business user ───────────────────────────────────────────────────

  const businessUserId = process.env.BUSINESS_USER_ID
  if (!businessUserId) {
    console.error('[bot] BUSINESS_USER_ID não configurado no .env.local')
    return NextResponse.json({ error: 'Bot não configurado' }, { status: 503 })
  }

  // ── 6. Load business context ───────────────────────────────────────────────

  const supabase = createAdminClient()
  const { data: profile } = await supabase
    .from('users')
    .select('business_name')
    .eq('id', businessUserId)
    .single()

  const businessName = profile?.business_name ?? 'nosso estabelecimento'
  const today = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day:     '2-digit',
    month:   'long',
    year:    'numeric',
    timeZone: 'America/Sao_Paulo',
  })

  const systemPrompt = `Você é o assistente inteligente de agendamentos de "${businessName}".

Você ajuda clientes a:
1. Consultar serviços disponíveis e preços
2. Verificar horários livres para agendamento
3. Criar agendamentos após confirmação
4. Receber o link de pagamento PIX

Regras importantes:
- Fale sempre em Português do Brasil, de forma amigável e profissional.
- Antes de criar um agendamento, confirme explicitamente: nome, serviço, data e horário.
- Após criar um agendamento, ofereça gerar o link de pagamento PIX imediatamente.
- Ao enviar o link PIX, formate a mensagem com o link de fatura E o código PIX copia-e-cola.
- Se o cliente perguntar algo fora do escopo de agendamentos, redirecione educadamente.
- Horário de funcionamento: segunda a sábado, das 09h às 18h.
- Hoje é ${today} (horário de Brasília).
- O cliente nesta conversa é: ${clientName} (${clientPhone}).`

  // ── 7. Load and update conversation history ────────────────────────────────

  const history = await loadHistory(businessUserId, clientPhone)

  const messagesWithNew: Anthropic.MessageParam[] = [
    ...history,
    { role: 'user', content: text },
  ]

  // ── 8. Run Claude agent loop ───────────────────────────────────────────────

  try {
    const { finalText, updatedMessages } = await runAgentLoop(
      messagesWithNew,
      systemPrompt,
      businessUserId,
      clientPhone,
    )

    // Persist trimmed history to Supabase
    await saveHistory(businessUserId, clientPhone, updatedMessages.slice(-MAX_HISTORY))

    // Send Claude's response back via WhatsApp
    if (finalText) await sendWhatsApp(clientPhone, finalText)

    return NextResponse.json({ received: true, handled: true })
  } catch (e) {
    console.error('[bot] Agent loop error:', e)
    await sendWhatsApp(
      clientPhone,
      'Desculpe, tive um problema técnico. Por favor, tente novamente em instantes.'
    )
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
