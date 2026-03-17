import { $ } from 'bun'

const testPrompt = `
SYSTEM INSTRUCTIONS:
You are a test assistant. Return ONLY valid JSON without any markdown formatting.

TASK:
Extract all persons from this text:

Bürgermeister Dr. Dietmar Thönnes sagte: "Wir freuen uns über das Projekt."

Return as JSON:
{
  "persons": [{
    "name": "Dr. Dietmar Thönnes",
    "role": "Bürgermeister"
  }]
}

IMPORTANT: Return ONLY valid JSON, no markdown formatting, no explanations.
`

console.log('Testing claude --execute command...')
console.log('Prompt length:', testPrompt.length)

try {
  // Try with error handling to capture both stdout and stderr
  const result = await $`claude --execute ${testPrompt}`.quiet()
  const output = await result.text()
  console.log('\n✅ Success!')
  console.log('Output:', output)
  console.log('Exit code:', result.exitCode)
} catch (error: any) {
  console.error('\n❌ Error!')
  console.error('Message:', error.message)
  console.error('Exit code:', error.exitCode)

  // Try to get the output anyway
  if (error.stdout) {
    const stdout = await error.stdout.text()
    console.log('Stdout:', stdout)
  }
  if (error.stderr) {
    const stderr = await error.stderr.text()
    console.log('Stderr:', stderr)
  }
}
