import os
import re

# 1. Update app/accountant/page.tsx
acc_path = r'c:\Bhavya\Office\Accounts\app\accountant\page.tsx'
with open(acc_path, 'r', encoding='utf-8') as f:
    acc_content = f.read()

# Update dropdownPos state
acc_content = acc_content.replace(
    "const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number; openUp?: boolean; maxHeight?: number } | null>(null);",
    "const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number; openUp?: boolean; maxHeight?: number; rectTop?: number } | null>(null);"
)

# Update calculateDropdownPos
old_calc_acc = """  const calculateDropdownPos = (el: HTMLElement) => {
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

new_calc_acc = """  const calculateDropdownPos = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const container = el.closest('table') || el.closest('form') || el.closest('.rounded-2xl') || el.closest('.shadow-xl') || el.closest('.bg-white');
    const containerBottom = container ? container.getBoundingClientRect().bottom : window.innerHeight;
    const maxBottom = Math.min(window.innerHeight - 12, containerBottom);

    const spaceBelow = maxBottom - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 150 && spaceAbove > spaceBelow;

    const maxHeight = openUp
      ? Math.max(100, Math.min(180, spaceAbove - 20))
      : Math.max(80, Math.min(180, spaceBelow - 4));

    return {
      top: rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 320),
      openUp,
      maxHeight,
      rectTop: rect.top,
    };
  };"""

acc_content = acc_content.replace(old_calc_acc, new_calc_acc)

# Update onChange in accountant/page.tsx
acc_content = re.sub(
    r'onChange=\{\(e\) => \{\s*const val = e\.target\.value;\s*const rect = e\.currentTarget\.getBoundingClientRect\(\);\s*setDropdownPos\(\{ top: rect\.bottom \+ 4, left: rect\.left, width: Math\.max\(rect\.width, 320\) \}\);\s*setProductSearchTerms\(\(prev\) => \(\{ \.\.\.prev, \[item\.id\]: val \}\)\);\s*\}\}',
    """onChange={(e) => {
                                           const val = e.target.value;
                                           setDropdownPos(calculateDropdownPos(e.currentTarget));
                                           setProductSearchTerms((prev) => ({ ...prev, [item.id]: val }));
                                         }}""",
    acc_content
)

# Update dropdown div in accountant/page.tsx
old_div_acc = """                                       {activeProductDropdownRowId === item.id && dropdownPos && (
                                         <div
                                           style={{
                                             position: 'fixed',
                                             top: `${dropdownPos.top}px`,
                                             left: `${dropdownPos.left}px`,
                                             width: `${dropdownPos.width}px`,
                                             zIndex: 9999,
                                           }}
                                           className="bg-white border border-zinc-200 rounded-xl shadow-2xl max-h-72 overflow-y-auto divide-y divide-zinc-100 py-1 animate-in fade-in slide-in-from-top-1 duration-150">"""

new_div_acc = """                                       {activeProductDropdownRowId === item.id && dropdownPos && (
                                         <div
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

acc_content = acc_content.replace(old_div_acc, new_div_acc)

with open(acc_path, 'w', encoding='utf-8') as f:
    f.write(acc_content)
print("Updated accountant/page.tsx")

# 2. Update app/admin/page.tsx
admin_path = r'c:\Bhavya\Office\Accounts\app\admin\page.tsx'
with open(admin_path, 'r', encoding='utf-8') as f:
    admin_content = f.read()

admin_content = admin_content.replace(
    "const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number; openUp?: boolean; maxHeight?: number } | null>(null);",
    "const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number; openUp?: boolean; maxHeight?: number; rectTop?: number } | null>(null);"
)

old_calc_admin = """  const calculateDropdownPos = (el: HTMLElement) => {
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

new_calc_admin = """  const calculateDropdownPos = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const container = el.closest('table') || el.closest('form') || el.closest('.rounded-2xl') || el.closest('.shadow-xl') || el.closest('.bg-white');
    const containerBottom = container ? container.getBoundingClientRect().bottom : window.innerHeight;
    const maxBottom = Math.min(window.innerHeight - 12, containerBottom);

    const spaceBelow = maxBottom - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 150 && spaceAbove > spaceBelow;

    const maxHeight = openUp
      ? Math.max(100, Math.min(180, spaceAbove - 20))
      : Math.max(80, Math.min(180, spaceBelow - 4));

    return {
      top: rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 320),
      openUp,
      maxHeight,
      rectTop: rect.top,
    };
  };"""

admin_content = admin_content.replace(old_calc_admin, new_calc_admin)

# Update onFocus & onChange in admin/page.tsx
old_onfocus_admin = """                                         onFocus={(e) => {
                                           const rect = e.currentTarget.getBoundingClientRect();
                                           setDropdownPos({ top: rect.bottom + 4, left: rect.left, width: Math.max(rect.width, 320) });
                                           setActiveProductDropdownRowId(item.id);
                                           setProductSearchTerms((prev) => ({
                                             ...prev,
                                             [item.id]: selectedProduct ? selectedProduct.name : ''
                                           }));
                                         }}"""

new_onfocus_admin = """                                         onFocus={(e) => {
                                           setDropdownPos(calculateDropdownPos(e.currentTarget));
                                           setActiveProductDropdownRowId(item.id);
                                           setProductSearchTerms((prev) => ({
                                             ...prev,
                                             [item.id]: selectedProduct ? selectedProduct.name : ''
                                           }));
                                         }}"""

admin_content = admin_content.replace(old_onfocus_admin, new_onfocus_admin)

old_onchange_admin = """                                         onChange={(e) => {
                                           const val = e.target.value;
                                           const rect = e.currentTarget.getBoundingClientRect();
                                           setDropdownPos({ top: rect.bottom + 4, left: rect.left, width: Math.max(rect.width, 320) });
                                           setProductSearchTerms((prev) => ({ ...prev, [item.id]: val }));
                                         }}"""

new_onchange_admin = """                                         onChange={(e) => {
                                           const val = e.target.value;
                                           setDropdownPos(calculateDropdownPos(e.currentTarget));
                                           setProductSearchTerms((prev) => ({ ...prev, [item.id]: val }));
                                         }}"""

admin_content = admin_content.replace(old_onchange_admin, new_onchange_admin)

old_div_admin = """                                       {activeProductDropdownRowId === item.id && dropdownPos && (
                                         <div
                                           style={{
                                             position: 'fixed',
                                             top: `${dropdownPos.top}px`,
                                             left: `${dropdownPos.left}px`,
                                             width: `${dropdownPos.width}px`,
                                             zIndex: 9999,
                                           }}
                                           className="bg-white border border-zinc-200 rounded-xl shadow-2xl max-h-72 overflow-y-auto divide-y divide-zinc-100 py-1 animate-in fade-in slide-in-from-top-1 duration-150">"""

new_div_admin = """                                       {activeProductDropdownRowId === item.id && dropdownPos && (
                                         <div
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

admin_content = admin_content.replace(old_div_admin, new_div_admin)

# Filter products sorting in admin/page.tsx line ~552
old_filtered_admin = "const filteredProducts = products?.filter((p) => p.productFrom === billingDept) || [];"
new_filtered_admin = """const filteredProducts = (products?.filter((p) => p.productFrom === billingDept) || []).sort((a, b) => {
    const nameComp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    if (nameComp !== 0) return nameComp;
    return a.serialNumber.localeCompare(b.serialNumber, undefined, { numeric: true, sensitivity: 'base' });
  });"""

admin_content = admin_content.replace(old_filtered_admin, new_filtered_admin)

# Product inventory sorting in admin/page.tsx line ~3672
old_inv_admin = """                      const filtered = products.filter((p) => {
                        const matchesDept = productDeptTab === 'ALL' || p.productFrom === productDeptTab;
                        const matchesSearch = p.name.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
                          p.serialNumber.toLowerCase().includes(productSearchQuery.toLowerCase());
                        return matchesDept && matchesSearch;
                      });"""

new_inv_admin = """                      const filtered = products.filter((p) => {
                        const matchesDept = productDeptTab === 'ALL' || p.productFrom === productDeptTab;
                        const matchesSearch = p.name.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
                          p.serialNumber.toLowerCase().includes(productSearchQuery.toLowerCase());
                        return matchesDept && matchesSearch;
                      }).sort((a, b) => {
                        const nameComp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
                        if (nameComp !== 0) return nameComp;
                        return a.serialNumber.localeCompare(b.serialNumber, undefined, { numeric: true, sensitivity: 'base' });
                      });"""

admin_content = admin_content.replace(old_inv_admin, new_inv_admin)

# Purchase items sorting in admin/page.tsx line ~6867
old_purch_admin = """                  const filteredProds = products.filter(
                    (p) =>
                      p.productFrom === purchaseDept &&
                      (p.name.toLowerCase().includes(item.productSearch.toLowerCase()) ||
                        p.serialNumber.toLowerCase().includes(item.productSearch.toLowerCase()))
                  );"""

new_purch_admin = """                  const filteredProds = products.filter(
                    (p) =>
                      p.productFrom === purchaseDept &&
                      (p.name.toLowerCase().includes(item.productSearch.toLowerCase()) ||
                        p.serialNumber.toLowerCase().includes(item.productSearch.toLowerCase()))
                  ).sort((a, b) => {
                    const nameComp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
                    if (nameComp !== 0) return nameComp;
                    return a.serialNumber.localeCompare(b.serialNumber, undefined, { numeric: true, sensitivity: 'base' });
                  });"""

admin_content = admin_content.replace(old_purch_admin, new_purch_admin)

with open(admin_path, 'w', encoding='utf-8') as f:
    f.write(admin_content)
print("Updated admin/page.tsx")

# 3. Update app/marketing/page.tsx
mkt_path = r'c:\Bhavya\Office\Accounts\app\marketing\page.tsx'
with open(mkt_path, 'r', encoding='utf-8') as f:
    mkt_content = f.read()

old_mkt = """              const filteredProducts = products.filter((p) => {
                const matchesDept = inventoryDeptFilter === 'ALL' || p.productFrom === inventoryDeptFilter;
                const matchesSearch = p.name.toLowerCase().includes(inventorySearchQuery.toLowerCase()) || p.serialNumber.toLowerCase().includes(inventorySearchQuery.toLowerCase());
                return matchesDept && matchesSearch;
              });"""

new_mkt = """              const filteredProducts = products.filter((p) => {
                const matchesDept = inventoryDeptFilter === 'ALL' || p.productFrom === inventoryDeptFilter;
                const matchesSearch = p.name.toLowerCase().includes(inventorySearchQuery.toLowerCase()) || p.serialNumber.toLowerCase().includes(inventorySearchQuery.toLowerCase());
                return matchesDept && matchesSearch;
              }).sort((a, b) => {
                const nameComp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
                if (nameComp !== 0) return nameComp;
                return a.serialNumber.localeCompare(b.serialNumber, undefined, { numeric: true, sensitivity: 'base' });
              });"""

mkt_content = mkt_content.replace(old_mkt, new_mkt)

with open(mkt_path, 'w', encoding='utf-8') as f:
    f.write(mkt_content)
print("Updated marketing/page.tsx")

# 4. Update app/admin/components/QuotationTab.tsx
q_path = r'c:\Bhavya\Office\Accounts\app\admin\components\QuotationTab.tsx'
with open(q_path, 'r', encoding='utf-8') as f:
    q_content = f.read()

old_q = """  const deptProducts = useMemo(() => {
    return products.filter((p) => p.productFrom === companyDept);
  }, [products, companyDept]);"""

new_q = """  const deptProducts = useMemo(() => {
    return products.filter((p) => p.productFrom === companyDept).sort((a, b) => {
      const nameComp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      if (nameComp !== 0) return nameComp;
      return a.serialNumber.localeCompare(b.serialNumber, undefined, { numeric: true, sensitivity: 'base' });
    });
  }, [products, companyDept]);"""

q_content = q_content.replace(old_q, new_q)

with open(q_path, 'w', encoding='utf-8') as f:
    f.write(q_content)
print("Updated QuotationTab.tsx")
