/**
 * Gemini AI Integration Module
 * Provides AI-powered study assistance using Google Gemini API
 */

const GeminiAI = {
    // API Configuration - User needs to add their API key
    apiKey: null, // Set via GeminiAI.init('YOUR_API_KEY')
    apiUrl: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent',

    // System context for calculus tutoring
    systemContext: `You are a friendly and encouraging calculus tutor for high school students who are absolute beginners. 
Your teaching style:
- Use simple, everyday language
- Give real-world examples (roller coasters for limits, rocket launches for derivatives)
- Break complex concepts into small steps
- Celebrate small wins
- When explaining math, use clear notation

Topics you can help with:
1. Limits - what they are, how to find them
2. Derivatives - rates of change, power rule, chain rule
3. Integrals - areas under curves, basic integration

Keep responses concise but thorough. Use emojis occasionally to keep it fun! 🚀`,

    // Initialize with API key
    init(apiKey) {
        this.apiKey = apiKey;
        localStorage.setItem('gemini_api_key', apiKey);
        console.log('✅ Gemini AI initialized');
    },

    // Load API key from storage
    loadApiKey() {
        const key = localStorage.getItem('gemini_api_key');
        if (key) {
            this.apiKey = key;
            return true;
        }
        return false;
    },

    // Check if API is configured
    isConfigured() {
        return this.apiKey !== null && this.apiKey.length > 0;
    },

    // Send message to Gemini
    async chat(userMessage, chatHistory = []) {
        if (!this.isConfigured()) {
            return {
                success: false,
                error: 'API key not configured. Please add your Gemini API key.'
            };
        }

        try {
            // Build conversation history
            const contents = [
                {
                    role: 'user',
                    parts: [{ text: this.systemContext }]
                },
                {
                    role: 'model',
                    parts: [{ text: 'I understand! I\'m ready to help you learn calculus in a fun and easy way. What would you like to explore? 🧭' }]
                }
            ];

            // Add chat history
            chatHistory.forEach(msg => {
                contents.push({
                    role: msg.role === 'assistant' ? 'model' : 'user',
                    parts: [{ text: msg.content }]
                });
            });

            // Add current message
            contents.push({
                role: 'user',
                parts: [{ text: userMessage }]
            });

            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    // In a header, so the key stays out of URLs and logs
                    'x-goog-api-key': this.apiKey
                },
                body: JSON.stringify({
                    contents: contents,
                    generationConfig: {
                        temperature: 0.7,
                        topK: 40,
                        topP: 0.95,
                        // Newer models spend part of this on thinking
                        maxOutputTokens: 4096
                    },
                    safetySettings: [
                        {
                            category: 'HARM_CATEGORY_HARASSMENT',
                            threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                        }
                    ]
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error?.message || 'API request failed');
            }

            const data = await response.json();
            const parts = data.candidates?.[0]?.content?.parts || [];
            const aiResponse = parts.filter(part => !part.thought).map(part => part.text || '').join('').trim();
            if (!aiResponse) {
                throw new Error('The AI returned an empty answer. Try rephrasing your question.');
            }

            return {
                success: true,
                message: aiResponse
            };

        } catch (error) {
            console.error('Gemini API Error:', error);
            return {
                success: false,
                error: error.message || 'Failed to get AI response'
            };
        }
    },

    // Quick help for specific topics
    async getTopicHelp(topic) {
        const prompts = {
            limits: 'Explain what a limit is in simple terms. Give me a real-world example.',
            derivatives: 'What is a derivative? Explain it like I\'m a complete beginner.',
            integrals: 'Can you explain what integrals are used for in simple words?',
            'error-detective': 'Give me tips on how to spot common mistakes in calculus solutions.'
        };

        const prompt = prompts[topic] || `Help me understand ${topic} in calculus.`;
        return await this.chat(prompt);
    },

    // Explain a specific problem
    async explainProblem(problem, userQuestion) {
        const prompt = `Here's a calculus problem I'm working on:
${problem}

My question: ${userQuestion}

Please explain step by step!`;

        return await this.chat(prompt);
    },

    // Get a practice problem
    async generatePractice(topic, difficulty = 'easy') {
        const prompt = `Generate a ${difficulty} calculus practice problem about ${topic}. 
Include:
1. The problem
2. A hint (hidden initially)
3. Step-by-step solution

Format it clearly with sections.`;

        return await this.chat(prompt);
    },

    // Motivational message
    async getMotivation() {
        const prompts = [
            'Give me a short motivational message for studying calculus!',
            'Tell me something cool about calculus in 2 sentences.',
            'Share a fun fact about how calculus is used in video games or movies!'
        ];
        const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];
        return await this.chat(randomPrompt);
    }
};

// ===== AI Chat UI Component =====
const AIChat = {
    isOpen: false,
    chatHistory: [],

    // Create chat UI
    createChatWidget() {
        const widget = document.createElement('div');
        widget.id = 'ai-chat-widget';
        widget.innerHTML = `
            <!-- Chat Toggle Button -->
            <button id="ai-chat-toggle" class="fixed bottom-6 right-6 w-16 h-16 rounded-full bg-gradient-to-r from-primary to-secondary shadow-lg flex items-center justify-center text-3xl hover:scale-110 transition-transform z-50">
                🤖
            </button>
            
            <!-- Chat Panel -->
            <div id="ai-chat-panel" class="fixed bottom-24 right-6 w-96 max-w-[calc(100vw-3rem)] glass-card rounded-2xl overflow-hidden shadow-2xl z-50 hidden">
                <!-- Header -->
                <div class="bg-gradient-to-r from-primary to-secondary p-4 flex items-center justify-between">
                    <div class="flex items-center gap-3">
                        <span class="text-2xl">🤖</span>
                        <div>
                            <div class="font-bold text-white">AI Study Assistant</div>
                            <div class="text-xs text-white/70">Powered by Gemini</div>
                        </div>
                    </div>
                    <button id="ai-chat-close" class="text-white/70 hover:text-white">
                        ✕
                    </button>
                </div>
                
                <!-- API Key Setup (shown if not configured) -->
                <div id="ai-setup" class="p-4 bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-b border-amber-500/20">
                    <div class="flex items-start gap-3 mb-3">
                        <span class="text-2xl">🔑</span>
                        <div>
                            <p class="font-semibold text-amber-400 mb-1">Setup Required</p>
                            <p class="text-xs text-gray-400">Get a FREE Gemini API key to enable AI tutoring</p>
                        </div>
                    </div>
                    
                    <div class="space-y-2 mb-3">
                        <div class="flex items-center gap-2 text-xs text-gray-300">
                            <span class="w-5 h-5 rounded-full bg-primary/30 flex items-center justify-center text-[10px]">1</span>
                            <span>Visit <a href="https://aistudio.google.com/app/apikey" target="_blank" class="text-primary hover:underline">Google AI Studio</a></span>
                        </div>
                        <div class="flex items-center gap-2 text-xs text-gray-300">
                            <span class="w-5 h-5 rounded-full bg-primary/30 flex items-center justify-center text-[10px]">2</span>
                            <span>Click "Create API Key" (it's free!)</span>
                        </div>
                        <div class="flex items-center gap-2 text-xs text-gray-300">
                            <span class="w-5 h-5 rounded-full bg-primary/30 flex items-center justify-center text-[10px]">3</span>
                            <span>Paste the key below</span>
                        </div>
                    </div>
                    
                    <div class="flex gap-2">
                        <input type="password" id="api-key-input" 
                               class="flex-1 px-3 py-2 bg-dark rounded-lg text-sm border border-white/10 focus:border-primary focus:outline-none" 
                               placeholder="AIza..." 
                               aria-label="Gemini API Key">
                        <button onclick="AIChat.setApiKey()" 
                                class="px-4 py-2 bg-gradient-to-r from-primary to-secondary rounded-lg text-sm font-bold hover:opacity-90 transition-opacity"
                                aria-label="Save API Key">
                            Save
                        </button>
                    </div>
                    <p class="text-[10px] text-gray-500 mt-2">🔒 Your key is stored locally in your browser only</p>
                </div>
                
                <!-- Chat Messages -->
                <div id="ai-chat-messages" class="h-72 overflow-y-auto p-4 space-y-4">
                    <div class="flex gap-3">
                        <div class="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-lg shrink-0">🤖</div>
                        <div class="bg-white/5 rounded-xl p-3 text-sm">
                            Hi Navigator! 👋 I'm your AI study assistant. Ask me anything about limits, derivatives, or integrals!
                        </div>
                    </div>
                </div>
                
                <!-- Quick Actions -->
                <div class="p-2 border-t border-white/10 flex gap-2 overflow-x-auto">
                    <button onclick="AIChat.quickAction('limits')" class="shrink-0 px-3 py-1 bg-white/5 rounded-full text-xs hover:bg-white/10">🎢 Limits</button>
                    <button onclick="AIChat.quickAction('derivatives')" class="shrink-0 px-3 py-1 bg-white/5 rounded-full text-xs hover:bg-white/10">🚀 Derivatives</button>
                    <button onclick="AIChat.quickAction('integrals')" class="shrink-0 px-3 py-1 bg-white/5 rounded-full text-xs hover:bg-white/10">🧠 Integrals</button>
                    <button onclick="AIChat.quickAction('motivation')" class="shrink-0 px-3 py-1 bg-white/5 rounded-full text-xs hover:bg-white/10">💪 Motivate me!</button>
                </div>
                
                <!-- Input -->
                <div class="p-4 border-t border-white/10">
                    <div class="flex gap-2">
                        <input type="text" id="ai-chat-input" class="flex-1 px-4 py-3 bg-dark-lighter rounded-xl text-sm" placeholder="Ask me anything about calculus...">
                        <button onclick="AIChat.sendMessage()" class="px-4 py-3 bg-gradient-to-r from-primary to-secondary rounded-xl font-bold">
                            ➤
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(widget);
        this.setupEventListeners();
        this.checkApiKey();
    },

    // Setup event listeners
    setupEventListeners() {
        document.getElementById('ai-chat-toggle').addEventListener('click', () => this.toggle());
        document.getElementById('ai-chat-close').addEventListener('click', () => this.close());

        document.getElementById('ai-chat-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });
    },

    // Check and hide API setup if configured
    checkApiKey() {
        if (GeminiAI.loadApiKey()) {
            document.getElementById('ai-setup').style.display = 'none';
        }
    },

    // Set API key
    setApiKey() {
        const key = document.getElementById('api-key-input').value.trim();
        if (key) {
            GeminiAI.init(key);
            document.getElementById('ai-setup').style.display = 'none';
            this.addMessage('assistant', 'Great! AI is now enabled. Ask me anything! 🎉');
        }
    },

    // Toggle chat panel
    toggle() {
        this.isOpen = !this.isOpen;
        document.getElementById('ai-chat-panel').classList.toggle('hidden', !this.isOpen);
    },

    // Close chat
    close() {
        this.isOpen = false;
        document.getElementById('ai-chat-panel').classList.add('hidden');
    },

    // Add message to chat
    addMessage(role, content) {
        const container = document.getElementById('ai-chat-messages');
        const isUser = role === 'user';

        const msgEl = document.createElement('div');
        msgEl.className = `flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`;
        msgEl.innerHTML = `
            <div class="w-8 h-8 rounded-full ${isUser ? 'bg-accent/20' : 'bg-primary/20'} flex items-center justify-center text-lg shrink-0">
                ${isUser ? '👤' : '🤖'}
            </div>
            <div class="${isUser ? 'bg-primary/20' : 'bg-white/5'} rounded-xl p-3 text-sm max-w-[80%]">
                ${this.formatMessage(content)}
            </div>
        `;

        container.appendChild(msgEl);
        container.scrollTop = container.scrollHeight;

        // Save to history
        this.chatHistory.push({ role, content });
    },

    // Format message (basic markdown)
    formatMessage(text) {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`(.*?)`/g, '<code class="bg-white/10 px-1 rounded">$1</code>')
            .replace(/\n/g, '<br>');
    },

    // Send message
    async sendMessage() {
        const input = document.getElementById('ai-chat-input');
        const message = input.value.trim();

        if (!message) return;

        // Keep the earlier turns: chat() adds the new message itself
        const history = this.chatHistory.slice(-10);

        // Add user message
        this.addMessage('user', message);
        input.value = '';

        // Show typing indicator
        this.showTyping();

        // Get AI response
        const response = await GeminiAI.chat(message, history);

        // Remove typing indicator
        this.hideTyping();

        if (response.success) {
            this.addMessage('assistant', response.message);
        } else {
            this.addMessage('assistant', `Sorry, I encountered an error: ${response.error}`);
        }
    },

    // Quick action buttons
    async quickAction(action) {
        this.showTyping();

        let response;
        switch (action) {
            case 'motivation':
                response = await GeminiAI.getMotivation();
                break;
            default:
                response = await GeminiAI.getTopicHelp(action);
        }

        this.hideTyping();

        if (response.success) {
            this.addMessage('assistant', response.message);
        } else {
            this.addMessage('assistant', `Sorry, I encountered an error: ${response.error}`);
        }
    },

    // Show typing indicator
    showTyping() {
        const container = document.getElementById('ai-chat-messages');
        const typing = document.createElement('div');
        typing.id = 'typing-indicator';
        typing.className = 'flex gap-3';
        typing.innerHTML = `
            <div class="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-lg shrink-0">🤖</div>
            <div class="bg-white/5 rounded-xl p-3 text-sm">
                <span class="inline-flex gap-1">
                    <span class="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                    <span class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.1s"></span>
                    <span class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.2s"></span>
                </span>
            </div>
        `;
        container.appendChild(typing);
        container.scrollTop = container.scrollHeight;
    },

    // Hide typing indicator
    hideTyping() {
        const typing = document.getElementById('typing-indicator');
        if (typing) typing.remove();
    },

    // Initialize chat widget
    init() {
        // Only add chat widget if user is logged in
        if (document.getElementById('ai-chat-widget')) return;
        if (typeof Auth !== 'undefined' && Auth.isLoggedIn()) {
            this.createChatWidget();
        }
    }
};

// Show the chat once Firebase confirms who is signed in, however long that takes
window.addEventListener('calcnav:auth', () => AIChat.init());
document.addEventListener('DOMContentLoaded', () => AIChat.init());
