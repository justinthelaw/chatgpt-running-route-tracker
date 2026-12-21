import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

export async function startWorker(t, outboundService = () => new Response(null, { status: 503 })) {
  const root = resolve('dist/server');
  const config = JSON.parse(await readFile(resolve(root, 'wrangler.json'), 'utf8'));
  const files = (await readdir(root, { recursive: true }))
    .filter(file => /\.m?js$/.test(file) && file !== 'index.js');
  const modules = ['index.js', ...files].map(file => ({ type: 'ESModule', path: resolve(root, file) }));
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules, modulesRoot: root, compatibilityDate: config.compatibility_date,
    compatibilityFlags: config.compatibility_flags, d1Databases: ['DB'], outboundService, cf: false,
    assets: { directory: 'dist/client', binding: 'ASSETS', routerConfig: { has_user_worker: true } },
  }));
  t.after(() => mf.dispose());
  const database = await mf.getD1Database('DB');
  for (const file of (await readdir('drizzle')).filter(file => file.endsWith('.sql')).sort()) {
    const sql = await readFile(resolve('drizzle', file), 'utf8');
    for (const statement of sql.split('--> statement-breakpoint')) await database.prepare(statement).run();
  }
  return { mf, database };
}
