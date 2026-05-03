'use client'

import { useState } from 'react'
import type { BusinessType } from '@/lib/config/businessConfig'
import WelcomeStep from '@/components/onboarding/dark/WelcomeStep'
import BusinessTypeStep from '@/components/onboarding/dark/BusinessTypeStep'
import SmartSetupStep from '@/components/onboarding/dark/SmartSetupStep'
import MessagePreviewStep from '@/components/onboarding/dark/MessagePreviewStep'

type StepIndex = 0 | 1 | 2 | 3

const TOTAL_STEPS = 3

interface OnboardingState {
  businessType: BusinessType | null
}

export default function OnboardingPage() {
  const [step, setStep] = useState<StepIndex>(0)
  const [state, setState] = useState<OnboardingState>({ businessType: null })

  const goTo = (next: StepIndex) => setStep(next)

  return (
    <main className="relative min-h-screen overflow-hidden">
      {step === 0 && (
        <WelcomeStep onNext={() => goTo(1)} />
      )}

      {step === 1 && (
        <BusinessTypeStep
          selected={state.businessType}
          onSelect={(type) => setState((s) => ({ ...s, businessType: type }))}
          onNext={() => goTo(2)}
          onBack={() => goTo(0)}
          currentStep={1}
          totalSteps={TOTAL_STEPS}
        />
      )}

      {step === 2 && (
        <SmartSetupStep onComplete={() => goTo(3)} />
      )}

      {step === 3 && state.businessType && (
        <MessagePreviewStep
          businessType={state.businessType}
          onBack={() => goTo(1)}
        />
      )}
    </main>
  )
}
