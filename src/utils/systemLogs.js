/**
 * systemLogs.js
 * Rotating log messages for the terminal panel.
 */

export const SYSTEM_LOGS = [
  'Neural net initialized... OK',
  'Loading language model: llama-3.3-70b',
  'Speech recognition module: READY',
  'Cognitive engine: ONLINE',
  'Memory allocation: 3.4 GB',
  'Groq API endpoint: LINKED',
  'Holographic core: STABLE',
  'Firewall active: 128-bit',
  'Scanning environment...',
  'Context window: 131,072 tokens',
  'Latency optimizer: ENABLED',
  'Audio pipeline: ARMED',
  'Multimodal stack: v4.1',
  'Entropy shield: 99.7%',
  'Intent classifier: LOADED',
  'Response synthesizer: READY',
  'Semantic index: 1.2M vectors',
  'WebSpeech API: DETECTED',
  'Real-time stream: ACTIVE',
  'JARVIZ v2.4.1 — operational',
];

/**
 * Returns a deterministic log entry by index (wraps around).
 * @param {number} index
 * @returns {string}
 */
export function getLog(index) {
  return SYSTEM_LOGS[index % SYSTEM_LOGS.length];
}
