import os

with open('import.sql', 'r', encoding='utf-8') as f:
    content = f.read()

statements = content.split('INSERT INTO')
statements = ['INSERT INTO' + s for s in statements if s.strip()]

# Much smaller chunks - 5 statements each
chunk_size = 5
chunks = [statements[i:i+chunk_size] for i in range(0, len(statements), chunk_size)]

os.makedirs('sql_chunks', exist_ok=True)

for i, chunk in enumerate(chunks):
    filename = f'sql_chunks/chunk_{i+1:04d}.sql'
    with open(filename, 'w', encoding='utf-8') as f:
        f.write('BEGIN;\n')
        f.write('\n'.join(chunk))
        f.write('\nCOMMIT;\n')
    print(f'✅ Created {filename}')

print(f'\n🎉 Done! Created {len(chunks)} chunk files')