import { z } from 'zod';

const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/; // "HH:MM" 24h

const slotSchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    startTime: z.string().regex(timeRe, 'startTime must be HH:MM'),
    endTime: z.string().regex(timeRe, 'endTime must be HH:MM'),
    isAvailable: z.boolean().optional().default(true),
  })
  .refine((s) => s.startTime < s.endTime, { message: 'startTime must be before endTime' });

// Full weekly set is sent every time (replace-all).
export const availabilitySchema = z.object({ slots: z.array(slotSchema) });
export type AvailabilityInput = z.infer<typeof availabilitySchema>;

// The services this provider offers (replace-all).
export const offeredServicesSchema = z.object({ serviceIds: z.array(z.number().int().positive()) });
export type OfferedServicesInput = z.infer<typeof offeredServicesSchema>;
