import { $ } from 'bun'

// Test 1: Basic echo
console.log('Test 1: Basic echo')
const result1 = await $`echo 'Hello from Bun shell'`.text()
console.log('Output:', result1)

// Test 2: Check if claude command exists
console.log('\nTest 2: Check claude version')
try {
  const result2 = await $`claude --version`.text()
  console.log('Claude version:', result2)
} catch (error: any) {
  console.error('Claude not available:', error.message)
}

// Test 3: Test timeout (using Promise.race)
console.log('\nTest 3: Test with timeout')
const timeout = 5000
const timeoutPromise = new Promise<never>((_, reject) => {
  setTimeout(() => reject(new Error('Timeout')), timeout)
})

try {
  const commandPromise = $`echo 'Testing timeout'`.text()
  const result3 = await Promise.race([commandPromise, timeoutPromise])
  console.log('Result:', result3)
} catch (error: any) {
  console.error('Error:', error.message)
}
