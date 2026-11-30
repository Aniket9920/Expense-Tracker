const fs = require('fs');
const filePath = "C:\\Users\\aniket verma\\.gemini\\antigravity\\scratch\\expense-tracker-web\\index.html";

let content = fs.readFileSync(filePath, 'utf8');

// Remove all emoji characters using regex on actual unicode codepoints
content = content.replace(/[\u{1F300}-\u{1FAFF}]|[\u{2600}-\u{27BF}]|[\u{FE00}-\u{FE0F}]|\u{200D}/gu, '');

// Also remove garbled UTF-8 sequences that look like: ðŸ... â... etc.
// These are UTF-8 multi-byte chars misread as latin-1
content = content.replace(/ðŸ[\x80-\xBF][\x80-\xBF]/g, '');
content = content.replace(/â[\x80-\xBF][\x80-\xBF]/g, '');
content = content.replace(/Ã[\x80-\xFF]/g, '');

// Fix member modal - remove email and phone fields
content = content.replace(
  `<div class="fm-group"><label>Full Name *</label><input type="text" id="memberName" placeholder="e.g. Rohit Sharma"></div>\n      <div class="fm-group"><label>Email (optional)</label><input type="email" id="memberEmail" placeholder="rohit@example.com"></div>\n      <div class="fm-group"><label>Phone (optional)</label><input type="text" id="memberPhone" placeholder="+91 98765 43210"></div>`,
  `<div class="fm-group"><label>Name *</label><input type="text" id="memberName" placeholder="Enter member name"></div>`
);

// Fix JS references to removed fields
content = content.replace(
  `  document.getElementById('memberEmail').value='';\n  document.getElementById('memberPhone').value='';\n  document.getElementById('memberModalTitle').textContent=`,
  `  document.getElementById('memberModalTitle').textContent=`
);

content = content.replace(
  `      document.getElementById('memberEmail').value=m.email||'';\n      document.getElementById('memberPhone').value=m.phone||'';\n    }`,
  `    }`
);

content = content.replace(
  `  const email=document.getElementById('memberEmail').value.trim();\n  const phone=document.getElementById('memberPhone').value.trim();\n  if(!name)`,
  `  if(!name)`
);

content = content.replace(
  `  const member={id:id||uid(),userId:curUser.id,name,email,phone,createdAt:today()};`,
  `  const member={id:id||uid(),userId:curUser.id,name,email:'',phone:'',createdAt:today()};`
);

// Clean up multiple spaces
content = content.replace(/ {2,}/g, ' ');

fs.writeFileSync(filePath, content, 'utf8');
console.log('Done!');
