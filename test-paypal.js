require('dotenv').config();

console.log('🔍 PayPal Configuration Test');
console.log('='.repeat(50));

// Check environment variables
const requiredEnvVars = [
  'PAYPAL_CLIENT_ID',
  'PAYPAL_CLIENT_SECRET',
  'PAYPAL_MODE'
];

console.log('\n📋 Environment Variables Check:');
requiredEnvVars.forEach(envVar => {
  const value = process.env[envVar];
  const status = value ? '✅' : '❌';
  const maskedValue = value ? `${value.substring(0, 10)}...` : 'NOT SET';
  console.log(`${status} ${envVar}: ${maskedValue}`);
});

console.log('\n📦 PayPal SDK Check:');
try {
  const paypal = require('@paypal/checkout-server-sdk');
  console.log('✅ @paypal/checkout-server-sdk installed');
  
  if (process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET) {
    console.log('\n🔐 Testing PayPal Client Initialization:');
    let environment;
    if (process.env.PAYPAL_MODE === 'live') {
      environment = new paypal.core.LiveEnvironment(
        process.env.PAYPAL_CLIENT_ID, 
        process.env.PAYPAL_CLIENT_SECRET
      );
      console.log('✅ Live environment configured');
    } else {
      environment = new paypal.core.SandboxEnvironment(
        process.env.PAYPAL_CLIENT_ID, 
        process.env.PAYPAL_CLIENT_SECRET
      );
      console.log('✅ Sandbox environment configured');
    }
    
    const client = new paypal.core.PayPalHttpClient(environment);
    console.log('✅ PayPal client initialized successfully');
    
    console.log('\n🎉 PayPal configuration looks good!');
    console.log('\n📝 Summary:');
    console.log('   - Mode:', process.env.PAYPAL_MODE || 'sandbox');
    console.log('   - SDK Version:', require('./package.json').dependencies['@paypal/checkout-server-sdk']);
    console.log('   - Ready to start server: npm start');
  }
  
} catch (error) {
  console.log('❌ Error:', error.message);
  if (error.code === 'MODULE_NOT_FOUND') {
    console.log('\n💡 Run: npm install');
  }
}

console.log('\n' + '='.repeat(50));
