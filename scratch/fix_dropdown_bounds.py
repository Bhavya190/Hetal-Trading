import re

def update_file(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Update dropdownPos state type definition
    content = content.replace(
        "const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number; openUp?: boolean; maxHeight?: number } | null>(null);",
        "const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number; openUp?: boolean; maxHeight?: number; rectTop?: number } | null>(null);"
    )

    # 2. Replace calculateDropdownPos definition
    calc_pattern = r'const calculateDropdownPos = \(el: HTMLElement\) => \{[\s\S]*?\n  \};'
    new_calc = """const calculateDropdownPos = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const modalContainer = el.closest('form') || el.closest('.max-w-7xl') || el.closest('.max-w-6xl') || el.closest('.rounded-2xl') || el.closest('.shadow-2xl');
    const modalRect = modalContainer ? modalContainer.getBoundingClientRect() : null;

    const maxFormBottom = modalRect ? Math.min(window.innerHeight - 8, modalRect.bottom) : window.innerHeight - 8;
    const maxFormTop = modalRect ? Math.max(8, modalRect.top) : 8;

    const availableBelow = maxFormBottom - rect.bottom - 6;
    const availableAbove = rect.top - maxFormTop - 6;

    const openUp = availableBelow < 110 && availableAbove > availableBelow;

    const maxHeight = openUp
      ? Math.max(50, Math.min(160, availableAbove))
      : Math.max(50, Math.min(160, availableBelow));

    return {
      top: rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 320),
      openUp,
      maxHeight,
      rectTop: rect.top,
    };
  };"""

    content, num_calc = re.subn(calc_pattern, new_calc, content, count=1)
    print(f"[{file_path}] Replaced calculateDropdownPos: {num_calc} match(es)")

    # 3. Replace onFocus on input
    onfocus_pattern = r'onFocus=\{\(e\) => \{\s*(?:const rect = e\.currentTarget\.getBoundingClientRect\(\);\s*setDropdownPos\(\{ top: rect\.bottom \+ 4, left: rect\.left, width: Math\.max\(rect\.width, 320\) \}\);)?\s*setDropdownPos\(calculateDropdownPos\(e\.currentTarget\)\);\s*setActiveProductDropdownRowId\(item\.id\);'
    # Or broader replacement for onFocus
    content, num_focus = re.subn(
        r'onFocus=\{\(e\) => \{\s*(?:const rect = e\.currentTarget\.getBoundingClientRect\(\);\s*setDropdownPos\(\{ top: rect\.bottom \+ 4, left: rect\.left, width: Math\.max\(rect\.width, 320\) \}\);)?',
        'onFocus={(e) => {\n                                           setDropdownPos(calculateDropdownPos(e.currentTarget));',
        content
    )
    print(f"[{file_path}] Replaced onFocus: {num_focus} match(es)")

    # 4. Replace onChange on input
    content, num_change = re.subn(
        r'onChange=\{\(e\) => \{\s*const val = e\.target\.value;\s*const rect = e\.currentTarget\.getBoundingClientRect\(\);\s*setDropdownPos\(\{ top: rect\.bottom \+ 4, left: rect\.left, width: Math\.max\(rect\.width, 320\) \}\);\s*setProductSearchTerms\(\(prev\) => \(\{ \.\.\.prev, \[item\.id\]: val \}\)\);\s*\}\}',
        'onChange={(e) => {\n                                           const val = e.target.value;\n                                           setDropdownPos(calculateDropdownPos(e.currentTarget));\n                                           setProductSearchTerms((prev) => ({ ...prev, [item.id]: val }));\n                                         }}',
        content
    )
    print(f"[{file_path}] Replaced onChange: {num_change} match(es)")

    # 5. Replace dropdown div style & className
    div_pattern = r'<div\s+style=\{\{\s*position:\s*\'fixed\',\s*top:\s*`\$\{dropdownPos\.top\}px`,\s*left:\s*`\$\{dropdownPos\.left\}px`,\s*width:\s*`\$\{dropdownPos\.width\}px`,\s*zIndex:\s*9999,\s*\}\}\s+className="bg-white border border-zinc-200 rounded-xl shadow-2xl max-h-72 overflow-y-auto divide-y divide-zinc-100 py-1 animate-in fade-in slide-in-from-top-1 duration-150">'
    new_div = """<div
                                           style={{
                                             position: 'fixed',
                                             top: dropdownPos.openUp ? 'auto' : `${dropdownPos.top}px`,
                                             bottom: dropdownPos.openUp ? `${window.innerHeight - (dropdownPos.rectTop ?? dropdownPos.top) + 4}px` : 'auto',
                                             left: `${dropdownPos.left}px`,
                                             width: `${dropdownPos.width}px`,
                                             maxHeight: `${dropdownPos.maxHeight || 160}px`,
                                             zIndex: 9999,
                                           }}
                                           className="bg-white border border-zinc-200 rounded-xl shadow-2xl overflow-y-auto divide-y divide-zinc-100 py-1 animate-in fade-in slide-in-from-top-1 duration-150">"""

    content, num_div = re.subn(div_pattern, new_div, content)
    print(f"[{file_path}] Replaced dropdown div: {num_div} match(es)")

    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)

update_file(r'c:\Bhavya\Office\Accounts\app\accountant\page.tsx')
update_file(r'c:\Bhavya\Office\Accounts\app\admin\page.tsx')
