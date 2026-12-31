/**
 * Centralized Legal & Data Controller Configuration for WORKHARD (Thailand PDPA & Tax compliance).
 * Override any field via Vite environment variables (VITE_OPERATOR_NAME, VITE_OPERATOR_ADDRESS,
 * VITE_LEGAL_EMAIL, VITE_TAX_ID) before production deployment.
 */
export const TERMS_VERSION = '2026-12-31'

export const LEGAL_OPERATOR = {
  brandName: 'WORKHARD by pasework',
  legalName:
    (import.meta.env.VITE_OPERATOR_NAME as string | undefined)?.trim() ||
    'ผู้ให้บริการแพลตฟอร์ม WORKHARD by pasework (บุคคลธรรมดา / โปรดระบุชื่อ-สกุลหรือชื่อนิติบุคคลจริงใน VITE_OPERATOR_NAME)',
  legalNameEn:
    (import.meta.env.VITE_OPERATOR_NAME_EN as string | undefined)?.trim() ||
    'WORKHARD by pasework Operator (set legal entity/individual name via VITE_OPERATOR_NAME_EN)',
  address:
    (import.meta.env.VITE_OPERATOR_ADDRESS as string | undefined)?.trim() ||
    'ประเทศไทย (โปรดระบุที่อยู่ติดต่อจริงใน VITE_OPERATOR_ADDRESS)',
  addressEn:
    (import.meta.env.VITE_OPERATOR_ADDRESS_EN as string | undefined)?.trim() ||
    'Thailand (set official contact address via VITE_OPERATOR_ADDRESS_EN)',
  legalEmail:
    (import.meta.env.VITE_LEGAL_EMAIL as string | undefined)?.trim() ||
    'privacy@pasework.com',
  supportEmail:
    (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined)?.trim() ||
    'support@pasework.com',
  taxId:
    (import.meta.env.VITE_TAX_ID as string | undefined)?.trim() || '',
} as const
