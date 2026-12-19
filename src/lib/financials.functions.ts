import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { loadAnnualFinancials } from './financials.server';

export const getAnnualFinancials = createServerFn({ method: 'GET' })
  .inputValidator((input) => z.object({ symbol: z.string().regex(/^[A-Z.\-]{1,10}$/) }).parse(input))
  .handler(async ({ data }) => loadAnnualFinancials(data.symbol));
