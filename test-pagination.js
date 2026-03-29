// Test pagination API
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

async function testPagination() {
  try {
    console.log('Testing pagination API...');
    const response = await fetch('http://localhost:3000/api/products?page=1&limit=2');
    const data = await response.json();

    console.log('Response status:', response.status);
    console.log('Full response:', JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error testing API:', error.message);
  }
}

testPagination();