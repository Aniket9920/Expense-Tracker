import re

with open(r'C:\Users\aniket verma\.gemini\antigravity\scratch\expense-tracker-web\index.html', 'r', encoding='utf-8') as f:
    content = f.read()

def remove_emojis(text):
    emoji_pattern = re.compile(
        u'[\U0001F600-\U0001F64F'  # emoticons
        u'\U0001F300-\U0001F5FF'   # symbols & pictographs
        u'\U0001F680-\U0001F6FF'   # transport & map
        u'\U0001F1E0-\U0001F1FF'   # flags
        u'\U00002702-\U000027B0'   # dingbats
        u'\U000024C2-\U0001F251'
        u'\U0001F900-\U0001F9FF'   # supplemental symbols
        u'\U0001FA00-\U0001FA6F'
        u'\U0001FA70-\U0001FAFF'
        u'\u2600-\u26FF'           # misc symbols
        u'\u2700-\u27BF'           # dingbats
        u'\uFE00-\uFE0F'           # variation selectors
        u'\u200d'                  # ZWJ
        u'\u20E3]+',               # combining enclosing keycap
        flags=re.UNICODE
    )
    return emoji_pattern.sub('', text)

cleaned = remove_emojis(content)
# Clean up multiple spaces
cleaned = re.sub(r'  +', ' ', cleaned)

with open(r'C:\Users\aniket verma\.gemini\antigravity\scratch\expense-tracker-web\index.html', 'w', encoding='utf-8') as f:
    f.write(cleaned)

print('Done! Emojis removed.')
