import re

def update_accountant():
    with open('app/accountant/page.tsx', 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Ensure calculateDropdownPos exists
    if 'calculateDropdownPos' not in content:
        target_state = "const [productSearchTerms, setProductSearchTerms] = useState<Record<string, string>>({});"
        replacement = target_state + """

  const calculateDropdownPos = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    return {
      top: openUp ? rect.top - 4 : rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 320),
      openUp,
      maxHeight: openUp
        ? Math.max(120, Math.min(220, spaceAbove - 16))
        : Math.max(120, Math.min(220, spaceBelow - 16)),
    };
  };"""
        content = content.replace(target_state, replacement, 1)

    # 2. Update onFocus & onChange in Accountant
    old_focus_change = """                                        onFocus={(e) => {
                                           setDropdownPos(calculateDropdownPos(e.currentTarget));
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
                                         }}"""

    new_focus_change = """                                        onFocus={(e) => {
                                           setDropdownPos(calculateDropdownPos(e.currentTarget));
                                           setActiveProductDropdownRowId(item.id);
                                           setProductSearchTerms((prev) => ({
                                             ...prev,
                                             [item.id]: selectedProduct ? selectedProduct.name : ''
                                           }));
                                         }}
                                         onChange={(e) => {
                                           const val = e.target.value;
                                           setDropdownPos(calculateDropdownPos(e.currentTarget));
                                           setProductSearchTerms((prev) => ({ ...prev, [item.id]: val }));
                                         }}"""
    content = content.replace(old_focus_change, new_focus_change)

    # 3. Update dropdown container style & class in Accountant
    old_div = """                                         <div
                                           style={{
                                             position: 'fixed',
                                             top: `${dropdownPos.top}px`,
                                             left: `${dropdownPos.left}px`,
                                             width: `${dropdownPos.width}px`,
                                             zIndex: 9999,
                                           }}
                                           className="bg-white border border-zinc-200 rounded-xl shadow-2xl max-h-72 overflow-y-auto divide-y divide-zinc-100 py-1 animate-in fade-in slide-in-from-top-1 duration-150">"""

    new_div = """                                         <div
                                           style={{
                                             position: 'fixed',
                                             ...(dropdownPos.openUp
                                               ? { bottom: `${window.innerHeight - dropdownPos.top}px` }
                                               : { top: `${dropdownPos.top}px` }),
                                             left: `${dropdownPos.left}px`,
                                             width: `${dropdownPos.width}px`,
                                             maxHeight: `${dropdownPos.maxHeight || 200}px`,
                                             zIndex: 9999,
                                           }}
                                           className="bg-white border border-zinc-200 rounded-xl shadow-2xl overflow-y-auto divide-y divide-zinc-100 py-1 animate-in fade-in slide-in-from-top-1 duration-150">"""

    content = content.replace(old_div, new_div)

    with open('app/accountant/page.tsx', 'w', encoding='utf-8', newline='\n') as f:
        f.write(content)
    print('Accountant page updated successfully.')


def update_admin():
    with open('app/admin/page.tsx', 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. State update
    if 'openUp?: boolean' not in content:
        content = content.replace(
            "const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number } | null>(null);",
            "const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number; openUp?: boolean; maxHeight?: number } | null>(null);"
        )

    # 2. Add calculateDropdownPos helper
    if 'calculateDropdownPos' not in content:
        target_state = "const [productSearchTerms, setProductSearchTerms] = useState<Record<string, string>>({});"
        replacement = target_state + """

  const calculateDropdownPos = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    return {
      top: openUp ? rect.top - 4 : rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 320),
      openUp,
      maxHeight: openUp
        ? Math.max(120, Math.min(220, spaceAbove - 16))
        : Math.max(120, Math.min(220, spaceBelow - 16)),
    };
  };"""
        content = content.replace(target_state, replacement, 1)

    # 3. Update onFocus & onChange in Admin
    old_focus_change = """                                         onFocus={(e) => {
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
                                         }}"""

    new_focus_change = """                                         onFocus={(e) => {
                                           setDropdownPos(calculateDropdownPos(e.currentTarget));
                                           setActiveProductDropdownRowId(item.id);
                                           setProductSearchTerms((prev) => ({
                                             ...prev,
                                             [item.id]: selectedProduct ? selectedProduct.name : ''
                                           }));
                                         }}
                                         onChange={(e) => {
                                           const val = e.target.value;
                                           setDropdownPos(calculateDropdownPos(e.currentTarget));
                                           setProductSearchTerms((prev) => ({ ...prev, [item.id]: val }));
                                         }}"""
    content = content.replace(old_focus_change, new_focus_change)

    # 4. Update dropdown container style & class in Admin
    old_div = """                                         <div
                                           style={{
                                             position: 'fixed',
                                             top: `${dropdownPos.top}px`,
                                             left: `${dropdownPos.left}px`,
                                             width: `${dropdownPos.width}px`,
                                             zIndex: 9999,
                                           }}
                                           className="bg-white border border-zinc-200 rounded-xl shadow-2xl max-h-72 overflow-y-auto divide-y divide-zinc-100 py-1 animate-in fade-in slide-in-from-top-1 duration-150">"""

    new_div = """                                         <div
                                           style={{
                                             position: 'fixed',
                                             ...(dropdownPos.openUp
                                               ? { bottom: `${window.innerHeight - dropdownPos.top}px` }
                                               : { top: `${dropdownPos.top}px` }),
                                             left: `${dropdownPos.left}px`,
                                             width: `${dropdownPos.width}px`,
                                             maxHeight: `${dropdownPos.maxHeight || 200}px`,
                                             zIndex: 9999,
                                           }}
                                           className="bg-white border border-zinc-200 rounded-xl shadow-2xl overflow-y-auto divide-y divide-zinc-100 py-1 animate-in fade-in slide-in-from-top-1 duration-150">"""

    content = content.replace(old_div, new_div)

    with open('app/admin/page.tsx', 'w', encoding='utf-8', newline='\n') as f:
        f.write(content)
    print('Admin page updated successfully.')

if __name__ == '__main__':
    update_accountant()
    update_admin()
