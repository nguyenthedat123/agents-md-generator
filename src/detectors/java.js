import fs from 'node:fs/promises';
import path from 'node:path';

async function readText(target) {
  try {
    return await fs.readFile(target, 'utf8');
  } catch {
    return null;
  }
}

function extractXmlField(text, tag) {
  const match = text.match(new RegExp(`<${tag}>([^<]+)</${tag}>`));
  return match ? match[1].trim() : null;
}

function detectFrameworks(text) {
  const frameworks = [];
  if (/spring-boot/i.test(text)) frameworks.push('Spring Boot');
  if (/quarkus/i.test(text)) frameworks.push('Quarkus');
  if (/io\.micronaut/i.test(text)) frameworks.push('Micronaut');
  return frameworks;
}

/**
 * Detects a Java/Kotlin project via Maven (pom.xml) or Gradle
 * (build.gradle / build.gradle.kts).
 * @param {string} root
 */
export async function detectJava(root) {
  const pomXml = await readText(path.join(root, 'pom.xml'));
  const buildGradle = await readText(path.join(root, 'build.gradle'));
  const buildGradleKts = await readText(path.join(root, 'build.gradle.kts'));
  const gradleFile = buildGradle ?? buildGradleKts;

  if (!pomXml && !gradleFile) return null;

  const combinedText = [pomXml, gradleFile].filter(Boolean).join('\n');
  const frameworks = detectFrameworks(combinedText);
  const isKotlin = Boolean(buildGradleKts) || /\bkotlin\b/i.test(combinedText);
  const languages = [isKotlin ? 'Kotlin' : 'Java'];

  if (pomXml) {
    return {
      ecosystem: 'java',
      name: extractXmlField(pomXml, 'artifactId'),
      description: extractXmlField(pomXml, 'description') ?? extractXmlField(pomXml, 'name'),
      languages,
      packageManager: 'maven',
      installCommand: 'mvn install',
      scripts: {
        build: 'mvn compile',
        test: 'mvn test',
        lint: /checkstyle/i.test(pomXml) ? 'mvn checkstyle:check' : null,
        dev: null,
      },
      frameworks,
      license: extractXmlField(pomXml, 'license'),
    };
  }

  return {
    ecosystem: 'java',
    name: path.basename(root),
    description: null,
    languages,
    packageManager: 'gradle',
    installCommand: './gradlew build',
    scripts: {
      build: './gradlew build',
      test: './gradlew test',
      lint: /checkstyle|ktlint/i.test(gradleFile) ? './gradlew check' : null,
      dev: null,
    },
    frameworks,
    license: null,
  };
}
