import { z } from 'zod'

export const MAX_PROJECT_TEMPLATES = 5
export const MAX_TEMPLATE_STEPS = 30

export const templateStepSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().max(500).default(''),
})

export const projectTemplateSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(100),
  description: z.string().max(500).default(''),
  steps: z.array(templateStepSchema).min(1).max(MAX_TEMPLATE_STEPS),
  createdAt: z.string().default(''),
  createdByName: z.string().max(60).optional(),
})

export type TemplateStep = z.infer<typeof templateStepSchema>
export type ProjectTemplate = z.infer<typeof projectTemplateSchema>

export function templateId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return `TPL-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`
}

/**
 * Determines whether a user can create/use Project Templates (SOP):
 * - Personal tasks: ONLY active Gold Members.
 * - Office rooms:
 *   - Active Premium Office (tier === 'premium' && ownerPlan === 'gold'): EVERYONE with project permissions.
 *   - Expired Premium Office or Standard Office: ONLY users who are personally active Gold Members.
 */
export function canUseProjectTemplates(opts: {
  scope: 'personal' | 'room'
  userPlan: 'member' | 'gold'
  roomIsActivePremium?: boolean
}): boolean {
  if (opts.scope === 'personal') {
    return opts.userPlan === 'gold'
  }
  return Boolean(opts.roomIsActivePremium) || opts.userPlan === 'gold'
}

export function sanitizeTemplatesList(raw: unknown): ProjectTemplate[] {
  if (!Array.isArray(raw)) return []
  const result: ProjectTemplate[] = []
  for (const entry of raw) {
    const parsed = projectTemplateSchema.safeParse(entry)
    if (parsed.success) {
      result.push(parsed.data)
      if (result.length >= MAX_PROJECT_TEMPLATES) break
    }
  }
  return result
}
