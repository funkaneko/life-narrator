class ChronicleViewer {
    constructor() {
        this.chronicles = [];
        this.currentChronicle = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadChronicles();
    }

    bindEvents() {
        document.getElementById('refresh-btn').addEventListener('click', () => {
            this.loadChronicles();
        });

        document.getElementById('close-modal').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('chronicle-modal').addEventListener('click', (e) => {
            if (e.target.id === 'chronicle-modal') {
                this.closeModal();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }

    async loadChronicles() {
        try {
            this.showLoading();
            const response = await fetch('/api/chronicles');
            if (!response.ok) {
                throw new Error('Failed to fetch chronicles');
            }
            const data = await response.json();
            this.chronicles = data.chronicles;
            this.renderChronicles();
            this.updateCount();
        } catch (error) {
            console.error('Error loading chronicles:', error);
            this.showError('Failed to load chronicles. Please make sure the server is running.');
        }
    }

    showLoading() {
        const grid = document.getElementById('chronicles-grid');
        grid.innerHTML = `
            <div class="loading-scroll">
                <div class="scroll-text">📜 Loading Epic Chronicles...</div>
            </div>
        `;
    }

    showError(message) {
        const grid = document.getElementById('chronicles-grid');
        grid.innerHTML = `
            <div class="loading-scroll">
                <div class="scroll-text" style="color: var(--deep-red);">⚠️ ${message}</div>
            </div>
        `;
    }

    renderChronicles() {
        const grid = document.getElementById('chronicles-grid');
        
        if (this.chronicles.length === 0) {
            grid.innerHTML = `
                <div class="loading-scroll">
                    <div class="scroll-text">📜 No Chronicles Found</div>
                    <p style="margin-top: 1rem; font-size: 1rem; opacity: 0.7;">
                        Create some chronicles first, then refresh to see them here.
                    </p>
                </div>
            `;
            return;
        }

        grid.innerHTML = this.chronicles.map(chronicle => this.createChronicleCard(chronicle)).join('');
    }

    createChronicleCard(chronicle) {
        const preview = this.createPreview(chronicle.entries);
        const formattedDate = this.formatDate(chronicle.timestamp);
        
        return `
            <div class="chronicle-card" onclick="chronicleViewer.openModal('${chronicle.filename}')">
                <div class="chronicle-header">
                    <div class="chronicle-title">Chronicle of ${formattedDate}</div>
                    <div class="chronicle-date">${chronicle.timestamp}</div>
                </div>
                <div class="chronicle-preview">
                    ${preview}
                </div>
            </div>
        `;
    }

    createPreview(entries) {
        if (!entries || entries.length === 0) return '<em>No entries found</em>';
        
        const firstFewEntries = entries.slice(0, 3);
        return firstFewEntries.map(entry => `
            <div class="chronicle-entry">
                <div style="font-size: 0.85rem; color: var(--brown); margin-bottom: 0.3rem;">
                    🏠 ${this.truncateText(entry.mundane, 80)}
                </div>
            </div>
        `).join('');
    }

    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    formatDate(timestamp) {
        try {
            const dateStr = timestamp.replace('Generated on: ', '').trim();
            const parts = dateStr.split(' ');
            if (parts.length >= 1) {
                return parts[0];
            }
            return 'Unknown Date';
        } catch (error) {
            return 'Unknown Date';
        }
    }

    async openModal(filename) {
        try {
            const chronicle = this.chronicles.find(c => c.filename === filename);
            if (!chronicle) {
                console.error('Chronicle not found:', filename);
                return;
            }

            this.currentChronicle = chronicle;
            
            document.getElementById('modal-title').textContent = `Chronicle of ${this.formatDate(chronicle.timestamp)}`;
            document.getElementById('modal-timestamp').textContent = chronicle.timestamp;
            document.getElementById('modal-content').innerHTML = this.createFullContent(chronicle.entries);
            
            document.getElementById('chronicle-modal').style.display = 'block';
            document.body.style.overflow = 'hidden';
        } catch (error) {
            console.error('Error opening modal:', error);
        }
    }

    createFullContent(entries) {
        if (!entries || entries.length === 0) {
            return '<div class="chronicle-entry"><em>No entries found in this chronicle</em></div>';
        }

        return entries.map((entry, index) => `
            <div class="chronicle-entry">
                <div class="mundane">📜 CHRONICLE ${index + 1}:</div>
                <div class="mundane">🏠 Mundane Reality: ${entry.mundane}</div>
                <div class="epic">⚡ Epic Fantasy Version: ${entry.epic}</div>
            </div>
        `).join('');
    }

    closeModal() {
        document.getElementById('chronicle-modal').style.display = 'none';
        document.body.style.overflow = 'auto';
        this.currentChronicle = null;
    }

    updateCount() {
        const count = this.chronicles.length;
        const countElement = document.getElementById('chronicle-count');
        const text = count === 1 ? '1 Chronicle Found' : `${count} Chronicles Found`;
        countElement.textContent = text;
    }
}

let chronicleViewer;

document.addEventListener('DOMContentLoaded', () => {
    chronicleViewer = new ChronicleViewer();
});