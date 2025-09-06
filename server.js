import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(__dirname));

function parseChronicleFile(filepath) {
    try {
        const content = fs.readFileSync(filepath, 'utf-8');
        const lines = content.split('\n');
        
        let timestamp = '';
        const entries = [];
        let currentEntry = {};
        let inEpicSection = false;
        let epicLines = [];
        
        for (const line of lines) {
            if (line.startsWith('Generated on:')) {
                timestamp = line;
            } else if (line.startsWith('📜 CHRONICLE')) {
                if (currentEntry.mundane && currentEntry.epic) {
                    entries.push({ ...currentEntry });
                }
                currentEntry = {};
                inEpicSection = false;
                epicLines = [];
            } else if (line.startsWith('🏠 Mundane Reality:')) {
                currentEntry.mundane = line.replace('🏠 Mundane Reality: ', '').trim();
            } else if (line.startsWith('⚡ Epic Fantasy Version:')) {
                inEpicSection = true;
                const epicStart = line.replace('⚡ Epic Fantasy Version: ', '').trim();
                if (epicStart) {
                    epicLines = [epicStart];
                } else {
                    epicLines = [];
                }
            } else if (inEpicSection && line.trim() && !line.startsWith('─')) {
                if (!line.startsWith('📜') && !line.startsWith('🏆') && !line.startsWith('🎭')) {
                    epicLines.push(line.trim());
                }
            } else if (line.startsWith('─')) {
                if (inEpicSection && epicLines.length > 0) {
                    currentEntry.epic = epicLines.join(' ').trim();
                    inEpicSection = false;
                }
            }
        }
        
        if (currentEntry.mundane && (currentEntry.epic || epicLines.length > 0)) {
            if (!currentEntry.epic && epicLines.length > 0) {
                currentEntry.epic = epicLines.join(' ').trim();
            }
            entries.push(currentEntry);
        }
        
        return {
            timestamp: timestamp || 'Unknown timestamp',
            entries: entries
        };
    } catch (error) {
        console.error('Error parsing chronicle file:', filepath, error);
        return {
            timestamp: 'Error reading file',
            entries: []
        };
    }
}

app.get('/api/chronicles', (req, res) => {
    try {
        const chroniclesDir = path.join(__dirname, 'chronicles');
        
        if (!fs.existsSync(chroniclesDir)) {
            return res.json({ chronicles: [] });
        }
        
        const files = fs.readdirSync(chroniclesDir)
            .filter(file => file.endsWith('.txt'))
            .sort((a, b) => {
                const statA = fs.statSync(path.join(chroniclesDir, a));
                const statB = fs.statSync(path.join(chroniclesDir, b));
                return statB.mtime.getTime() - statA.mtime.getTime();
            });
        
        const chronicles = files.map(filename => {
            const filepath = path.join(chroniclesDir, filename);
            const parsed = parseChronicleFile(filepath);
            
            return {
                filename: filename,
                timestamp: parsed.timestamp,
                entries: parsed.entries
            };
        });
        
        res.json({ chronicles });
    } catch (error) {
        console.error('Error reading chronicles:', error);
        res.status(500).json({ 
            error: 'Failed to read chronicles',
            message: error.message 
        });
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`🏰 Chronicles of Legend server running at http://localhost:${PORT}`);
    console.log(`📜 Serving chronicles from: ${path.join(__dirname, 'chronicles')}`);
});