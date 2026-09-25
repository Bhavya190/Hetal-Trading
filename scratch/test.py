with open('app/accountant/page.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

idx = text.find('placeholder="Search & choose product..."')
print(repr(text[idx:idx+400]))
