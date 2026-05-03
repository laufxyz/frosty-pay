export type BusinessType =
  | 'barbearia'
  | 'clinica_estetica'
  | 'consultorio_medico'
  | 'escritorio'
  | 'outro'

export interface BusinessConfig {
  label: string
  tone: 'casual' | 'formal' | 'amigavel' | 'neutro'
  message: (name: string, link: string) => string
}

export const businessConfigs: Record<BusinessType, BusinessConfig> = {
  barbearia: {
    label: 'Barbearia',
    tone: 'casual',
    message: (name, link) =>
      `E aí, ${name}! 💈 Tudo certo pro seu horário? Para garantir sua vaga, é só confirmar com o pagamento pelo link abaixo. Rápido e sem burocracia!\n\n👉 ${link}\n\nQualquer dúvida, chama aqui. Te esperamos!`,
  },

  clinica_estetica: {
    label: 'Clínica de Estética',
    tone: 'amigavel',
    message: (name, link) =>
      `Olá, ${name}! ✨ Estamos ansiosos para o seu atendimento. Para confirmar seu horário, realize o pagamento pelo link abaixo — é simples e seguro.\n\n💳 ${link}\n\nCaso precise reagendar, entre em contato com antecedência. Até breve!`,
  },

  consultorio_medico: {
    label: 'Consultório Médico',
    tone: 'formal',
    message: (name, link) =>
      `Prezado(a) ${name}, confirmamos sua consulta agendada. Para garantir sua reserva, solicitamos a confirmação através do pagamento no link a seguir:\n\n🔗 ${link}\n\nEm caso de cancelamento, pedimos que nos avise com pelo menos 24 horas de antecedência. Obrigado.`,
  },

  escritorio: {
    label: 'Escritório',
    tone: 'formal',
    message: (name, link) =>
      `Prezado(a) ${name}, confirmamos o agendamento de sua reunião/consulta. Solicitamos a confirmação mediante pagamento pelo link abaixo:\n\n📎 ${link}\n\nPara reagendamentos, entre em contato com nosso time. Agradecemos a preferência.`,
  },

  outro: {
    label: 'Outro',
    tone: 'neutro',
    message: (name, link) =>
      `Olá, ${name}! Seu horário está confirmado. Para finalizar a reserva, realize o pagamento pelo link:\n\n${link}\n\nQualquer dúvida, entre em contato. Obrigado!`,
  },
}

export function getBusinessConfig(type: BusinessType): BusinessConfig {
  return businessConfigs[type] ?? businessConfigs.outro
}
