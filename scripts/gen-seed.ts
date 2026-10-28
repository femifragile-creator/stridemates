// Regenerates supabase/seed.sql from src/lib/areas.ts. Run: node scripts/gen-seed.ts
import { writeFileSync } from 'node:fs';
import { AREAS } from '../src/lib/areas.ts';
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const rows = AREAS.map((a) => `  (${q(a.id)}, ${q(a.city)}, ${q(a.name)}, ${a.lat}, ${a.lng})`).join(',\n');
writeFileSync('supabase/seed.sql',
`-- Launch neighbourhoods (generated from src/lib/areas.ts by scripts/gen-seed.ts).
-- Coordinates are approximate neighbourhood centres. Check them before launch.
insert into public.areas (id, city, name, lat, lng) values
${rows}
on conflict (id) do update set city = excluded.city, name = excluded.name, lat = excluded.lat, lng = excluded.lng;
`);
