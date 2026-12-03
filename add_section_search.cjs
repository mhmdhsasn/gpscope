const fs = require('fs');
const p = './src/components/SectionScreen.tsx';
let code = fs.readFileSync(p, 'utf8');

if (!code.includes('const [searchQuery, setSearchQuery]')) {
  // 1. Add searchQuery state
  code = code.replace(
    "const [selectedSubcategoryKey, setSelectedSubcategoryKey] = useState<string>('all');",
    "const [selectedSubcategoryKey, setSelectedSubcategoryKey] = useState<string>('all');\n  const [searchQuery, setSearchQuery] = useState<string>('');"
  );

  // 2. Reset searchQuery when section changes
  code = code.replace(
    "setSelectedSubcategoryKey('all');",
    "setSelectedSubcategoryKey('all');\n    setSearchQuery('');"
  );

  // 3. Filter visibleGroups by searchQuery
  code = code.replace(
    /const visibleGroups = useMemo\(\(\) => \{\s*if \(activeSubcategoryKey === 'all'\) return subcategoryGroups;\s*return subcategoryGroups\.filter\(\(g\) => g\.key === activeSubcategoryKey\);\s*\}, \[activeSubcategoryKey, subcategoryGroups\]\);/,
    `const visibleGroups = useMemo(() => {
    const base =
      activeSubcategoryKey === 'all'
        ? subcategoryGroups
        : subcategoryGroups.filter((g) => g.key === activeSubcategoryKey);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => {
          const en = (item.title?.en || '').toLowerCase();
          const ar = (item.title?.ar || '').toLowerCase();
          return en.includes(q) || ar.includes(q);
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [activeSubcategoryKey, subcategoryGroups, searchQuery]);`
  );

  // 4. Insert clean editorial search input right before the tablist
  const searchBarJsx = `{/* Inline Section Search */}
            <div className="relative mt-3 mb-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'ar' ? \`ابحث في \${sectionName}...\` : \`Search in \${sectionName}...\`}
                className="w-full h-10 pl-3.5 pr-9 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--teal)] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)] text-base leading-none px-1"
                >
                  ×
                </button>
              )}
            </div>

            `;

  if (code.includes('role="tablist"')) {
    code = code.replace(/(<div[^>]*role="tablist")/, searchBarJsx + '$1');
  } else {
    console.log('Warning: role="tablist" not found, check SectionScreen.tsx');
  }

  fs.writeFileSync(p, code, 'utf8');
  console.log('Inline search added cleanly ✅');
} else {
  console.log('Inline search already exists ✅');
}
