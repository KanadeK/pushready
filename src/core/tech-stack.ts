import type { TechStackDetection, TechStackId } from '../types';
import { getBaseName, getExtension, normalizePath } from './paths';
import { redactSensitiveText } from './redaction';

const stackNames: Readonly<Record<TechStackId, string>> = Object.freeze({
  node: 'Node.js',
  python: 'Python',
  go: 'Go',
  rust: 'Rust',
  java: 'Java',
  godot: 'Godot',
  unity: 'Unity',
  dotnet: '.NET',
});

const stackOrder: readonly TechStackId[] = Object.freeze([
  'node',
  'python',
  'go',
  'rust',
  'java',
  'godot',
  'unity',
  'dotnet',
]);

export function detectTechStacks(paths: readonly string[]): TechStackDetection[] {
  const evidence = new Map<TechStackId, Set<string>>();

  for (const path of paths) {
    const normalized = normalizePath(path);
    const lowerPath = normalized.toLowerCase();
    const baseName = getBaseName(lowerPath);
    const extension = getExtension(lowerPath);
    const ids = detectPathStacks(lowerPath, baseName, extension);

    for (const id of ids) {
      const entries = evidence.get(id) ?? new Set<string>();
      entries.add(redactSensitiveText(normalized));
      evidence.set(id, entries);
    }
  }

  return stackOrder.flatMap((id) => {
    const entries = evidence.get(id);
    if (!entries) return [];
    return [
      {
        id,
        name: stackNames[id],
        evidence: [...entries].sort(compareText),
      },
    ];
  });
}

function detectPathStacks(lowerPath: string, baseName: string, extension: string): TechStackId[] {
  const ids: TechStackId[] = [];

  if (baseName === 'package.json') ids.push('node');
  if (baseName === 'pyproject.toml' || baseName === 'requirements.txt' || baseName === 'pipfile') {
    ids.push('python');
  }
  if (baseName === 'go.mod') ids.push('go');
  if (baseName === 'cargo.toml') ids.push('rust');
  if (baseName === 'pom.xml' || baseName === 'build.gradle' || baseName === 'build.gradle.kts') {
    ids.push('java');
  }
  if (baseName === 'project.godot') ids.push('godot');
  if (lowerPath === 'projectsettings/projectversion.txt') ids.push('unity');
  if (extension === '.csproj') ids.push('dotnet');

  return ids;
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
