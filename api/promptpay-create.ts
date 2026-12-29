import Stripe from 'stripe'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { STORE_CATALOG } from './_catalog.js'
import { verifyBearerUser } from './_firebaseAdmin.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const secretKey = process.env.STRIPE_SECRET_KEY
  if (!secretKey || !process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    res.status(503).json({
      code: 'PAYMENT_NOT_CONFIGURED',
      error:
        'PromptPay gateway is not configured on the server yet. Add STRIPE_SECRET_KEY and FIREBASE_SERVICE_ACCOUNT_JSON in Vercel Environment Variables.',
    })
    return
  }

  const user = await verifyBearerUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized: verified Firebase session required.' })
    return
  }

  const body =
    typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body ?? {})
  const productId = typeof body.productId === 'string' ? body.productId : ''
  const product = Object.prototype.hasOwnProperty.call(STORE_CATALOG, productId)
    ? STORE_CATALOG[productId]
    : undefined
  if (!product) {
    res.status(400).json({ error: 'Invalid productId.' })
    return
  }

  try {
    const appUrl =
      process.env.APP_URL?.trim().replace(/\/+$/, '') ||
      (req.headers.host ? `https://${req.headers.host}` : 'https://workhard-eta.vercel.app')
    const stripe = new Stripe(secretKey.trim())
    const intent = await stripe.paymentIntents.create({
      amount: product.priceThb * 100, // THB satang
      currency: 'thb',
      allowed_payment_method_types: ['promptpay'],
      confirm: true,
      return_url: `${appUrl}/dashboard`,
      payment_method_data: {
        type: 'promptpay',
        billing_details: {
          email: user.email,
        },
      },
      description: `WORKHARD — ${product.labelEn}`,
      metadata: {
        uid: user.uid,
        email: user.email,
        productId: product.id,
        priceThb: String(product.priceThb),
      },
    })

    const qr = intent.next_action?.promptpay_display_qr_code
    if (!qr) {
      res.status(502).json({
        error: 'Stripe did not return a PromptPay QR code. Ensure PromptPay is enabled in your Stripe Thailand dashboard.',
      })
      return
    }

    res.status(200).json({
      paymentIntentId: intent.id,
      amountThb: product.priceThb,
      productId: product.id,
      qrImagePng: qr.image_url_png || null,
      qrImageSvg: qr.image_url_svg || null,
      hostedUrl: qr.hosted_instructions_url || null,
      expiresAt: Date.now() + 15 * 60 * 1000,
    })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to create PromptPay QR'
    res.status(500).json({ error: message })
  }
}
