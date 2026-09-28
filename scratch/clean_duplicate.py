with open(r'c:\Bhavya\Office\Accounts\app\accountant\page.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace(
    "setDropdownPos(calculateDropdownPos(e.currentTarget));setDropdownPos(calculateDropdownPos(e.currentTarget));",
    "setDropdownPos(calculateDropdownPos(e.currentTarget));"
)

with open(r'c:\Bhavya\Office\Accounts\app\accountant\page.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Cleaned up accountant/page.tsx")
