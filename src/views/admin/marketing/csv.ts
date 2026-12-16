/** Splits CSV text into rows, handling quoted fields, doubled quotes and newlines inside quotes. */
const rowsOf = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',' || ch === ';' || ch === '\t') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const find = (header: string[], names: string[]) => header.findIndex((h) => names.includes(h.trim().toLowerCase().replace(/[\s_-]+/g, '')));

/**
 * Reads a subscriber CSV. It needs an email column (or a header-less file whose first column is emails);
 * name, first/last name and tags columns are optional. Tags inside one cell are split on | or ,.
 */
export const parseCsv = (text: string) => {
  const all = rowsOf(text);
  if (!all.length) return { rows: [], skipped: 0 };
  const header = all[0];
  let emailCol = find(header, ['email', 'emailaddress', 'e-mail', 'mail']);
  let body = all.slice(1);
  if (emailCol < 0) {
    if (!EMAIL.test(header[0]?.trim() ?? '')) throw new Error('No "email" column found in the first row.');
    emailCol = 0;
    body = all;
  }
  const nameCol = find(header, ['name', 'fullname']);
  const firstCol = find(header, ['firstname', 'first']);
  const lastCol = find(header, ['lastname', 'last', 'surname']);
  const tagsCol = find(header, ['tags', 'tag', 'labels']);

  let skipped = 0;
  const rows: { email: string; name?: string; tags?: string[] }[] = [];
  for (const r of body) {
    const email = (r[emailCol] ?? '').trim();
    if (!email) {
      skipped++;
      continue;
    }
    const name = (nameCol >= 0 ? r[nameCol] : [firstCol >= 0 ? r[firstCol] : '', lastCol >= 0 ? r[lastCol] : ''].join(' '))?.trim();
    const tags = tagsCol >= 0 ? (r[tagsCol] ?? '').split(/[|,]/).map((t) => t.trim()).filter(Boolean) : undefined;
    rows.push({ email, name: name || undefined, tags: tags?.length ? tags : undefined });
  }
  return { rows, skipped };
};
