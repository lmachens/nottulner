import { $ } from 'bun'

const testPrompt = 'List 3 colors in JSON format: {"colors": ["red", "green", "blue"]}'

console.log('Test 1: Simple prompt')
console.log('Prompt:', testPrompt)

try {
  const result = await $`claude --print ${testPrompt}`.text()
  console.log('✅ Output:', result)
} catch (error: any) {
  console.error('❌ Error:', error.message)
}

// Test 2: Try with explicit quoting
console.log('\nTest 2: With explicit quoting')
const result2 = await $`claude --print "${testPrompt}"`.text()
console.log('✅ Output:', result2)
