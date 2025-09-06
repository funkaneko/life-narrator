#!/usr/bin/env node

import Anthropic from '@anthropic-ai/sdk';
import fs from 'fs/promises';
import path from 'path';
import chokidar from 'chokidar';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const FANTASY_PROMPTS = [
  "Transform this mundane daily activity into an epic fantasy adventure with dragons, magic, and heroic quests:",
  "Rewrite this boring task as if it were a legendary quest undertaken by a mighty warrior in a mystical realm:",
  "Turn this ordinary activity into a dramatic tale worthy of ancient scrolls, complete with magical creatures and enchanted lands:",
  "Narrate this simple daily event as an epic saga involving wizards, ancient prophecies, and battles against dark forces:",
  "Transform this routine task into a heroic chronicle from a fantasy realm where every action has mythical significance:",
];

function getRandomPrompt() {
  return FANTASY_PROMPTS[Math.floor(Math.random() * FANTASY_PROMPTS.length)];
}

async function readSampleData(filePath) {
  try {
    const data = await fs.readFile(filePath, 'utf8');
    return data.trim().split('\n').filter(line => line.trim());
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error.message);
    process.exit(1);
  }
}

async function transformActivity(activity) {
  const prompt = getRandomPrompt();
  const fullPrompt = `${prompt}

Daily activity: ${activity}

Make it dramatic, fun, and over-the-top! Use vivid imagery, epic language, and fantasy elements. Keep it engaging but not too long (2-3 sentences max).`;

  try {
    const message = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 200,
      messages: [{
        role: 'user',
        content: fullPrompt
      }]
    });

    return message.content[0].text;
  } catch (error) {
    console.error('Error calling Claude API:', error.message);
    return `⚡ The mystical forces are temporarily disrupted... (${activity})`;
  }
}

async function ensureChroniclesDir() {
  const chroniclesDir = path.join(process.cwd(), 'chronicles');
  try {
    await fs.mkdir(chroniclesDir, { recursive: true });
  } catch (error) {
    console.error('Error creating chronicles directory:', error.message);
  }
  return chroniclesDir;
}

async function saveChronicleToFile(chronicles, timestamp = null) {
  const chroniclesDir = await ensureChroniclesDir();
  const date = timestamp || new Date();
  const filename = `chronicle_${date.toISOString().replace(/[:.]/g, '-').slice(0, -5)}.txt`;
  const filepath = path.join(chroniclesDir, filename);
  
  let content = `⚔️ THE CHRONICLES OF DAILY LEGEND ⚔️\n`;
  content += `Generated on: ${date.toLocaleString()}\n`;
  content += `${'='.repeat(60)}\n\n`;
  
  chronicles.forEach((chronicle, index) => {
    content += `📜 CHRONICLE ${index + 1}:\n`;
    content += `🏠 Mundane Reality: ${chronicle.mundane}\n`;
    content += `⚡ Epic Fantasy Version: ${chronicle.epic}\n\n`;
    content += `${'─'.repeat(50)}\n\n`;
  });
  
  content += `🏆 All daily activities have been transformed into legendary tales!\n`;
  content += `🎭 Your mundane life is now an epic fantasy adventure! 🎭\n`;
  
  await fs.writeFile(filepath, content, 'utf8');
  console.log(`💾 Chronicle saved to: ${filename}`);
  return filepath;
}

async function generateChronicles(sampleDataPath, saveToFile = false) {
  const activities = await readSampleData(sampleDataPath);
  const chronicles = [];
  
  console.log(`\n🔍 Found ${activities.length} mundane activities to transform...\n`);

  for (let i = 0; i < activities.length; i++) {
    const activity = activities[i];
    if (!activity.trim()) continue;

    console.log(`📜 CHRONICLE ${i + 1}:`);
    console.log(`🏠 Mundane Reality: ${activity}`);
    console.log('⚡ Epic Fantasy Version:');
    
    const epicVersion = await transformActivity(activity);
    console.log(`   ${epicVersion}\n`);
    console.log('─'.repeat(50));
    
    chronicles.push({
      mundane: activity,
      epic: epicVersion
    });
  }
  
  if (saveToFile && chronicles.length > 0) {
    await saveChronicleToFile(chronicles);
  }
  
  return chronicles;
}

async function watchFile(filePath) {
  console.log(`👁️ Watching ${filePath} for changes...`);
  console.log('Press Ctrl+C to stop watching\n');
  
  const watcher = chokidar.watch(filePath, {
    persistent: true,
    ignoreInitial: true
  });
  
  watcher.on('change', async () => {
    console.log(`🔄 ${path.basename(filePath)} has been modified! Generating new chronicles...\n`);
    try {
      await generateChronicles(filePath, true);
      console.log(`\n👁️ Still watching ${path.basename(filePath)} for changes...\n`);
    } catch (error) {
      console.error('Error generating chronicles:', error.message);
    }
  });
  
  watcher.on('error', error => {
    console.error('File watcher error:', error);
  });
  
  return watcher;
}

async function main() {
  console.log('⚔️ THE CHRONICLES OF DAILY LEGEND ⚔️\n');
  console.log('Transforming mundane activities into EPIC FANTASY ADVENTURES!\n');
  console.log('='.repeat(60));

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('\n❌ Error: ANTHROPIC_API_KEY environment variable is not set!');
    console.log('\n🔧 To fix this, set your API key:');
    console.log('   export ANTHROPIC_API_KEY="your-api-key-here"');
    console.log('\n🌐 Get your API key from: https://console.anthropic.com/');
    process.exit(1);
  }

  const sampleDataPath = path.join(process.cwd(), 'sample-data.txt');
  
  // Check command line arguments
  const args = process.argv.slice(2);
  const watchMode = args.includes('--watch') || args.includes('-w');
  const saveMode = args.includes('--save') || args.includes('-s');
  
  if (watchMode) {
    // Generate initial chronicles and save them
    await generateChronicles(sampleDataPath, true);
    // Start watching for changes
    await watchFile(sampleDataPath);
    
    // Keep the process running
    process.on('SIGINT', () => {
      console.log('\n👋 Stopping file watcher. Your chronicles are saved!');
      process.exit(0);
    });
    
    // Keep alive
    setInterval(() => {}, 1000);
  } else {
    // Original behavior with optional save
    await generateChronicles(sampleDataPath, saveMode);
    console.log('\n🏆 All daily activities have been transformed into legendary tales!');
    console.log('🎭 Your mundane life is now an epic fantasy adventure! 🎭');
    
    if (saveMode) {
      console.log('\n💡 Tip: Use --watch to automatically generate chronicles when sample-data.txt changes');
    } else {
      console.log('\n💡 Tip: Use --save to save chronicles to files, or --watch for automatic generation');
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}