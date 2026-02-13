import { z } from 'zod';

import { APP_IDS } from './types';

export const appIdSchema = z.enum(APP_IDS);