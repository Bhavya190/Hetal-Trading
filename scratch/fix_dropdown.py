def fix_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Add dropdownPos state if missing
    if 'const [dropdownPos, setDropdownPos]' not in content:
        content = content.replace(
            "const [activeProductDropdownRowId, setActiveProductDropdownRowId] = useState<string | null>(null);",
            "const [activeProductDropdownRowId, setActiveProductDropdownRowId] = useState<string | null>(null);\n  const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number } | null>(null);"
        )

    # 2. Replace pb-52 with pb-6 and add onScroll
    content = content.replace(
        'className="p-6 space-y-6 overflow-y-auto flex-1 pb-52"',
        'className="p-6 space-y-6 overflow-y-auto flex-1 pb-6" onScroll={() => setActiveProductDropdownRowId(null)}'
    )

    # 3. Locate input and replace
    target_start = 'placeholder="Search & choose product..."'
    start_idx = content.find(target_start)

    if start_idx != -1:
        # Find where activeProductDropdownRowId === item.id ends
        div_start = content.find('<div className="absolute left-0', start_idx)
        if div_start != -1:
            div_end = content.find('>', div_start) + 1
            
            old_block = content[start_idx:div_end]
            
            new_block = '''placeholder="Search & choose product..."
                                        value={
                                          activeProductDropdownRowId === item.id
                                            ? (productSearchTerms[item.id] ?? '')
                                            : (selectedProduct ? `${selectedProduct.name} (${selectedProduct.productFrom})` : '')
                                        }
                                        onFocus={(e) => {
                                          const rect = e.currentTarget.getBoundingClientRect();
                                          setDropdownPos({ top: rect.bottom + 4, left: rect.left, width: Math.max(rect.width, 320) });
                                          setActiveProductDropdownRowId(item.id);
                                          setProductSearchTerms((prev) => ({
                                            ...prev,
                                            [item.id]: selectedProduct ? selectedProduct.name : ''
                                          }));
                                        }}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          const rect = e.currentTarget.getBoundingClientRect();
                                          setDropdownPos({ top: rect.bottom + 4, left: rect.left, width: Math.max(rect.width, 320) });
                                          setProductSearchTerms((prev) => ({ ...prev, [item.id]: val }));
                                        }}
                                        onBlur={() => {
                                          setTimeout(() => {
                                            setActiveProductDropdownRowId(null);
                                          }, 250);
                                        }}
                                        className="w-full px-3.5 py-2 border border-zinc-250 rounded-xl text-xs font-semibold text-zinc-950 bg-white placeholder-zinc-450 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-2xs"
                                        required={!item.productId}
                                      />
                                      {activeProductDropdownRowId === item.id && dropdownPos && (
                                        <div
                                          style={{
                                            position: 'fixed',
                                            top: `${dropdownPos.top}px`,
                                            left: `${dropdownPos.left}px`,
                                            width: `${dropdownPos.width}px`,
                                            zIndex: 9999,
                                          }}
                                          className="bg-white border border-zinc-200 rounded-xl shadow-2xl max-h-72 overflow-y-auto divide-y divide-zinc-100 py-1 animate-in fade-in slide-in-from-top-1 duration-150">'''

            content = content[:start_idx] + new_block + content[div_end:]
            print(f"Successfully updated {filepath}")
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(content)
        else:
            print(f"div_start not found in {filepath}")
    else:
        print(f"start_idx not found in {filepath}")

fix_file('app/accountant/page.tsx')
fix_file('app/admin/page.tsx')
