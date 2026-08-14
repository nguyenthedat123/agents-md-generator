import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanProject } from '../src/scanner.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rubyFixture = path.join(__dirname, '..', 'examples', 'sample-ruby-project');
const phpFixture = path.join(__dirname, '..', 'examples', 'sample-php-project');
const javaMavenFixture = path.join(__dirname, '..', 'examples', 'sample-java-project');
const javaGradleFixture = path.join(__dirname, '..', 'examples', 'sample-java-gradle-project');

test('detects a Ruby project via Gemfile + gemspec', async () => {
  const metadata = await scanProject(rubyFixture);

  assert.equal(metadata.ecosystem, 'ruby');
  assert.equal(metadata.name, 'sample-ruby-project');
  assert.match(metadata.description, /Sinatra app/);
  assert.equal(metadata.packageManager, 'bundler');
  assert.equal(metadata.installCommand, 'bundle install');
  assert.equal(metadata.scripts.test, 'bundle exec rspec');
  assert.equal(metadata.scripts.lint, 'bundle exec rubocop');
  assert.ok(metadata.frameworks.includes('Sinatra'));
  assert.ok(metadata.frameworks.includes('RSpec'));
  assert.ok(metadata.frameworks.includes('RuboCop'));
  assert.equal(metadata.license, 'MIT');
});

test('detects a PHP project via composer.json', async () => {
  const metadata = await scanProject(phpFixture);

  assert.equal(metadata.ecosystem, 'php');
  assert.equal(metadata.name, 'example/sample-php-project');
  assert.match(metadata.description, /Laravel app/);
  assert.equal(metadata.packageManager, 'composer');
  assert.equal(metadata.installCommand, 'composer install');
  assert.equal(metadata.scripts.test, 'composer test');
  assert.equal(metadata.scripts.lint, 'vendor/bin/php-cs-fixer fix --dry-run');
  assert.ok(metadata.frameworks.includes('Laravel'));
  assert.equal(metadata.license, 'MIT');
});

test('detects a Java (Maven) project via pom.xml', async () => {
  const metadata = await scanProject(javaMavenFixture);

  assert.equal(metadata.ecosystem, 'java');
  assert.equal(metadata.name, 'sample-java-project');
  assert.match(metadata.description, /Spring Boot service/);
  assert.equal(metadata.packageManager, 'maven');
  assert.equal(metadata.installCommand, 'mvn install');
  assert.equal(metadata.scripts.build, 'mvn compile');
  assert.equal(metadata.scripts.test, 'mvn test');
  assert.ok(metadata.frameworks.includes('Spring Boot'));
  assert.deepEqual(metadata.languages, ['Java']);
});

test('detects a Java/Kotlin (Gradle) project via build.gradle.kts', async () => {
  const metadata = await scanProject(javaGradleFixture);

  assert.equal(metadata.ecosystem, 'java');
  assert.equal(metadata.packageManager, 'gradle');
  assert.equal(metadata.installCommand, './gradlew build');
  assert.equal(metadata.scripts.build, './gradlew build');
  assert.equal(metadata.scripts.test, './gradlew test');
  assert.deepEqual(metadata.languages, ['Kotlin']);
  assert.ok(metadata.frameworks.includes('Spring Boot'));
});
