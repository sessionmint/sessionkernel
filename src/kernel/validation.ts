import { z } from 'zod';

import { APP_IDS } from './types';

export const appIdSchema = z.enum(APP_IDS);

export const txSigSchema = z.string().min(1);

export const claimRequestSchema = z.object({
  txSig: txSigSchema,
  metadata: z.record(z.unknown()).optional(),
});

export const buySeatRequestSchema = z.object({
  txSig: txSigSchema,
});

export const panelBuyRequestSchema = z.object({
  txSig: txSigSchema,
  currency: z.enum(['SOL', 'MINSTR']),
});

export const nonceRequestSchema = z.object({
  action: z.enum([
    'SET_STREAM_URL',
    'SET_SEAT_COUNT',
    'SET_PRICING',
    'SET_LAYOUT_MODE',
  ]),
  payloadHash: z.string().min(1),
});

const panelSetStreamUrlSchema = z.object({
  streamUrl: z.string().min(1),
});

const panelSetSeatCountSchema = z.object({
  seatCount: z.number().int().min(1).max(4),
});

const panelSetPricingSchema = z.object({
  seatPriceLamports: z.number().int().nonnegative(),
  sessionStatePriceLamports: z.number().int().nonnegative(),
  panelLeasePriceLamports: z.number().int().nonnegative(),
  panelLeaseMinstrAmountRaw: z.string().min(1),
});

const panelSetLayoutSchema = z.object({
  layoutMode: z.enum(['STREAM_MAIN', 'STATE_MAIN']),
});

export const panelUpdateRequestSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('SET_STREAM_URL'),
    payload: panelSetStreamUrlSchema,
  }),
  z.object({
    action: z.literal('SET_SEAT_COUNT'),
    payload: panelSetSeatCountSchema,
  }),
  z.object({
    action: z.literal('SET_PRICING'),
    payload: panelSetPricingSchema,
  }),
  z.object({
    action: z.literal('SET_LAYOUT_MODE'),
    payload: panelSetLayoutSchema,
  }),
]);

export const panelSignedRequestSchema = z.object({
  wallet: z.string().min(1),
  signature: z.string().min(1),
  message: z.string().min(1),
  request: panelUpdateRequestSchema,
});

export const webhookEnsureRequestSchema = z.object({
  appId: appIdSchema,
  webhookId: z.string().optional(),
  callbackUrl: z.string().min(1),
  accountAddresses: z.array(z.string().min(1)),
});
