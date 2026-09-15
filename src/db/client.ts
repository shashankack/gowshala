import { drizzle } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import { cacheForRequest } from "vinext/cache";

import * as schema from "./schema";

export const getDb = cacheForRequest(() => drizzle(env.DB, { schema }));

export type Db = ReturnType<typeof getDb>;
