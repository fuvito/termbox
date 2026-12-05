// Glossaries bundled with every app and loaded on first launch.
export const DEFAULT_GLOSSARIES = [
  { file: 'artificial-intelligence-and-machine-learning.csv', name: 'AI / ML' },
  { file: 'biotest-diagnostics.csv', name: 'Biotest Diagnostics' },
  { file: 'cybersecurity.csv', name: 'Cybersecurity' },
  { file: 'finance-business-intelligence.csv', name: 'Finance & Business Intelligence' },
  { file: 'software-engineering-cloud-devops.csv', name: 'Software Engineering & DevOps' },
] as const

export type DefaultGlossaryFile = (typeof DEFAULT_GLOSSARIES)[number]['file']
