import re

with open("project/scratch/este_soy_yo_raw.html", "r", encoding="utf-8") as f:
    content = f.read()

# Let's inspect Divi sections
sections = re.findall(r'<div class="et_pb_section([^"]*)">(.*?)</div><!-- \.et_pb_section -->', content, re.DOTALL)
print(f"Total Divi sections: {len(sections)}")

for i, (sec_cls, sec_body) in enumerate(sections):
    print(f"\n==================== SECTION {i} ({sec_cls}) ====================")
    # Check background images or styles
    bg_match = re.search(r'background-image:[^;]*url\(([^)]+)\)', sec_cls + sec_body)
    if bg_match:
        print(f"  [BG IMAGE]: {bg_match.group(1)}")
    
    # Check rows and columns
    rows = re.findall(r'<div class="et_pb_row([^"]*)">(.*?)</div><!-- \.et_pb_row -->', sec_body, re.DOTALL)
    print(f"  Rows count: {len(rows)}")
    for j, (row_cls, row_body) in enumerate(rows):
        print(f"  --- ROW {j} ({row_cls}) ---")
        modules = re.findall(r'<div class="et_pb_module ([^"]*)">(.*?)</div><!-- \.et_pb_module -->', row_body, re.DOTALL)
        for mod_cls, mod_body in modules:
            mod_type = mod_cls.split()[0] if mod_cls else "unknown"
            # Extract plain text
            text = re.sub(r'<[^>]+>', ' ', mod_body)
            text = ' '.join(text.split())
            img_src = re.findall(r'<img[^>]+src=["\']([^"\']+)["\']', mod_body)
            print(f"    [MODULE {mod_type}]: {text[:150]}")
            if img_src:
                print(f"      Images: {img_src}")
