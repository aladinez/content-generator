import re

csv_file = 'inserts and csvs/Amour-content-15462-en.csv'

with open(csv_file, 'r', encoding='utf-8') as f:
    lines = f.readlines()

fixed_lines = [lines[0]]  # header

for line in lines[1:]:
    line = line.strip()
    if not line:
        continue
    
    # Check if line starts with quote (properly formatted)
    if line.startswith('"'):
        # Check if it's a malformed line with embedded CSV structure
        # Pattern: "content,quote,category,en,true should be split
        match = re.match(r'^"([^"]+),(quote|message),([a-z_]+),en,(true|false)$', line)
        if match:
            content = match.group(1)
            content_type = match.group(2)
            category = match.group(3)
            is_premium = match.group(4)
            fixed_lines.append(f'"{content}",{content_type},{category},en,{is_premium}\n')
        else:
            fixed_lines.append(line + '\n')
    else:
        # Unquoted line - needs to be quoted
        # Pattern: content,quote|message,category,en,true/false
        match = re.match(r'^(.+?),(quote|message),([a-z_]+),en,(true|false)$', line)
        if match:
            content = match.group(1)
            content_type = match.group(2)
            category = match.group(3)
            is_premium = match.group(4)
            # Escape any internal quotes
            content = content.replace('"', '""')
            fixed_lines.append(f'"{content}",{content_type},{category},en,{is_premium}\n')
        else:
            # Keep as-is
            fixed_lines.append(line + '\n')

with open(csv_file, 'w', encoding='utf-8') as f:
    f.writelines(fixed_lines)

print(f'Processed {len(fixed_lines)} lines')
