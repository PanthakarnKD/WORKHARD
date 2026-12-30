import { describe, expect, it } from 'vitest'
import {
  canUseProjectTemplates,
  MAX_PROJECT_TEMPLATES,
  sanitizeTemplatesList,
  templateId,
} from './projectTemplates'

describe('projectTemplates eligibility and sanitization', () => {
  it('allows personal templates ONLY for Gold Members', () => {
    expect(
      canUseProjectTemplates({ scope: 'personal', userPlan: 'gold' }),
    ).toBe(true)
    expect(
      canUseProjectTemplates({ scope: 'personal', userPlan: 'member' }),
    ).toBe(false)
  })

  it('allows room templates for everyone in active Premium Office', () => {
    expect(
      canUseProjectTemplates({
        scope: 'room',
        userPlan: 'member',
        roomIsActivePremium: true,
      }),
    ).toBe(true)
    expect(
      canUseProjectTemplates({
        scope: 'room',
        userPlan: 'gold',
        roomIsActivePremium: true,
      }),
    ).toBe(true)
  })

  it('blocks non-gold users in expired Premium or Standard Office, but allows Gold Members', () => {
    expect(
      canUseProjectTemplates({
        scope: 'room',
        userPlan: 'member',
        roomIsActivePremium: false,
      }),
    ).toBe(false)
    expect(
      canUseProjectTemplates({
        scope: 'room',
        userPlan: 'gold',
        roomIsActivePremium: false,
      }),
    ).toBe(true)
  })

  it('caps sanitized templates strictly at 5 and drops invalid entries', () => {
    const raw = Array.from({ length: 8 }, (_, idx) => ({
      id: templateId(),
      name: `SOP #${idx + 1}`,
      description: 'Reusable workflow',
      steps: [{ name: 'Step 1', description: '' }],
      createdAt: '2026-12-30T00:00:00.000Z',
    }))
    const withInvalid = [
      { id: 'bad', name: '', steps: [] },
      ...raw,
    ]
    const clean = sanitizeTemplatesList(withInvalid)
    expect(clean).toHaveLength(MAX_PROJECT_TEMPLATES)
    expect(clean[0].name).toBe('SOP #1')
    expect(clean[4].name).toBe('SOP #5')
  })
})
