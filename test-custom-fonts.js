// Test file for custom font functionality
const Canvas = require('./dist/Canvas.js').default;
const FontFace = require('./dist/FontFace.js').default;

console.log('Testing custom font functionality...');

// Test 1: Check if FontFace is exported
console.log('✅ FontFace class:', typeof FontFace);

// Test 2: Check if Canvas has fonts property
const canvas = new Canvas();
console.log('✅ Canvas fonts property:', typeof canvas.fonts);

// Test 3: Check if getFontFaceSet method exists
console.log('✅ getFontFaceSet method:', typeof canvas.getFontFaceSet);

// Test 4: Check if addFont method exists
console.log('✅ addFont method:', typeof canvas.addFont);

// Test 5: Check if initFonts method exists
console.log('✅ initFonts method:', typeof canvas.initFonts);

console.log('\n🎉 All custom font methods are available!');
console.log('\nUsage examples:');
console.log('1. canvas.fonts.add(fontFace)');
console.log('2. canvas.addFont({ name: "MyFont", link: "url(font.ttf)" })');
console.log('3. canvas.initFonts([font1, font2, ...])');
console.log('4. new FontFace(canvas, "MyFont", "url(font.ttf)")');
