/**
 * PROJETO INTEGRADOR - GRIMÓRIO DIGITAL
 * Gerenciador de Fichas de RPG Multissistema
 */

// Estado Global da Aplicação
const state = {
    characters: [],
    currentSystem: null,
    systemsConfig: {}, // Será carregado via JSON
    darkMode: true
};

// --- 1. STORAGE SERVICE (Persistência Local) ---
const storageService = {
    save: (data) => {
        try {
            localStorage.setItem('rpg_sheets_v2', JSON.stringify(data));
        } catch (e) {
            // Tratamento específico para erro de cota (QuotaExceededError)
            console.error("Erro de Storage:", e);
            alert("ERRO CRÍTICO: Espaço do navegador cheio!\n\nO LocalStorage tem limite de ~5MB. Sua ficha não foi salva corretamente.\n\nDica: Use ferramentas online para 'Comprimir PDF' antes de enviar.");
        }
    },
    load: () => {
        const data = localStorage.getItem('rpg_sheets_v2');
        if (!data) return JSON.parse(localStorage.getItem('rpg_sheets')) || [];
        return JSON.parse(data);
    },
    saveTheme: (isDark) => {
        localStorage.setItem('rpg_theme_dark', isDark);
    },
    loadTheme: () => {
        const theme = localStorage.getItem('rpg_theme_dark');
        return theme === null ? true : theme === 'true';
    }
};

// --- 2. API SERVICE (DiceBear + JSON Local) ---
const apiService = {
    // Requisito: Fetch em JSON local
    async loadSystemsConfig() {
        try {
            const response = await fetch('data/systems.json');
            if (!response.ok) throw new Error('Erro ao carregar configurações');
            return await response.json();
        } catch (error) {
            console.error("Falha ao carregar sistemas:", error);
            // Fallback caso o JSON falhe
            return {};
        }
    },

    // Geração de Avatar (API Externa)
    getAvatarUrl(seed, type = 'adventurer') {
        return `https://api.dicebear.com/9.x/${type}/svg?seed=${encodeURIComponent(seed)}`;
    }
};

// --- 3. APLICAÇÃO PRINCIPAL ---
const app = {
    async init() {
        // Carregamento Assíncrono Inicial
        state.systemsConfig = await apiService.loadSystemsConfig();
        state.characters = storageService.load();
        state.darkMode = storageService.loadTheme();
        
        this.updateThemeClasses();
        
        // Verifica se carregou config, senão mostra erro
        if (Object.keys(state.systemsConfig).length === 0) {
            document.getElementById('app-root').innerHTML = '<p class="text-red-500 text-center mt-10">Erro crítico: Configuração de sistemas não encontrada (data/systems.json).</p>';
            return;
        }

        this.renderHub();
    },

    // --- LÓGICA DE TEMA (CLARO/ESCURO) ---
    toggleTheme() {
        state.darkMode = !state.darkMode;
        storageService.saveTheme(state.darkMode);
        this.updateThemeClasses();
        this.applyTheme(state.currentSystem);
    },

    updateThemeClasses() {
        const html = document.documentElement;
        const icon = document.getElementById('theme-icon');
        
        if (state.darkMode) {
            html.classList.add('dark');
            icon.className = 'fa-solid fa-sun';
        } else {
            html.classList.remove('dark');
            icon.className = 'fa-solid fa-moon';
        }
    },

    applyTheme(systemName) {
        const body = document.getElementById('main-body');
        const header = document.getElementById('main-header');
        const icon = document.getElementById('header-icon');
        const span = document.getElementById('header-span');
        
        body.className = "flex flex-col min-h-screen transition-all duration-700 bg-fixed bg-cover text-gray-900 dark:text-e0e0e0";
        
        // Configuração Padrão (Hub)
        if (!systemName || !state.systemsConfig[systemName]) {
            if (state.darkMode) {
                body.classList.add('bg-gradient-to-br', 'from-gray-900', 'via-gray-900', 'to-black');
            } else {
                body.classList.add('bg-gradient-to-br', 'from-gray-100', 'via-gray-200', 'to-white');
            }
            
            header.className = "bg-white/90 dark:bg-gray-900/90 border-b border-gray-200 dark:border-gray-800 p-4 shadow-lg sticky top-0 z-50 transition-colors duration-500 backdrop-blur";
            icon.className = "fa-solid fa-dragon text-3xl text-gray-600 dark:text-gray-400 transition-colors duration-500";
            span.className = "text-gray-500 transition-colors duration-500";
            return;
        }

        const config = state.systemsConfig[systemName];
        body.classList.add('bg-gradient-to-br');
        
        if (state.darkMode) {
            config.bgGradient.split(' ').forEach(cls => body.classList.add(cls));
        } else {
            config.bgGradientLight.split(' ').forEach(cls => body.classList.add(cls));
        }

        if(config.themeClass) body.classList.add(config.themeClass);

        header.className = `${config.headerColor} backdrop-blur border-b border-gray-200/20 dark:border-white/10 p-4 shadow-lg sticky top-0 z-50 transition-colors duration-500`;
        icon.className = `fa-solid ${config.icon} text-3xl ${config.color} transition-colors duration-500`;
        span.className = `${config.color} transition-colors duration-500`;
    },

    // --- TELAS ---

    // 1. HUB DE SISTEMAS
    renderHub() {
        state.currentSystem = null;
        this.applyTheme(null);
        const root = document.getElementById('app-root');
        const counts = state.characters.reduce((acc, char) => {
            acc[char.system] = (acc[char.system] || 0) + 1;
            return acc;
        }, {});

        root.innerHTML = `
            <div class="text-center mb-10 animate-fade-in-up">
                <h2 class="text-4xl md:text-5xl font-bold text-gray-800 dark:text-white mb-4 rpg-font">Escolha seu Sistema</h2>
                <p class="text-gray-600 dark:text-gray-400 text-lg">Selecione o universo para acessar suas fichas.</p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                ${Object.keys(state.systemsConfig).map(key => {
                    const sys = state.systemsConfig[key];
                    const count = counts[key] || 0;
                    return `
                        <div onclick="app.renderSystemPage('${key}')" 
                             class="system-card group cursor-pointer bg-white dark:bg-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-white/30 rounded-xl p-6 relative overflow-hidden shadow-xl">
                            <div class="absolute -right-6 -top-6 text-9xl opacity-5 group-hover:opacity-10 transition-opacity text-black dark:text-white">
                                <i class="fa-solid ${sys.icon}"></i>
                            </div>
                            <div class="relative z-10 flex flex-col h-full">
                                <div class="text-4xl ${sys.color} mb-4"><i class="fa-solid ${sys.icon}"></i></div>
                                <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2 font-serif">${sys.name}</h3>
                                <p class="text-gray-600 dark:text-gray-400 text-sm mb-6 flex-grow">${sys.description}</p>
                                <div class="flex justify-between items-center border-t border-gray-200 dark:border-gray-700 pt-4">
                                    <span class="text-xs font-mono text-gray-500 uppercase tracking-widest">Fichas salvas</span>
                                    <span class="text-xl font-bold text-gray-800 dark:text-white bg-gray-100 dark:bg-gray-900 px-3 py-1 rounded-full border border-gray-300 dark:border-gray-700">${count}</span>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    // 2. LISTA DE PERSONAGENS DO SISTEMA
    renderSystemPage(systemName) {
        state.currentSystem = systemName;
        this.applyTheme(systemName);
        const config = state.systemsConfig[systemName];
        const chars = state.characters.filter(c => c.system === systemName);
        const root = document.getElementById('app-root');

        root.innerHTML = `
            <div class="animate-fade-in-up">
                <div class="flex flex-col md:flex-row justify-between items-center mb-8 gap-4 border-b border-gray-200/20 dark:border-white/10 pb-6">
                    <div class="flex items-center gap-4">
                        <button onclick="app.renderHub()" class="text-gray-600 dark:text-white/50 hover:text-black dark:hover:text-white transition text-xl">
                            <i class="fa-solid fa-arrow-left"></i>
                        </button>
                        <div>
                            <h2 class="text-4xl font-bold text-gray-900 dark:text-white rpg-font flex items-center gap-3">
                                <i class="fa-solid ${config.icon} ${config.color}"></i> ${config.name}
                            </h2>
                            <p class="text-gray-600 dark:text-white/60 mt-1">Gerenciando fichas deste sistema</p>
                        </div>
                    </div>
                    <button onclick="app.renderCreateForm('${systemName}')" class="${config.buttonClass} px-6 py-3 rounded-lg shadow-lg font-bold transition flex items-center gap-2 border border-white/10">
                        <i class="fa-solid fa-plus"></i> Nova Ficha
                    </button>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    ${chars.length === 0 ? 
                        `<div class="col-span-full text-center py-20 border-2 border-dashed border-gray-400 dark:border-white/10 rounded-lg bg-white/50 dark:bg-black/20">
                            <i class="fa-solid fa-scroll text-6xl text-gray-400 dark:text-white/20 mb-4"></i>
                            <p class="text-xl text-gray-500 dark:text-white/50">Nenhuma ficha de ${config.name} encontrada.</p>
                            <button onclick="app.renderCreateForm('${systemName}')" class="${config.color} hover:underline mt-2 font-bold">Criar a primeira?</button>
                        </div>` 
                        : ''}
                    
                    ${chars.map(char => {
                        const avatarStyle = (char.system === 'ordem' || char.system === 'coc') ? 'notionists' : 'adventurer';
                        const avatarSrc = char.avatar || apiService.getAvatarUrl(char.name, avatarStyle);
                        
                        return `
                        <div class="character-card bg-white/90 dark:bg-gray-900/80 backdrop-blur rounded-xl overflow-hidden shadow-lg border border-gray-200 dark:border-white/10 group">
                            <div class="h-28 bg-gradient-to-r ${state.darkMode ? config.bgGradient : config.bgGradientLight} opacity-80 flex items-center justify-center relative overflow-hidden">
                                <img src="${avatarSrc}" class="absolute w-full h-full object-cover opacity-30 blur-sm">
                                <div class="w-20 h-20 rounded-full border-4 border-white dark:border-gray-900 bg-gray-200 dark:bg-gray-800 shadow-xl z-10 overflow-hidden relative">
                                    <img src="${avatarSrc}" class="w-full h-full object-cover" alt="Avatar">
                                </div>
                            </div>
                            <div class="p-5 relative">
                                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-1 text-center">${char.name}</h3>
                                <p class="text-sm text-gray-600 dark:text-gray-400 mb-4 text-center">${char.class} - Nível ${char.level}</p>
                                <div class="flex justify-between items-center mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                                    <span class="text-xs text-gray-500 flex items-center gap-1">
                                        <i class="fa-solid ${char.pdfData ? 'fa-file-pdf text-red-500' : 'fa-file text-gray-500'}"></i>
                                        ${char.pdfData ? 'PDF' : 'Vazio'}
                                    </span>
                                    <div class="flex gap-2">
                                        <button onclick="event.stopPropagation(); app.deleteCharacter('${char.id}')" class="text-gray-400 hover:text-red-500 transition px-2 cursor-pointer relative z-10" title="Excluir Ficha"><i class="fa-solid fa-trash"></i></button>
                                        <button onclick="app.renderEditor('${char.id}')" class="${config.buttonClass} px-4 py-1 rounded text-sm font-bold transition">Abrir</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `}).join('')}
                </div>
            </div>
        `;
    },

    // 3. FORMULÁRIO DE CRIAÇÃO
    renderCreateForm(preSelectedSystem = '') {
        const root = document.getElementById('app-root');
        const config = state.systemsConfig[preSelectedSystem] || { buttonClass: 'bg-blue-600', color: 'text-blue-500' };

        let systemFieldHtml = '';
        if (preSelectedSystem) {
            systemFieldHtml = `
                <label class="block text-sm text-gray-600 dark:text-gray-400 mb-1">Sistema</label>
                <div class="w-full bg-gray-100 dark:bg-black/50 border border-gray-300 dark:border-gray-600 rounded p-2 text-gray-500 dark:text-gray-400 cursor-not-allowed font-bold flex items-center gap-2">
                    <i class="fa-solid fa-lock text-xs"></i> ${state.systemsConfig[preSelectedSystem].name}
                    <input type="hidden" name="system" value="${preSelectedSystem}">
                </div>
            `;
        } else {
            systemFieldHtml = `
                <label class="block text-sm text-gray-600 dark:text-gray-400 mb-1">Sistema</label>
                <select name="system" id="system-select" class="w-full bg-white dark:bg-black/50 border border-gray-300 dark:border-gray-600 rounded p-2 text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none" onchange="app.applyTheme(this.value)">
                    ${Object.keys(state.systemsConfig).map(sys => 
                        `<option value="${sys}">${state.systemsConfig[sys].name}</option>`
                    ).join('')}
                </select>
            `;
        }

        root.innerHTML = `
            <div class="max-w-3xl mx-auto bg-white/90 dark:bg-gray-800/90 backdrop-blur p-8 rounded-xl shadow-2xl border border-gray-200 dark:border-white/10 animate-fade-in-up">
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-2xl font-bold text-gray-900 dark:text-white"><i class="fa-solid fa-feather-pointed ${config.color}"></i> Nova Ficha</h2>
                    <button onclick="${preSelectedSystem ? `app.renderSystemPage('${preSelectedSystem}')` : 'app.renderHub()'}" class="text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white"><i class="fa-solid fa-times"></i> Cancelar</button>
                </div>
                
                <form id="create-form" onsubmit="app.handleCreateSubmit(event)" class="space-y-6">
                    
                    <!-- SEÇÃO DE AVATAR -->
                    <div class="bg-gray-100 dark:bg-black/30 p-4 rounded-lg border border-gray-300 dark:border-gray-700">
                        <label class="block text-sm text-gray-600 dark:text-gray-400 mb-3 font-bold uppercase tracking-wider">Avatar do Personagem</label>
                        <div class="flex flex-col md:flex-row gap-6 items-center">
                            <div class="w-24 h-24 rounded-full border-2 border-gray-400 dark:border-gray-500 bg-white dark:bg-gray-900 overflow-hidden flex-shrink-0 relative">
                                <img id="avatar-preview" src="https://api.dicebear.com/9.x/adventurer/svg?seed=Hero" class="w-full h-full object-cover">
                            </div>
                            <div class="flex-grow space-y-3 w-full">
                                <div class="flex gap-4">
                                    <label class="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="avatarType" value="dicebear" checked onchange="app.toggleAvatarInput(this.value)" class="text-blue-500 focus:ring-blue-500">
                                        <span class="text-sm text-gray-800 dark:text-white">Gerar (DiceBear API)</span>
                                    </label>
                                    <label class="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="avatarType" value="upload" onchange="app.toggleAvatarInput(this.value)" class="text-blue-500 focus:ring-blue-500">
                                        <span class="text-sm text-gray-800 dark:text-white">Upload Imagem</span>
                                    </label>
                                </div>
                                
                                <!-- Inputs Condicionais -->
                                <div id="dicebear-input">
                                    <input type="text" id="avatar-seed" placeholder="Digite uma 'semente' (ex: nome do char)" class="w-full bg-white dark:bg-black/50 border border-gray-300 dark:border-gray-600 rounded p-2 text-gray-900 dark:text-white text-sm" oninput="app.updateAvatarPreview()">
                                    <p class="text-[10px] text-gray-500 mt-1">Usa a API pública DiceBear para gerar avatares únicos.</p>
                                </div>
                                <div id="upload-input" class="hidden">
                                    <input type="file" id="avatar-file" accept="image/*" class="w-full text-sm text-gray-500 dark:text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gray-200 dark:file:bg-gray-700 file:text-gray-700 dark:file:text-white hover:file:bg-gray-300 dark:hover:file:bg-gray-600" onchange="app.handleAvatarUpload(this)">
                                    <p class="text-[10px] text-gray-500 mt-1">Máximo 1MB. Será salvo no navegador.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm text-gray-600 dark:text-gray-400 mb-1">Nome do Personagem</label>
                            <input type="text" name="name" required class="w-full bg-white dark:bg-black/50 border border-gray-300 dark:border-gray-600 rounded p-2 text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none" oninput="app.syncNameWithAvatar(this.value)">
                        </div>
                        <div>${systemFieldHtml}</div>
                    </div>
                    
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm text-gray-600 dark:text-gray-400 mb-1">Classe/Ocupação</label>
                            <input type="text" name="class" required class="w-full bg-white dark:bg-black/50 border border-gray-300 dark:border-gray-600 rounded p-2 text-gray-900 dark:text-white">
                        </div>
                        <div>
                            <label class="block text-sm text-gray-600 dark:text-gray-400 mb-1">Nível</label>
                            <input type="number" name="level" value="1" min="1" class="w-full bg-white dark:bg-black/50 border border-gray-300 dark:border-gray-600 rounded p-2 text-gray-900 dark:text-white">
                        </div>
                    </div>

                    <div class="border-t border-gray-200 dark:border-gray-700 pt-4">
                        <label class="block text-sm text-gray-600 dark:text-gray-400 mb-2 font-bold"><i class="fa-solid fa-file-pdf"></i> PDF da Ficha (Opcional)</label>
                        <div class="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:bg-gray-100 dark:hover:bg-gray-700/50 transition cursor-pointer relative bg-gray-50 dark:bg-black/20">
                            <input type="file" id="pdf-upload" accept="application/pdf" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onchange="app.handleFilePreview(this)">
                            <div id="file-label">
                                <i class="fa-solid fa-cloud-arrow-up text-3xl text-gray-400 dark:text-gray-500 mb-2"></i>
                                <p class="text-sm text-gray-500 dark:text-gray-400">Clique ou arraste um PDF aqui</p>
                            </div>
                        </div>
                    </div>

                    <button type="submit" class="w-full ${config.buttonClass} font-bold py-3 rounded mt-4 transition shadow-lg">Criar Personagem</button>
                </form>
            </div>
        `;
    },

    // 4. EDITOR DE FICHA
    renderEditor(charId) {
        const char = state.characters.find(c => c.id === charId);
        if(!char) return this.renderHub();

        this.applyTheme(char.system);
        const root = document.getElementById('app-root');
        const avatarSrc = char.avatar || apiService.getAvatarUrl(char.name, (char.system === 'ordem' || char.system === 'coc') ? 'notionists' : 'adventurer');

        const inputClass = "w-full bg-white dark:bg-black/40 border border-gray-300 dark:border-gray-600 rounded p-2 text-gray-900 dark:text-white";
        const textAreaClass = "w-full bg-white dark:bg-black/40 border border-gray-300 dark:border-gray-600 rounded p-3 text-gray-900 dark:text-white font-mono text-sm leading-relaxed outline-none resize-none";

        let editorFieldsHTML = '';

        if (char.system === 't20') {
            editorFieldsHTML = `
                <h3 class="text-sm text-gray-500 dark:text-gray-400 mb-4 font-bold uppercase tracking-wider flex items-center gap-2">
                    <i class="fa-solid fa-bolt text-orange-500 dark:text-yellow-500"></i> Recursos de Combate (T20)
                </h3>
                <div class="grid grid-cols-2 gap-4 mb-6">
                    <div>
                        <label class="text-xs text-gray-500 block mb-1">HP (Vida Atual)</label>
                        <div class="relative">
                            <i class="fa-solid fa-heart text-red-600 absolute left-3 top-3"></i>
                            <input type="number" id="hp-curr" value="${char.stats.hp || 0}" class="${inputClass} pl-8 text-center font-bold text-xl focus:border-red-500 outline-none">
                        </div>
                    </div>
                    <div>
                        <label class="text-xs text-gray-500 block mb-1">PM (Mana Atual)</label>
                        <div class="relative">
                            <i class="fa-solid fa-star text-blue-500 absolute left-3 top-3"></i>
                            <input type="number" id="pm-curr" value="${char.stats.pm || 0}" class="${inputClass} pl-8 text-center font-bold text-xl focus:border-blue-500 outline-none">
                        </div>
                    </div>
                </div>
                <div class="space-y-4">
                    <div>
                        <label class="text-xs text-purple-600 dark:text-purple-400 font-bold mb-1 block"><i class="fa-solid fa-wand-magic-sparkles"></i> Magias Preparadas</label>
                        <textarea id="spells" rows="4" class="${textAreaClass} focus:border-purple-500" placeholder="Lista de magias...">${char.stats.spells || ''}</textarea>
                    </div>
                    <div>
                        <label class="text-xs text-orange-600 dark:text-yellow-500 font-bold mb-1 block"><i class="fa-solid fa-sack-dollar"></i> Inventário & Equipamento</label>
                        <textarea id="inventory" rows="6" class="${textAreaClass} focus:border-orange-500" placeholder="Seus itens...">${char.stats.inventory || ''}</textarea>
                    </div>
                    <div>
                        <label class="text-xs text-gray-500 dark:text-gray-400 font-bold mb-1 block"><i class="fa-solid fa-book"></i> Anotações Gerais</label>
                        <textarea id="notes" rows="4" class="${textAreaClass} focus:border-gray-500" placeholder="Notas de campanha...">${char.stats.notes || ''}</textarea>
                    </div>
                </div>
            `;
        } else if (char.system === 'ordem') {
            editorFieldsHTML = `
                <h3 class="text-sm text-gray-500 dark:text-gray-400 mb-4 font-bold uppercase tracking-wider flex items-center gap-2">
                    <i class="fa-solid fa-ghost text-purple-600 dark:text-purple-400"></i> Recursos Paranormais
                </h3>
                <div class="grid grid-cols-2 gap-4 mb-6">
                    <div>
                        <label class="text-xs text-gray-500 block mb-1">HP (Vida Atual)</label>
                        <div class="relative">
                            <i class="fa-solid fa-heart text-red-600 absolute left-3 top-3"></i>
                            <input type="number" id="hp-curr" value="${char.stats.hp || 0}" class="${inputClass} pl-8 text-center font-bold text-xl focus:border-red-500 outline-none">
                        </div>
                    </div>
                    <div>
                        <label class="text-xs text-gray-500 block mb-1">PE (Esforço)</label>
                        <div class="relative">
                            <i class="fa-solid fa-hand-sparkles text-yellow-500 absolute left-3 top-3"></i>
                            <input type="number" id="pm-curr" value="${char.stats.pm || 0}" class="${inputClass} pl-8 text-center font-bold text-xl focus:border-yellow-500 outline-none">
                        </div>
                    </div>
                </div>
                <div class="space-y-4">
                    <div>
                        <label class="text-xs text-purple-600 dark:text-purple-400 font-bold mb-1 block"><i class="fa-solid fa-book-journal-whills"></i> Rituais</label>
                        <textarea id="spells" rows="4" class="${textAreaClass} focus:border-purple-500" placeholder="Seus rituais...">${char.stats.spells || ''}</textarea>
                    </div>
                    <div>
                        <label class="text-xs text-gray-600 dark:text-gray-400 font-bold mb-1 block"><i class="fa-solid fa-suitcase"></i> Inventário</label>
                        <textarea id="inventory" rows="6" class="${textAreaClass} focus:border-gray-500" placeholder="Equipamentos e itens...">${char.stats.inventory || ''}</textarea>
                    </div>
                     <div>
                        <label class="text-xs text-gray-600 dark:text-gray-400 font-bold mb-1 block"><i class="fa-solid fa-magnifying-glass"></i> Anotações de Investigação</label>
                        <textarea id="notes" rows="4" class="${textAreaClass} focus:border-gray-500" placeholder="Pistas e notas...">${char.stats.notes || ''}</textarea>
                    </div>
                </div>
            `;
        } else if (char.system === 'coc') {
            editorFieldsHTML = `
                <h3 class="text-sm text-gray-500 dark:text-gray-400 mb-4 font-bold uppercase tracking-wider flex items-center gap-2">
                    <i class="fa-solid fa-book-skull text-teal-600 dark:text-teal-500"></i> Condição do Investigador
                </h3>
                <div class="grid grid-cols-2 gap-4 mb-6">
                    <div>
                        <label class="text-xs text-gray-500 block mb-1">HP (Vida)</label>
                        <div class="relative">
                            <i class="fa-solid fa-heart text-red-700 absolute left-3 top-3"></i>
                            <input type="number" id="hp-curr" value="${char.stats.hp || 0}" class="${inputClass} pl-8 text-center font-bold text-xl focus:border-red-700 outline-none">
                        </div>
                    </div>
                    <div>
                        <label class="text-xs text-gray-500 block mb-1">Sanidade (SAN)</label>
                        <div class="relative">
                            <i class="fa-solid fa-brain text-teal-500 dark:text-teal-400 absolute left-3 top-3"></i>
                            <input type="number" id="pm-curr" value="${char.stats.pm || 0}" class="${inputClass} pl-8 text-center font-bold text-xl focus:border-teal-400 outline-none">
                        </div>
                    </div>
                </div>
                <div class="space-y-4">
                    <div>
                        <label class="text-xs text-teal-600 dark:text-teal-400 font-bold mb-1 block"><i class="fa-solid fa-scroll"></i> Magias / Tomos</label>
                        <textarea id="spells" rows="4" class="${textAreaClass} focus:border-teal-500" placeholder="Feitiços e livros proibidos...">${char.stats.spells || ''}</textarea>
                    </div>
                    <div>
                        <label class="text-xs text-gray-600 dark:text-gray-400 font-bold mb-1 block"><i class="fa-solid fa-briefcase"></i> Equipamento</label>
                        <textarea id="inventory" rows="6" class="${textAreaClass} focus:border-gray-500" placeholder="Armas e itens...">${char.stats.inventory || ''}</textarea>
                    </div>
                     <div>
                        <label class="text-xs text-gray-600 dark:text-gray-400 font-bold mb-1 block"><i class="fa-solid fa-magnifying-glass-chart"></i> Anotações & Pistas</label>
                        <textarea id="notes" rows="4" class="${textAreaClass} focus:border-gray-500" placeholder="Descobertas da investigação...">${char.stats.notes || ''}</textarea>
                    </div>
                </div>
            `;
        } else {
            // Padrão (D&D)
            editorFieldsHTML = `
                 <h3 class="text-sm text-gray-500 dark:text-gray-400 mb-4 font-bold uppercase tracking-wider flex items-center gap-2">
                    <i class="fa-solid fa-pen-to-square"></i> Dados Rápidos
                </h3>
                <div class="grid grid-cols-2 gap-4 mb-4">
                    <div>
                        <label class="text-xs text-gray-500 block mb-1">HP (Atual)</label>
                        <input type="number" id="hp-curr" value="${char.stats.hp || 0}" class="${inputClass} text-center font-bold text-xl focus:border-green-500 outline-none">
                    </div>
                    <div>
                        <label class="text-xs text-gray-500 block mb-1">HP Máx</label>
                        <input type="number" id="hp-max" value="${char.stats.hpMax || 0}" class="${inputClass} text-center font-bold text-xl text-gray-400">
                    </div>
                </div>
                 <div class="space-y-4">
                    <div>
                        <label class="text-xs text-gray-600 dark:text-gray-400 font-bold mb-1 block">Magias / Habilidades</label>
                        <textarea id="spells" rows="4" class="${textAreaClass} focus:border-purple-500">${char.stats.spells || ''}</textarea>
                    </div>
                    <div>
                        <label class="text-xs text-gray-600 dark:text-gray-400 font-bold mb-1 block">Inventário</label>
                        <textarea id="inventory" rows="6" class="${textAreaClass} focus:border-yellow-500">${char.stats.inventory || ''}</textarea>
                    </div>
                     <div>
                        <label class="text-xs text-gray-600 dark:text-gray-400 font-bold mb-1 block">Anotações</label>
                        <textarea id="notes" rows="4" class="${textAreaClass} focus:border-gray-500">${char.stats.notes || ''}</textarea>
                    </div>
                </div>
            `;
        }

        root.innerHTML = `
            <div class="flex flex-col h-[calc(100vh-100px)] animate-fade-in-up">
                <!-- HEADER COM BOTÃO DE EDITAR -->
                <div class="flex flex-wrap justify-between items-center mb-4 bg-white/80 dark:bg-gray-900/80 backdrop-blur p-3 rounded border border-gray-200 dark:border-white/10 shadow-lg gap-2">
                    <div class="flex items-center gap-3">
                        <button onclick="app.renderSystemPage('${char.system}')" class="text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white"><i class="fa-solid fa-arrow-left"></i> Voltar</button>
                        
                        <div class="w-10 h-10 rounded-full border border-gray-400 dark:border-gray-500 overflow-hidden bg-gray-200 dark:bg-black">
                             <img src="${avatarSrc}" class="w-full h-full object-cover">
                        </div>

                        <h2 class="text-xl font-bold text-gray-900 dark:text-white border-l border-gray-400 dark:border-gray-600 pl-3 flex items-center gap-2">
                            ${char.name} 
                            <span class="text-sm font-normal text-gray-500 dark:text-gray-400">(${state.systemsConfig[char.system].name})</span>
                            <button onclick="app.openEditInfoModal('${char.id}')" class="text-xs text-gray-500 hover:text-black dark:hover:text-white transition ml-2 p-1 border border-gray-300 dark:border-gray-700 rounded bg-gray-100 dark:bg-black/30" title="Editar">
                                <i class="fa-solid fa-pen"></i>
                            </button>
                        </h2>
                    </div>
                    <button onclick="app.saveChanges('${char.id}')" class="bg-green-600 hover:bg-green-700 text-white px-4 py-1 rounded text-sm font-bold transition shadow-lg border border-green-500/50"><i class="fa-solid fa-save"></i> Salvar Dados</button>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-grow overflow-hidden">
                    <!-- Visualizador PDF -->
                    <div class="flex flex-col bg-white/50 dark:bg-gray-900/50 backdrop-blur rounded-lg p-2 border border-gray-200 dark:border-white/10 h-full shadow-inner relative">
                        <div class="flex justify-between items-center mb-2 px-1">
                            <h3 class="text-sm text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider"><i class="fa-solid fa-file-pdf"></i> Visualizador</h3>
                            <div class="flex gap-2">
                                ${char.pdfData ? `
                                    <button onclick="app.openPdfInNewTab('${char.id}')" class="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded transition"><i class="fa-solid fa-external-link-alt"></i> Expandir</button>
                                    <a href="${char.pdfData}" download="${char.name}-ficha.pdf" class="text-xs bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-white px-2 py-1 rounded transition"><i class="fa-solid fa-download"></i> Baixar</a>
                                ` : ''}
                                <label class="text-xs bg-gray-600 hover:bg-gray-700 text-white px-2 py-1 rounded transition cursor-pointer">
                                    <i class="fa-solid fa-upload"></i> Substituir
                                    <input type="file" class="hidden" accept="application/pdf" onchange="app.handleUpdatePdf(this, '${char.id}')">
                                </label>
                            </div>
                        </div>

                        <div class="bg-yellow-100 dark:bg-yellow-900/40 border border-yellow-300 dark:border-yellow-700/50 rounded p-2 mb-2 text-[10px] text-yellow-800 dark:text-yellow-200 flex gap-2 items-center">
                            <i class="fa-solid fa-triangle-exclamation"></i>
                            <span>Aviso: Alterações visuais no PDF não salvam automaticamente. Baixe, edite e reenvie se necessário.</span>
                        </div>

                        ${char.pdfData 
                            ? `<object data="${char.pdfData}" type="application/pdf" class="w-full h-full rounded bg-white shadow-inner">
                                <div class="flex flex-col items-center justify-center h-full text-center p-4">
                                    <p class="text-gray-500 mb-2">Seu navegador não conseguiu exibir este PDF.</p>
                                    <button onclick="app.openPdfInNewTab('${char.id}')" class="text-blue-500 hover:underline">Abrir em Nova Aba</button>
                                </div>
                             </object>` 
                            : `<div class="w-full h-full flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-700 rounded text-gray-400 dark:text-gray-500"><i class="fa-regular fa-file-pdf text-6xl mb-4 opacity-50"></i><p>Sem PDF.</p></div>`
                        }
                    </div>

                    <!-- Ficha Editável (Dados Vivos) -->
                    <div class="bg-white/90 dark:bg-gray-800/90 backdrop-blur rounded-lg p-4 border border-gray-200 dark:border-white/10 overflow-y-auto h-full custom-scroll shadow-xl">
                        <form id="editor-form-${char.id}">
                            ${editorFieldsHTML}
                        </form>
                    </div>
                </div>
            </div>
        `;
        
        // Renderiza o Modal de Edição (escondido)
        this.renderEditModal(char, avatarSrc);
    },

    renderEditModal(char, avatarSrc) {
        const modal = document.getElementById('edit-info-modal');
        modal.innerHTML = `
            <div class="bg-white dark:bg-gray-800 p-6 rounded-lg w-11/12 md:w-2/3 max-w-2xl border border-gray-200 dark:border-gray-600 shadow-2xl animate-fade-in-up">
                <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">Editar Detalhes</h3>
                <form onsubmit="app.handleUpdateInfo(event, '${char.id}')" class="space-y-4">
                    
                    <div class="bg-gray-100 dark:bg-black/30 p-4 rounded-lg border border-gray-300 dark:border-gray-700 mb-4">
                        <label class="block text-sm text-gray-600 dark:text-gray-400 mb-2 font-bold uppercase">Avatar</label>
                        <div class="flex items-center gap-4">
                            <div class="w-16 h-16 rounded-full overflow-hidden border border-gray-400 dark:border-gray-500">
                                <img id="edit-avatar-preview" src="${avatarSrc}" class="w-full h-full object-cover">
                            </div>
                            <div class="flex-grow">
                                <div class="flex gap-4 mb-2">
                                    <label class="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="editAvatarType" value="dicebear" checked onchange="app.toggleEditAvatarInput(this.value)" class="text-blue-500">
                                        <span class="text-sm text-gray-800 dark:text-white">Gerar Novo</span>
                                    </label>
                                    <label class="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="editAvatarType" value="upload" onchange="app.toggleEditAvatarInput(this.value)" class="text-blue-500">
                                        <span class="text-sm text-gray-800 dark:text-white">Upload</span>
                                    </label>
                                </div>
                                <div id="edit-dicebear-input">
                                    <input type="text" id="edit-avatar-seed" value="${char.name}" class="w-full bg-white dark:bg-black/50 border border-gray-300 dark:border-gray-600 rounded p-1 text-gray-900 dark:text-white text-sm" oninput="app.updateEditAvatarPreview()">
                                </div>
                                <div id="edit-upload-input" class="hidden">
                                    <input type="file" id="edit-avatar-file" accept="image/*" class="w-full text-xs text-gray-500 dark:text-gray-400" onchange="app.handleEditAvatarUpload(this)">
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm text-gray-600 dark:text-gray-400 mb-1">Nome</label>
                            <input type="text" name="name" value="${char.name}" required class="w-full bg-white dark:bg-black/50 border border-gray-300 dark:border-gray-600 rounded p-2 text-gray-900 dark:text-white focus:border-blue-500 outline-none">
                        </div>
                        <div>
                            <label class="block text-sm text-gray-600 dark:text-gray-400 mb-1">Classe</label>
                            <input type="text" name="class" value="${char.class}" required class="w-full bg-white dark:bg-black/50 border border-gray-300 dark:border-gray-600 rounded p-2 text-gray-900 dark:text-white focus:border-blue-500 outline-none">
                        </div>
                    </div>
                        <div>
                        <label class="block text-sm text-gray-600 dark:text-gray-400 mb-1">Nível</label>
                        <input type="number" name="level" value="${char.level}" min="1" required class="w-full bg-white dark:bg-black/50 border border-gray-300 dark:border-gray-600 rounded p-2 text-gray-900 dark:text-white focus:border-blue-500 outline-none">
                    </div>
                    <div class="flex justify-end gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                        <button type="button" onclick="document.getElementById('edit-info-modal').classList.add('hidden'); document.getElementById('edit-info-modal').classList.remove('flex')" class="text-gray-500 hover:text-black dark:text-gray-400 dark:hover:text-white px-4 py-2 transition">Cancelar</button>
                        <button type="submit" class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded font-bold transition shadow-lg">Salvar</button>
                    </div>
                </form>
            </div>
        `;
    },

    // --- HANDLERS (Eventos) ---

    // Avatar Logic (Criação)
    toggleAvatarInput(type) {
        if (type === 'dicebear') {
            document.getElementById('dicebear-input').classList.remove('hidden');
            document.getElementById('upload-input').classList.add('hidden');
            this.updateAvatarPreview();
        } else {
            document.getElementById('dicebear-input').classList.add('hidden');
            document.getElementById('upload-input').classList.remove('hidden');
            document.getElementById('avatar-preview').src = "https://placehold.co/150x150/cccccc/ffffff?text=Upload";
        }
    },

    updateAvatarPreview() {
        const seed = document.getElementById('avatar-seed').value || 'Hero';
        const system = document.getElementsByName('system')[0]?.value || 'dnd5e';
        const style = (system === 'ordem' || system === 'coc') ? 'notionists' : 'adventurer';
        document.getElementById('avatar-preview').src = apiService.getAvatarUrl(seed, style);
    },
    
    syncNameWithAvatar(name) {
        const seedInput = document.getElementById('avatar-seed');
        if (!document.getElementById('dicebear-input').classList.contains('hidden')) {
             seedInput.value = name;
             this.updateAvatarPreview();
        }
    },

    async handleAvatarUpload(input) {
        if (input.files && input.files[0]) {
            const file = input.files[0];
            if (file.size > 1024 * 1024) { 
                alert("Imagem muito grande! Use arquivos menores que 1MB.");
                input.value = '';
                return;
            }
            try {
                const base64 = await this.readFileAsDataURL(file);
                document.getElementById('avatar-preview').src = base64;
                input.dataset.base64 = base64;
            } catch (e) { console.error(e); }
        }
    },

    // Avatar Logic (Edição)
    openEditInfoModal(charId) {
        const modal = document.getElementById('edit-info-modal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    },

    toggleEditAvatarInput(type) {
        if (type === 'dicebear') {
            document.getElementById('edit-dicebear-input').classList.remove('hidden');
            document.getElementById('edit-upload-input').classList.add('hidden');
            this.updateEditAvatarPreview();
        } else {
            document.getElementById('edit-dicebear-input').classList.add('hidden');
            document.getElementById('edit-upload-input').classList.remove('hidden');
        }
    },

    updateEditAvatarPreview() {
        const seed = document.getElementById('edit-avatar-seed').value || 'Hero';
        // Pega o sistema do personagem atual (assumindo que state.currentSystem está setado ou deduzindo)
        const charId = document.querySelector('form[onsubmit*="handleUpdateInfo"]')?.getAttribute('onsubmit').split("'")[1];
        const char = state.characters.find(c => c.id === charId);
        const style = (char && (char.system === 'ordem' || char.system === 'coc')) ? 'notionists' : 'adventurer';
        document.getElementById('edit-avatar-preview').src = apiService.getAvatarUrl(seed, style);
    },

    async handleEditAvatarUpload(input) {
         if (input.files && input.files[0]) {
            const file = input.files[0];
            if (file.size > 1024 * 1024) { 
                alert("Imagem muito grande! Use arquivos menores que 1MB.");
                return;
            }
            const base64 = await this.readFileAsDataURL(file);
            document.getElementById('edit-avatar-preview').src = base64;
            input.dataset.base64 = base64;
         }
    },

    handleUpdateInfo(e, charId) {
        e.preventDefault();
        const form = e.target;
        const char = state.characters.find(c => c.id === charId);
        
        if(char) {
            char.name = form.name.value;
            char.class = form.class.value;
            char.level = form.level.value;

            const avatarType = document.querySelector('input[name="editAvatarType"]:checked').value;
            if (avatarType === 'dicebear') {
                const seed = document.getElementById('edit-avatar-seed').value;
                const style = (char.system === 'ordem' || char.system === 'coc') ? 'notionists' : 'adventurer';
                char.avatar = apiService.getAvatarUrl(seed, style);
            } else {
                const uploadInput = document.getElementById('edit-avatar-file');
                if (uploadInput.dataset.base64) {
                    char.avatar = uploadInput.dataset.base64;
                }
            }
            
            storageService.save(state.characters);
            document.getElementById('edit-info-modal').classList.add('hidden');
            this.renderEditor(charId);
            alert("Informações atualizadas!");
        }
    },

    // Arquivos e Formulários
    handleFilePreview(input) {
        const label = document.getElementById('file-label');
        if (input.files && input.files[0]) {
            label.innerHTML = `<i class="fa-solid fa-check text-green-500 text-3xl mb-2"></i><p class="text-gray-800 dark:text-white">${input.files[0].name}</p>`;
        }
    },

    async handleUpdatePdf(input, charId) {
        if (input.files && input.files[0]) {
            const file = input.files[0];
            if (file.size > 10 * 1024 * 1024) { 
                alert("Arquivo muito grande! Máximo 10MB.");
                return;
            }
            if(confirm("Deseja substituir o PDF atual deste personagem?")) {
                const pdfBase64 = await this.readFileAsDataURL(file);
                const char = state.characters.find(c => c.id === charId);
                if(char) {
                    char.pdfData = pdfBase64;
                    storageService.save(state.characters);
                    this.renderEditor(charId); 
                    alert("PDF Atualizado!");
                }
            }
        }
    },

    async handleCreateSubmit(e) {
        e.preventDefault();
        const form = e.target;
        const pdfInput = document.getElementById('pdf-upload');
        
        let pdfBase64 = null;
        if (pdfInput.files.length > 0) {
            const file = pdfInput.files[0];
            if(file.size > 10 * 1024 * 1024) { 
                alert("PDF muito grande! Máximo 10MB.");
                return;
            }
            pdfBase64 = await this.readFileAsDataURL(file);
        }

        let avatarData = null;
        const avatarType = document.querySelector('input[name="avatarType"]:checked').value;
        const systemKey = form.system.value;
        
        if (avatarType === 'dicebear') {
            const seed = document.getElementById('avatar-seed').value || form.name.value;
            const style = (systemKey === 'ordem' || systemKey === 'coc') ? 'notionists' : 'adventurer';
            avatarData = apiService.getAvatarUrl(seed, style);
        } else {
            const avatarInput = document.getElementById('avatar-file');
            if (avatarInput.dataset.base64) {
                avatarData = avatarInput.dataset.base64;
            } else {
                avatarData = apiService.getAvatarUrl(form.name.value, 'adventurer');
            }
        }

        const newChar = {
            id: Date.now().toString(),
            name: form.name.value,
            system: systemKey,
            class: form.class.value,
            level: form.level.value,
            pdfData: pdfBase64,
            avatar: avatarData,
            stats: { 
                hp: 10, hpMax: 10, pm: 0, 
                notes: '', spells: '', inventory: ''
            }
        };

        state.characters.push(newChar);
        storageService.save(state.characters);
        this.renderSystemPage(newChar.system);
    },

    readFileAsDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    // --- NOVA FUNÇÃO PARA ABRIR PDF COM BLOB URL ---
    openPdfInNewTab(charId) {
        const char = state.characters.find(c => c.id === charId);
        if(!char || !char.pdfData) return;

        // Converter Base64 para Blob para evitar bloqueios de segurança
        fetch(char.pdfData)
            .then(res => res.blob())
            .then(blob => {
                const url = URL.createObjectURL(blob);
                const win = window.open(url, '_blank');
                
                // Fallback se o bloqueador de popup impedir
                if(!win) {
                    alert('Por favor, permita popups para este site para abrir o PDF.');
                }
            })
            .catch(err => {
                console.error("Erro ao converter PDF:", err);
                alert("Não foi possível abrir o PDF. Tente baixar o arquivo.");
            });
    },

    saveChanges(charId) {
        const char = state.characters.find(c => c.id === charId);
        if(!char) return;

        const getVal = (id) => {
            const el = document.getElementById(id);
            return el ? el.value : '';
        };

        char.stats.hp = getVal('hp-curr');
        // Salvamento condicional de campos
        if(document.getElementById('hp-max')) char.stats.hpMax = getVal('hp-max');
        if(document.getElementById('pm-curr')) char.stats.pm = getVal('pm-curr');
        
        char.stats.notes = getVal('notes');
        char.stats.spells = getVal('spells');
        char.stats.inventory = getVal('inventory');
        
        storageService.save(state.characters);
        
        const btn = document.querySelector('button[onclick*="saveChanges"]');
        const originalHtml = btn.innerHTML;
        btn.innerHTML = `<i class="fa-solid fa-check"></i> Salvo!`;
        btn.classList.add('bg-green-500');
        setTimeout(() => {
            btn.innerHTML = originalHtml;
            btn.classList.remove('bg-green-500');
        }, 2000);
    },

    deleteCharacter(id) {
        const strId = String(id);
        const char = state.characters.find(c => String(c.id) === strId);

        if (!char) return;

        if(confirm(`Tem certeza que deseja apagar a ficha de "${char.name}"?`)) {
            const system = char.system; 
            state.characters = state.characters.filter(c => String(c.id) !== strId);
            storageService.save(state.characters);
            
            if (state.currentSystem === system) {
                this.renderSystemPage(system);
            } else {
                this.renderHub();
            }
        }
    }
};

// Inicialização Global
window.app = app;
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});