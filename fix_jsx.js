const fs = require('fs');
const filePath = 'src/components/Analytics.js';
let content = fs.readFileSync(filePath, 'utf8');

// The problem: {riskData && ( is followed immediately by a {/* comment */}
// which is invalid JSX. We need to wrap the contents in a <> fragment
// OR just strip the leading comment and wrap content in a proper element.

// Fix: replace the bad pattern
// FROM:
//   {riskData && (
//   {/* 1. Портфельний ризик */}
//   <div className="bg-white ...">
// TO:
//   {riskData && (
//   <div className="bg-white ...">

// Find the bad comment inside the && block
const BAD = `          {riskData && (\n          {/* 1.`;
const GOOD = `          {riskData && (\n          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">`;

if (content.includes(BAD)) {
  // Find where the comment line ends
  const badIdx = content.indexOf(BAD);
  const commentLineEnd = content.indexOf('\n', badIdx + BAD.length) + 1;
  // Remove the comment line entirely
  content = content.substring(0, badIdx + `          {riskData && (\n`.length)
           + content.substring(commentLineEnd);
  console.log('✅ Removed invalid JSX comment from riskData guard');
} else {
  console.log('Pattern not found exactly, searching...');
  // Find riskData && line
  const riskAndIdx = content.indexOf('{riskData && (');
  if (riskAndIdx > -1) {
    const after = content.substring(riskAndIdx, riskAndIdx + 200);
    console.log('Context:', JSON.stringify(after));
  }
}

// Also ensure the riskData && (...) is properly closed with )}
// The block should end with:   </div>\n          )}\n
// Find where the riskData block ends
const riskAndStart = content.indexOf('{riskData && (');
if (riskAndStart > -1) {
  // Find the matching closing )} — look for the pattern after the breakdown map
  const breakdownEnd = content.indexOf('.breakdown.map', riskAndStart);
  if (breakdownEnd > -1) {
    // Find the closing </div> after the breakdown
    const closeDiv = content.indexOf('          </div>\n', breakdownEnd);
    if (closeDiv > -1) {
      const afterClose = content.substring(closeDiv, closeDiv + 60);
      console.log('After risk card closing div:', JSON.stringify(afterClose));
    }
  }
}

fs.writeFileSync(filePath, content, 'utf8');
console.log('File saved. Lines:', content.split('\n').length);
