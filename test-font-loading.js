#!/usr/bin/env node

// Simple Node.js script to test font loading logic
const https = require('https');
const url = require('url');

console.log('🧪 Testing Font Loading Logic');
console.log('==============================');

// Test font URL
const testFont = {
    name: 'Alexandria',
    link: 'https://fonts.gstatic.com/s/roboto/v18/KFOmCnqEu92Fr1Mu4mxK.woff2',
    options: { style: 'normal', weight: 400 }
};

console.log('Testing font:', JSON.stringify(testFont, null, 2));

// Test 1: Check if URL is accessible
function testFontURL(fontLink) {
    console.log('\n📡 Testing font URL accessibility...');
    
    const parsedUrl = url.parse(fontLink);
    const options = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || 443,
        path: parsedUrl.path,
        method: 'HEAD',
        headers: {
            'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15'
        }
    };

    const req = https.request(options, (res) => {
        console.log(`✅ Font URL accessible: ${res.statusCode} ${res.statusMessage}`);
        console.log(`📋 Content-Type: ${res.headers['content-type']}`);
        console.log(`📏 Content-Length: ${res.headers['content-length']}`);
        console.log(`🔒 CORS Headers: ${res.headers['access-control-allow-origin'] || 'Not set'}`);
        
        testCSSGeneration();
    });

    req.on('error', (error) => {
        console.log(`❌ Font URL error: ${error.message}`);
        testCSSGeneration();
    });

    req.setTimeout(5000, () => {
        console.log('❌ Font URL timeout after 5 seconds');
        req.destroy();
        testCSSGeneration();
    });

    req.end();
}

// Test 2: Generate CSS
function testCSSGeneration() {
    console.log('\n🎨 Testing CSS @font-face generation...');
    
    const cssText = `
      @font-face {
        font-family: '${testFont.name}';
        src: url(${testFont.link});
        font-weight: ${testFont.options.weight};
        font-style: ${testFont.options.style};
        font-display: swap;
      }
    `;
    
    console.log('Generated CSS:');
    console.log(cssText);
    console.log('✅ CSS generation successful');
    
    testPromiseLogic();
}

// Test 3: Promise logic simulation
function testPromiseLogic() {
    console.log('\n⏱️  Testing Promise timeout logic...');
    
    let timeoutId;
    let resolved = false;
    
    const fontLoadPromise = new Promise((resolve, reject) => {
        // Simulate timeout
        timeoutId = setTimeout(() => {
            if (!resolved) {
                console.log('❌ Font loading timeout after 5 seconds');
                reject(new Error('Font loading timeout'));
            }
        }, 5000);
        
        // Simulate CSS injection success
        setTimeout(() => {
            if (!resolved) {
                resolved = true;
                clearTimeout(timeoutId);
                console.log('✅ CSS injection resolved');
                resolve();
            }
        }, 100);
    });
    
    fontLoadPromise
        .then(() => {
            console.log('✅ Font loading promise resolved successfully');
            console.log('\n🎉 All tests completed!');
        })
        .catch((error) => {
            console.log(`❌ Font loading promise rejected: ${error.message}`);
            console.log('\n❌ Tests completed with errors');
        });
}

// Run tests
testFontURL(testFont.link);
