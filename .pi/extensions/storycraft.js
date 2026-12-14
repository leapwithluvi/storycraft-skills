// StoryCraft extension for Pi.
// Injects the using-storycraft bootstrap into every provider request.
// Adapted from obra/superpowers (MIT, Copyright (c) 2025 Jesse Vincent).
// See THIRD_PARTY_NOTICES.md for the full license text.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXTREMELY_IMPORTANT_MARKER = '<EXTREMELY_IMPORTANT>';
const BOOTSTRAP_MARKER = 'storycraft:using-storycraft bootstrap for pi';

const extensionDir = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(extensionDir, '../..');
const skillsDir = resolve(packageRoot, 'skills');
const bootstrapSkillPath = resolve(skillsDir, 'using-storycraft', 'SKILL.md');

let cachedBootstrap;

export default function storycraftPiExtension(pi) {
  let bootstrapTimestamp = Date.now();

  pi.on('session_start', async () => {
    bootstrapTimestamp = Date.now();
  });

  pi.on('session_compact', async () => {
    bootstrapTimestamp = Date.now();
  });

  // Messages returned from a context handler are sent to the provider but never
  // written to session history, so the bootstrap is injected into every
  // provider request for the whole session.
  pi.on('context', async (event) => {
    if (event.messages.some(messageContainsBootstrap)) return;

    const bootstrap = getBootstrapContent();
    if (!bootstrap) return;

    const bootstrapMessage = {
      role: 'user',
      content: [{ type: 'text', text: bootstrap }],
      timestamp: bootstrapTimestamp,
    };

    const insertAt = firstNonCompactionSummaryIndex(event.messages);
    return {
      messages: [
        ...event.messages.slice(0, insertAt),
        bootstrapMessage,
        ...event.messages.slice(insertAt),
      ],
    };
  });
}

export function getBootstrapContent() {
  if (cachedBootstrap !== undefined) return cachedBootstrap;

  try {
    const body = stripFrontmatter(readFileSync(bootstrapSkillPath, 'utf8'));
    cachedBootstrap = `${EXTREMELY_IMPORTANT_MARKER}
${BOOTSTRAP_MARKER}

StoryCraft skills are active.

The using-storycraft skill content is included below and is already loaded for this Pi session. Follow it now. Do not try to load using-storycraft again.

${body}

StoryCraft plugin directory: ${packageRoot}
A skill's references/ links resolve against ${packageRoot}/skills/<skill-name>/ and the project templates live in ${packageRoot}/templates/.

${piToolMapping()}
</EXTREMELY_IMPORTANT>`;
  } catch {
    cachedBootstrap = null;
  }
  return cachedBootstrap;
}

function stripFrontmatter(content) {
  const match = content.match(/^---\n[\s\S]*?\n---\n([\s\S]*)$/);
  return (match ? match[1] : content).trim();
}

function piToolMapping() {
  return `## Pi tool mapping

Pi has native skills but does not expose Claude Code's \`Skill\` tool. When a StoryCraft instruction says to invoke a skill, use Pi's native skill system instead: load the relevant \`SKILL.md\` with \`read\` when the skill applies, or let the author invoke \`/skill:name\` explicitly.

Pi's built-in coding tools are lowercase: \`read\`, \`write\`, \`edit\`, \`bash\`, plus optional \`grep\`, \`find\`, and \`ls\`. Use them to read and update \`story-state.md\`, \`story-bible.md\`, and manuscript files.

Pi does not ship a standard task-list tool. If an installed todo/task tool is available, use it. Otherwise track work in \`story-state.md\` or a repo-local \`TODO.md\`.`;
}

function messageContainsBootstrap(message) {
  const content = message && message.content;
  if (typeof content === 'string') return content.includes(BOOTSTRAP_MARKER);
  if (!Array.isArray(content)) return false;
  return content.some((part) =>
    part && typeof part === 'object' && part.type === 'text' &&
    typeof part.text === 'string' && part.text.includes(BOOTSTRAP_MARKER));
}

function firstNonCompactionSummaryIndex(messages) {
  let index = 0;
  while (messages[index] && messages[index].role === 'compactionSummary') index += 1;
  return index;
}
