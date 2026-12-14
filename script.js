// Supabase configuration
const supabaseUrl = 'https://xfiytwnqkljoqvlqghjq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmaXl0d25xa2xqb3F2bHFnaGpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMzNzQ5MTIsImV4cCI6MjA3ODk1MDkxMn0.1tRrcRHy3AHIydP6d5PE18T4R6ys4sZTIlW6uDQZIyo';

console.log('Configuration Supabase:', { supabaseUrl, supabaseKey: supabaseKey.substring(0, 20) + '...' });
console.log('Environment:', { 
    protocol: window.location.protocol, 
    host: window.location.host,
    isProduction: window.location.host.includes('vercel.app')
});

const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

console.log('Client Supabase créé:', supabaseClient);

// Test de base pour vérifier que Supabase fonctionne
if (!window.supabase) {
    console.error('ERREUR: Supabase n\'est pas chargé!');
    console.log('Tentative de rechargement de Supabase...');
    
    // Essayer de recharger Supabase
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    script.onload = () => {
        console.log('Supabase rechargé avec succès');
        window.location.reload();
    };
    script.onerror = () => {
        alert('Erreur: Impossible de charger Supabase. Problème de réseau ou de CDN.');
    };
    document.head.appendChild(script);
}

class SkillsTracker {
    constructor() {
        this.skills = [];
        this.user = null;
        this.currentOnboardingStep = 1;
        this.editingSkillId = null;
        this.excalidrawAPI = null;
        this.tempWhiteboardData = null;
        this.currentWhiteboardSkillId = null;
        this.sharedMaps = [];
        this.hypotheses = [];
        // Demystify (arbre de questions)
        this.demystifyItems = [];
        this.currentDemystify = null;
        this.demystifyEditable = false;
        // Music (albums + chansons)
        this.musicAlbums = [];
        this.currentAlbum = null;
        this.currentSongs = [];
        this.currentMapId = null;
        this.currentMapMode = 'view'; // 'view' or 'edit'
        this.viewExcalidrawAPI = null;
        // Thought "mur à blocs"
        this.editorBlocks = [];          // blocs en cours d'édition
        this.editorMeta = null;          // { title, description, isPublic }
        this.editorThoughtId = null;     // null = création, sinon mise à jour
        this.activeWhiteboardBlockId = null; // bloc whiteboard ouvert en plein écran
        // Lecteur "vidéo consolidée" de l'histoire
        this.playerScenes = [];
        this.playerIndex = 0;
        this.playerToken = 0;
        this.playerPaused = false;
        this.playerTimer = null;
        this.playerAudio = null;
        // Chat assistant IA (éditeur d'histoire)
        this.chatMessages = [];
        this._chatLoading = false;
        this.initializeElements();
        this.bindEvents();
        this.checkAuth();
        this.checkUrlForSharedMap();
    }

    initializeElements() {
        console.log('Initializing elements...');
        
        this.skillInput = document.getElementById('skillInput');
        this.addSkillBtn = document.getElementById('addSkillBtn');
        this.skillsContainer = document.getElementById('skillsContainer');
        this.authModal = document.getElementById('authModal');
        this.authForm = document.getElementById('authForm');
        this.authTitle = document.getElementById('authTitle');
        this.authSubmit = document.getElementById('authSubmit');
        this.authSwitchText = document.getElementById('authSwitchText');
        this.authSwitchLink = document.getElementById('authSwitchLink');
        this.userInfo = document.getElementById('userInfo');
        this.logoutBtn = document.getElementById('logoutBtn');
        this.email = document.getElementById('email');
        this.password = document.getElementById('password');
        this.onboardingModal = document.getElementById('onboardingModal');
        this.skillType = document.getElementById('skillType');
        this.projectInput = document.getElementById('projectInput');
        this.targetInput = document.getElementById('targetInput');
        this.milestonesContainer = document.getElementById('milestonesContainer');
        this.addMilestoneBtn = document.getElementById('addMilestoneBtn');
        this.target = document.getElementById('target');
        this.targetUnit = document.getElementById('targetUnit');
        this.whiteboardModal = document.getElementById('whiteboardModal');
        this.whiteboardTitle = document.getElementById('whiteboardTitle');
        this.excalidrawContainer = document.getElementById('excalidrawContainer');
        this.saveWhiteboardBtn = document.querySelector('.save-whiteboard-btn');
        
        // Vérifier que les éléments critiques existent
        if (!this.authForm) {
            console.error('ERREUR: authForm non trouvé!');
        }
        if (!this.email) {
            console.error('ERREUR: email input non trouvé!');
        }
        if (!this.password) {
            console.error('ERREUR: password input non trouvé!');
        }
        
        console.log('Elements initialized:', {
            authForm: !!this.authForm,
            email: !!this.email,
            password: !!this.password,
            authSubmit: !!this.authSubmit
        });
    }

    bindEvents() {
        console.log('Binding events...');
        
        this.addSkillBtn.addEventListener('click', () => this.addSkill());
        this.skillInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addSkill();
        });
        
        console.log('Binding auth form...');
        this.authForm.addEventListener('submit', (e) => {
            console.log('Form submitted!');
            this.handleAuth(e);
        });
        
        this.authSwitchLink.addEventListener('click', (e) => {
            console.log('Auth switch clicked!');
            this.toggleAuthMode(e);
        });
        
        this.logoutBtn.addEventListener('click', () => this.logout());
        
        // Archive modal
        this.archiveBtn = document.getElementById('archiveBtn');
        this.archiveModal = document.getElementById('archiveModal');
        this.archivedSkillsContainer = document.getElementById('archivedSkillsContainer');
        this.archiveFilter = document.getElementById('archiveFilter');
        
        this.archiveBtn.addEventListener('click', () => this.openArchiveModal());
        this.skillType.addEventListener('change', () => this.handleSkillTypeChange());
        this.addMilestoneBtn.addEventListener('click', () => this.addMilestoneInput());
        
        // Shared Maps (now integrated in main layout)
        this.createMapModal = document.getElementById('createMapModal');
        this.viewSharedMapModal = document.getElementById('viewSharedMapModal');
        this.thoughtEditorModal = document.getElementById('thoughtEditorModal');
        this.thoughtViewerModal = document.getElementById('thoughtViewerModal');
        this.saveMapMetaBtn = document.getElementById('saveMapMetaBtn');
        this.personalSpaceTab = document.getElementById('personalSpaceTab');
        this.publicSpaceTab = document.getElementById('publicSpaceTab');
        this.personalSpace = document.getElementById('personalSpace');
        this.publicSpace = document.getElementById('publicSpace');

        // Hyppoproof
        this.hyppoproofTab = document.getElementById('hyppoproofTab');
        this.hyppoproofSpace = document.getElementById('hyppoproofSpace');
        this.hypothesesContainer = document.getElementById('hypothesesContainer');
        this.addHypothesisModal = document.getElementById('addHypothesisModal');
        this.hypothesisInput = document.getElementById('hypothesisInput');

        // Demystify
        this.demystifyTab = document.getElementById('demystifyTab');
        this.demystifySpace = document.getElementById('demystifySpace');
        this.demystifyContainer = document.getElementById('demystifyContainer');
        this.demystifyModal = document.getElementById('demystifyModal');
        const addDemystifyBtn = document.getElementById('addDemystifyBtn');
        if (addDemystifyBtn) addDemystifyBtn.addEventListener('click', () => this.openNewDemystify());

        // Music
        this.musicTab = document.getElementById('musicTab');
        this.musicSpace = document.getElementById('musicSpace');
        this.musicAlbumsContainer = document.getElementById('musicAlbumsContainer');
        this.musicAlbumModal = document.getElementById('musicAlbumModal');
        const addAlbumBtn = document.getElementById('addAlbumBtn');
        if (addAlbumBtn) addAlbumBtn.addEventListener('click', () => this.createAlbum());

        this.saveMapMetaBtn.addEventListener('click', () => this.saveMapMetadata());
        
        // Add goal modal
        this.addGoalBtn = document.getElementById('addGoalBtn');
        this.addGoalModal = document.getElementById('addGoalModal');
        this.addGoalBtn.addEventListener('click', () => this.openAddGoalModal());

        // Hyppoproof
        this.addHypothesisBtn = document.getElementById('addHypothesisBtn');
        if (this.addHypothesisBtn) {
            this.addHypothesisBtn.addEventListener('click', () => this.openAddHypothesisModal());
        }
        const saveHypothesisBtn = document.getElementById('saveHypothesisBtn');
        if (saveHypothesisBtn) {
            saveHypothesisBtn.addEventListener('click', () => this.saveHypothesis());
        }
        
        // Menu utilisateur
        this.menuToggle = document.getElementById('menuToggle');
        this.userMenu = document.getElementById('userMenu');
        this.menuToggle.addEventListener('click', () => this.toggleUserMenu());
        
        // Whiteboard save button
        if (this.saveWhiteboardBtn) {
            this.saveWhiteboardBtn.addEventListener('click', () => {
                console.log('Save button clicked via event listener!');
                this.saveWhiteboard();
            });
        }

        // Fermer les menus quand on clique ailleurs
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.menu-container')) {
                document.querySelectorAll('.menu-dropdown').forEach(menu => {
                    menu.style.display = 'none';
                });
                // Fermer aussi le menu utilisateur
                if (this.userMenu) {
                    this.userMenu.style.display = 'none';
                }
            }
        });
        
        // Recalculer les barres lors du redimensionnement avec debounce
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                this.recalculateAllBatteries();
            }, 50); // Délai réduit pour plus de réactivité
        });
        
        // Observer pour détecter les changements de taille des éléments
        if (window.ResizeObserver) {
            this.resizeObserver = new ResizeObserver((entries) => {
                clearTimeout(this.observerTimeout);
                this.observerTimeout = setTimeout(() => {
                    this.recalculateAllBatteries();
                }, 100);
            });
        }
    }

    async checkAuth() {
        try {
            console.log('Vérification de l\'authentification...');
            const { data: { session }, error } = await supabaseClient.auth.getSession();
            
            console.log('Session check result:', { session, error, environment: window.location.host });
            
            if (error) {
                console.error('Erreur lors de la vérification de session:', error);
                // Check if there's a shared map in URL
                const urlParams = new URLSearchParams(window.location.search);
                if (urlParams.get('thought')) {
                    this.showAuthWithMessage();
                } else {
                    this.showAuth();
                }
                return;
            }
            
            if (session) {
                console.log('Session trouvée:', session.user);
                this.user = session.user;
                await this.loadSkillsFromDB();
                
                // Vérifier si l'utilisateur a déjà vu l'onboarding
                const hasSeenOnboarding = localStorage.getItem(`onboarding_${this.user.id}`);
                if (!hasSeenOnboarding && this.skills.length === 0) {
                    this.showOnboarding();
                } else {
                    this.showApp();
                }
            } else {
                console.log('Aucune session trouvée');
                // Check if there's a shared map in URL
                const urlParams = new URLSearchParams(window.location.search);
                if (urlParams.get('thought')) {
                    this.showAuthWithMessage();
                } else {
                    this.showAuth();
                }
            }
        } catch (error) {
            console.error('Erreur dans checkAuth:', error);
            this.showAuth();
        }
    }

    showAuth() {
        this.authModal.style.display = 'flex';
        document.querySelector('.container').style.display = 'none';
    }

    showAuthWithMessage() {
        // Show auth modal with a message about viewing the shared thought
        this.authModal.style.display = 'flex';
        document.querySelector('.container').style.display = 'none';
        
        // Add a message above the form
        const existingMessage = document.querySelector('.auth-shared-message');
        if (!existingMessage) {
            const message = document.createElement('div');
            message.className = 'auth-shared-message';
            message.style.cssText = 'background: #1a1a1a; padding: 15px; border-radius: 8px; margin-bottom: 20px; text-align: center; border: 1px solid #4a9eff;';
            message.innerHTML = `
                <p style="color: #4a9eff; margin: 0 0 10px 0; font-weight: 600;">${icon('thoughts-prompt__shared-thought')} Story partagée</p>
                <p style="color: #888; margin: 0; font-size: 14px;">Connectez-vous ou créez un compte pour voir cette story</p>
            `;
            this.authForm.parentElement.insertBefore(message, this.authForm);
        }
    }

    showApp() {
        console.log('Affichage de l\'app...');
        this.authModal.style.display = 'none';
        document.querySelector('.container').style.display = 'block';
        this.userInfo.style.display = 'flex';
        this.renderSkills();
        console.log('App affichée avec succès');
    }

    toggleAuthMode(e) {
        e.preventDefault();
        const isLogin = this.authTitle.textContent === 'Se connecter';
        
        if (isLogin) {
            this.authTitle.textContent = "S'inscrire";
            this.authSubmit.textContent = "S'inscrire";
            this.authSwitchText.textContent = 'Déjà un compte ?';
            this.authSwitchLink.textContent = 'Se connecter';
        } else {
            this.authTitle.textContent = 'Se connecter';
            this.authSubmit.textContent = 'Se connecter';
            this.authSwitchText.textContent = 'Pas de compte ?';
            this.authSwitchLink.textContent = "S'inscrire";
        }
    }

    async handleAuth(e) {
        console.log('handleAuth called!', e);
        e.preventDefault();
        
        if (!this.email || !this.password) {
            console.error('ERREUR: Elements email/password manquants!');
            alert('Erreur: Éléments de formulaire manquants');
            return;
        }
        
        const email = this.email.value;
        const password = this.password.value;
        const isLogin = this.authTitle.textContent === 'Se connecter';

        console.log('Tentative de connexion:', { 
            email, 
            password: password ? '***' : 'empty', 
            isLogin,
            environment: window.location.host,
            supabaseUrl: supabaseUrl
        });
        
        if (!email || !password) {
            alert('Veuillez remplir tous les champs');
            return;
        }

        try {
            let result;
            if (isLogin) {
                console.log('Connexion avec Supabase...');
                result = await supabaseClient.auth.signInWithPassword({ email, password });
            } else {
                console.log('Inscription avec Supabase...');
                result = await supabaseClient.auth.signUp({ email, password });
            }

            console.log('Résultat Supabase complet:', {
                data: result.data,
                error: result.error,
                session: result.data?.session,
                user: result.data?.user
            });

            if (result.error) {
                console.error('Erreur Supabase détaillée:', {
                    message: result.error.message,
                    status: result.error.status,
                    details: result.error
                });
                alert('Erreur de connexion: ' + result.error.message);
                return;
            }

            if (!isLogin && !result.data.session) {
                alert('Vérifiez votre email pour confirmer votre inscription');
                return;
            }

            console.log('Utilisateur connecté:', result.data.user);
            this.user = result.data.user;
            
            console.log('Chargement des skills...');
            await this.loadSkillsFromDB();
            
            // Vérifier si c'est un nouvel utilisateur
            const hasSeenOnboarding = localStorage.getItem(`onboarding_${this.user.id}`);
            console.log('Onboarding vu:', hasSeenOnboarding, 'Skills:', this.skills.length);
            
            if (!hasSeenOnboarding && this.skills.length === 0) {
                console.log('Affichage onboarding');
                this.showOnboarding();
            } else {
                console.log('Affichage app');
                this.showApp();
            }
        } catch (error) {
            console.error('Erreur dans handleAuth:', error);
            console.error('Stack trace:', error.stack);
            alert('Erreur technique: ' + error.message);
        }
    }

    async logout() {
        await supabaseClient.auth.signOut();
        this.user = null;
        this.skills = [];
        
        // Nettoyer les observers
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
        }
        
        this.showAuth();
        this.email.value = '';
        this.password.value = '';
    }

    showOnboarding() {
        this.onboardingModal.style.display = 'flex';
        this.authModal.style.display = 'none';
        document.querySelector('.container').style.display = 'none';
        this.currentOnboardingStep = 1;
    }

    nextOnboardingStep() {
        document.getElementById(`step${this.currentOnboardingStep}`).style.display = 'none';
        this.currentOnboardingStep++;
        
        if (this.currentOnboardingStep <= 4) {
            document.getElementById(`step${this.currentOnboardingStep}`).style.display = 'block';
        }
    }

    finishOnboarding() {
        // Marquer l'onboarding comme terminé
        localStorage.setItem(`onboarding_${this.user.id}`, 'completed');
        
        // Masquer l'onboarding et afficher l'app
        this.onboardingModal.style.display = 'none';
        this.showApp();
        
        // Focus sur l'input pour encourager l'ajout de la première compétence
        setTimeout(() => {
            this.skillInput.focus();
        }, 300);
    }

    handleSkillTypeChange() {
        const type = this.skillType.value;
        
        // Masquer tous les inputs additionnels
        this.projectInput.style.display = 'none';
        this.targetInput.style.display = 'none';
        
        // Afficher l'input approprié
        if (type === 'project') {
            this.projectInput.style.display = 'block';
        } else if (type === 'target') {
            this.targetInput.style.display = 'flex';
        }
    }

    addMilestoneInput() {
        const milestoneDiv = document.createElement('div');
        milestoneDiv.className = 'milestone-input';
        const uniqueId = `milestone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        milestoneDiv.innerHTML = `
            <input type="text" id="${uniqueId}" class="milestone-name" placeholder="Nom du milestone" maxlength="100">
            <button type="button" class="remove-milestone" onclick="this.parentElement.remove()">×</button>
        `;
        this.milestonesContainer.appendChild(milestoneDiv);
    }

    async addSkill() {
        const skillName = this.skillInput.value.trim();
        const type = this.skillType.value;
        
        if (!skillName) {
            alert('Veuillez entrer un nom d\'objectif');
            return;
        }

        // Vérifier les doublons (même nom ET même type)
        const duplicateSkill = this.skills.find(skill => 
            skill.name.toLowerCase() === skillName.toLowerCase() && 
            skill.type === type &&
            skill.id !== this.editingSkillId // Exclure la tâche en cours d'édition
        );
        
        if (duplicateSkill) {
            const typeLabels = {
                continuous: 'habitude',
                task: 'tâche',
                project: 'projet',
                target: 'objectif'
            };
            alert(`Une ${typeLabels[type]} avec ce nom existe déjà`);
            return;
        }

        // Validation selon le type
        let milestones = null;
        let target = null;
        let targetUnit = null;

        if (type === 'project') {
            const milestoneInputs = this.milestonesContainer.querySelectorAll('.milestone-name');
            milestones = Array.from(milestoneInputs)
                .map(input => input.value.trim())
                .filter(value => value !== '');
            
            if (milestones.length === 0) {
                alert('Veuillez ajouter au moins un milestone pour votre projet');
                return;
            }
        } else if (type === 'target') {
            target = parseInt(this.target.value);
            targetUnit = this.targetUnit.value.trim();
            if (!target || target <= 0) {
                alert('Veuillez entrer un objectif valide');
                return;
            }
            if (!targetUnit) {
                alert('Veuillez entrer une unité (ex: vidéos, livres)');
                return;
            }
        }

        try {
            if (this.editingSkillId) {
                // Mode édition
                const { error } = await supabaseClient
                    .from('skills')
                    .update({
                        name: skillName,
                        type: type,
                        milestones: milestones ? JSON.stringify(milestones.map(m => ({ name: m, completed: false }))) : null,
                        target: target,
                        target_unit: targetUnit
                    })
                    .eq('id', this.editingSkillId);

                if (error) throw error;

                // Mettre à jour localement
                const skillIndex = this.skills.findIndex(s => s.id === this.editingSkillId);
                if (skillIndex !== -1) {
                    this.skills[skillIndex] = {
                        ...this.skills[skillIndex],
                        name: skillName,
                        type: type,
                        milestones: milestones ? JSON.stringify(milestones.map(m => ({ name: m, completed: false }))) : null,
                        target: target,
                        target_unit: targetUnit
                    };
                }
            } else {
                // Mode création
                const skillData = { 
                    name: skillName, 
                    hours: 0, 
                    user_id: this.user.id,
                    type: type,
                    milestones: milestones ? JSON.stringify(milestones.map(m => ({ name: m, completed: false }))) : null,
                    target: target,
                    target_unit: targetUnit
                };

                // Ajouter order_index seulement si la colonne existe
                try {
                    const maxOrder = Math.max(...this.skills.map(s => s.order_index || 0), -1);
                    skillData.order_index = maxOrder + 1;
                } catch (e) {
                    // Ignorer si order_index n'existe pas encore
                    console.log('order_index column not available yet');
                }
                
                const { data, error } = await supabaseClient
                    .from('skills')
                    .insert([skillData])
                    .select();

                if (error) throw error;

                this.skills.push(data[0]);
            }

            this.renderSkills();
            this.closeAddGoalModal();
        } catch (error) {
            alert('Erreur lors de l\'opération: ' + error.message);
        }
    }

    resetForm() {
        this.skillInput.value = '';
        this.target.value = '';
        this.targetUnit.value = '';
        this.skillType.value = 'continuous';
        
        // Reset milestones
        const initialMilestoneId = `milestone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        this.milestonesContainer.innerHTML = `
            <div class="milestone-input">
                <input type="text" id="${initialMilestoneId}" class="milestone-name" placeholder="Nom du milestone" maxlength="100">
                <button type="button" class="remove-milestone" onclick="this.parentElement.remove()">×</button>
            </div>
        `;
        
        this.handleSkillTypeChange();
    }

    openAddGoalModal() {
        this.addGoalModal.style.display = 'flex';
        setTimeout(() => {
            this.skillInput.focus();
        }, 100);
    }

    closeAddGoalModal() {
        this.addGoalModal.style.display = 'none';
        this.resetForm();
        
        // Reset du mode édition
        this.editingSkillId = null;
        document.getElementById('addSkillBtn').textContent = 'Créer';
        document.querySelector('#addGoalModal .modal-header h2').textContent = 'Nouvel objectif';
    }

    async incrementSkill(skillId) {
        const skill = this.skills.find(s => s.id === skillId);
        if (skill) {
            try {
                const { error } = await supabaseClient
                    .from('skills')
                    .update({ hours: skill.hours + 1 })
                    .eq('id', skillId);

                if (error) throw error;

                skill.hours++;
                this.renderSkills();
            } catch (error) {
                alert('Erreur lors de la mise à jour: ' + error.message);
            }
        }
    }

    async decrementSkill(skillId) {
        const skill = this.skills.find(s => s.id === skillId);
        if (skill && skill.hours > 0) {
            try {
                const { error } = await supabaseClient
                    .from('skills')
                    .update({ hours: skill.hours - 1 })
                    .eq('id', skillId);

                if (error) throw error;

                skill.hours--;
                this.renderSkills();
            } catch (error) {
                alert('Erreur lors de la mise à jour: ' + error.message);
            }
        }
    }

    async deleteSkill(skillId) {
        if (confirm('Êtes-vous sûr de vouloir supprimer cette compétence ?')) {
            try {
                const { error } = await supabaseClient
                    .from('skills')
                    .delete()
                    .eq('id', skillId);

                if (error) throw error;

                this.skills = this.skills.filter(s => s.id !== skillId);
                this.renderSkills();
            } catch (error) {
                alert('Erreur lors de la suppression: ' + error.message);
            }
        }
    }

    async loadSkillsFromDB() {
        try {
            console.log('Chargement des skills pour user:', this.user.id);
            
            // Vérifier d'abord si la colonne whiteboard_data existe
            await this.checkWhiteboardColumn();
            
            const { data, error } = await supabaseClient
                .from('skills')
                .select('*')
                .eq('user_id', this.user.id)
                .eq('archived', false); // Ne charger que les skills non archivées

            if (error) {
                console.error('Erreur Supabase lors du chargement:', error);
                throw error;
            }

            console.log('Skills chargées:', data);
            
            // Debug whiteboard data loading
            if (data && data.length > 0) {
                const skillsWithWhiteboards = data.filter(skill => skill.whiteboard_data);
                console.log(`📋 Skills with whiteboard data: ${skillsWithWhiteboards.length}/${data.length}`);
                
                skillsWithWhiteboards.forEach(skill => {
                    console.log(`Skill "${skill.name}" has whiteboard data:`, {
                        elementsCount: skill.whiteboard_data?.elements?.length || 0,
                        hasAppState: !!skill.whiteboard_data?.appState,
                        filesCount: Object.keys(skill.whiteboard_data?.files || {}).length
                    });
                });
            }
            
            this.skills = data || [];
            this.renderSkills();
        } catch (error) {
            console.error('Erreur lors du chargement des skills:', error);
            this.skills = [];
            // Ne pas bloquer la connexion si les skills ne se chargent pas
        }
    }

    async checkWhiteboardColumn() {
        try {
            const { data, error } = await supabaseClient
                .from('information_schema.columns')
                .select('column_name')
                .eq('table_name', 'skills')
                .eq('column_name', 'whiteboard_data');

            if (error) {
                console.warn('Could not check whiteboard column:', error);
                return;
            }

            if (!data || data.length === 0) {
                console.error('CRITICAL: whiteboard_data column does not exist!');
                console.error('Please run the migration: ALTER TABLE skills ADD COLUMN whiteboard_data JSONB;');
                alert('Erreur: La colonne whiteboard_data n\'existe pas dans la base de données. Veuillez exécuter la migration SQL.');
            } else {
                console.log('✅ whiteboard_data column exists');
            }
        } catch (error) {
            console.warn('Could not verify whiteboard column:', error);
        }
    }

    getSkillColor(hours, type = 'continuous', target = null) {
        let maxHours = 50;
        
        // Ajuster maxHours selon le type
        if (type === 'target' && target) {
            maxHours = target;
        } else if (type === 'project') {
            maxHours = 100; // Projets plus longs
        } else if (type === 'task') {
            maxHours = 30; // Tâches plus courtes que les projets
        }
        
        const progress = Math.min(hours / maxHours, 1);
        
        // Green RGB: (34, 197, 94) to Blue RGB: (59, 130, 246)
        const startR = 34, startG = 197, startB = 94;
        const endR = 59, endG = 130, endB = 246;
        
        const r = Math.round(startR + (endR - startR) * progress);
        const g = Math.round(startG + (endG - startG) * progress);
        const b = Math.round(startB + (endB - startB) * progress);
        
        return `rgb(${r}, ${g}, ${b})`;
    }

    renderSkills() {
        if (this.skills.length === 0) {
            this.skillsContainer.innerHTML = `
                <div class="empty-state">
                    Aucun objectif ajouté. Ajoutez votre premier objectif ci-dessus !
                </div>
            `;
            return;
        }

        // Trier les skills par order_index si disponible, sinon par created_at
        const sortedSkills = [...this.skills].sort((a, b) => {
            if (a.order_index !== undefined && b.order_index !== undefined) {
                return a.order_index - b.order_index;
            }
            // Fallback sur created_at si order_index n'existe pas
            return new Date(a.created_at || 0) - new Date(b.created_at || 0);
        });

        this.skillsContainer.innerHTML = sortedSkills
            .map(skill => this.renderSkillItem(skill))
            .join('');
            
        // Initialiser le drag and drop seulement si order_index est disponible
        if (this.skills.length > 0 && this.skills[0].order_index !== undefined) {
            this.initializeDragAndDrop();
        }
            
        // Forcer le recalcul des batteries après un délai pour s'assurer que le DOM est prêt
        setTimeout(() => {
            this.recalculateAllBatteries();
        }, 150);
    }

    getSkillUnitLabel(skill) {
        if (skill.type === 'continuous') {
            return skill.hours === 1 ? 'point' : 'points';
        } else if (skill.type === 'task') {
            return skill.hours === 1 ? 'heure' : 'heures';
        } else if (skill.type === 'target' && skill.target_unit) {
            // Pour les objectifs quantifiés, utiliser l'unité personnalisée
            return skill.target_unit;
        } else {
            return skill.hours === 1 ? 'heure' : 'heures';
        }
    }

    renderSkillItem(skill) {
        const typeLabels = {
            continuous: 'Habitude',
            task: 'Tâche',
            project: 'Projet',
            target: 'Objectif'
        };

        let progressInfo = '';
        let milestonesInfo = '';
        
        if (skill.type === 'target') {
            const progress = Math.min((skill.hours / skill.target) * 100, 100);
            progressInfo = `
                <div class="skill-progress">${skill.hours}/${skill.target} ${skill.target_unit}</div>
                <div class="battery-indicator">
                    ${this.renderBatteryBars(skill.hours, skill.target, skill.id)}
                    <span class="battery-percentage">${Math.round(progress)}%</span>
                </div>
            `;
        } else if (skill.type === 'project' && skill.milestones) {
            const milestones = JSON.parse(skill.milestones);
            const completedCount = milestones.filter(m => m.completed).length;
            const totalCount = milestones.length;
            const progressPercent = Math.round((completedCount/totalCount)*100);
            
            milestonesInfo = `
                <div class="skill-progress">${completedCount}/${totalCount} milestones</div>
                <div class="battery-indicator">
                    ${this.renderBatteryBars(completedCount, totalCount, `project-${skill.id}`)}
                    <span class="battery-percentage">${progressPercent}%</span>
                </div>
                <div class="milestones-list">
                    ${milestones.map((milestone, index) => `
                        <div class="milestone-item">
                            <input type="checkbox" class="milestone-checkbox" 
                                   ${milestone.completed ? 'checked' : ''} 
                                   onchange="skillsTracker.toggleMilestone(${skill.id}, ${index})">
                            <span class="milestone-text ${milestone.completed ? 'completed' : ''}">${milestone.name}</span>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        const isCompleted = (skill.type === 'target' && skill.hours >= skill.target) ||
                           (skill.type === 'project' && skill.milestones && 
                            JSON.parse(skill.milestones).every(m => m.completed));

        return `
            <div class="skill-item ${isCompleted ? 'completed' : ''}" 
                 data-type="${skill.type}" 
                 data-skill-id="${skill.id}"
                 draggable="true">
                <div class="skill-info">
                    <div style="display: flex; align-items: center;">
                        <div class="drag-handle">⋮⋮</div>
                        <div>
                            <div class="skill-type-badge">${typeLabels[skill.type] || 'Habitude'}</div>
                            <div class="skill-name">${skill.name}</div>
                            <div class="skill-hours">${skill.hours} ${this.getSkillUnitLabel(skill)}</div>
                        </div>
                    </div>
                    ${progressInfo}
                    ${milestonesInfo}
                </div>
                <div class="skill-controls" draggable="false">
                    <button class="whiteboard-btn ${skill.whiteboard_data ? 'has-content' : ''}" 
                            draggable="false" 
                            onclick="skillsTracker.openWhiteboard(${skill.id})"
                            title="Tableau blanc">
                        ${icon('personal-space__open-whiteboard')}
                    </button>
                    ${!isCompleted ? `
                        <div class="increment-controls">
                            <button class="decrement-btn" draggable="false" onclick="skillsTracker.decrementSkill(${skill.id})" ${skill.hours <= 0 ? 'disabled' : ''}>
                                −
                            </button>
                            <button class="increment-btn" draggable="false" onclick="skillsTracker.incrementSkill(${skill.id})">
                                +
                            </button>
                        </div>
                    ` : `
                        <button class="archive-btn" draggable="false" onclick="skillsTracker.archiveSkill(${skill.id})">
                            Archiver
                        </button>
                    `}
                    <div class="menu-container">
                        <button class="menu-btn" draggable="false" onclick="skillsTracker.toggleMenu(${skill.id})">
                            ⋯
                        </button>
                        <div class="menu-dropdown" id="menu-${skill.id}" style="display: none;">
                            <button class="menu-item" onclick="skillsTracker.editSkill(${skill.id})">
                                Modifier
                            </button>
                            <button class="menu-item delete" onclick="skillsTracker.deleteSkill(${skill.id})">
                                Supprimer
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async toggleMilestone(skillId, milestoneIndex) {
        const skill = this.skills.find(s => s.id === skillId);
        if (skill && skill.milestones) {
            try {
                const milestones = JSON.parse(skill.milestones);
                milestones[milestoneIndex].completed = !milestones[milestoneIndex].completed;
                
                const { error } = await supabaseClient
                    .from('skills')
                    .update({ milestones: JSON.stringify(milestones) })
                    .eq('id', skillId);

                if (error) throw error;

                skill.milestones = JSON.stringify(milestones);
                this.renderSkills();
            } catch (error) {
                alert('Erreur lors de la mise à jour: ' + error.message);
            }
        }
    }

    toggleMenu(skillId) {
        // Fermer tous les autres menus
        document.querySelectorAll('.menu-dropdown').forEach(menu => {
            if (menu.id !== `menu-${skillId}`) {
                menu.style.display = 'none';
            }
        });

        // Toggle le menu actuel
        const menu = document.getElementById(`menu-${skillId}`);
        menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
    }

    editSkill(skillId) {
        const skill = this.skills.find(s => s.id === skillId);
        if (skill) {
            // Fermer le menu s'il existe (sécurité)
            const menu = document.getElementById(`menu-${skillId}`);
            if (menu) {
                menu.style.display = 'none';
            }
            
            // Pré-remplir le formulaire avec les données existantes
            this.skillInput.value = skill.name;
            this.skillType.value = skill.type;
            
            if (skill.type === 'target') {
                this.target.value = skill.target;
                this.targetUnit.value = skill.target_unit;
            } else if (skill.type === 'project' && skill.milestones) {
                const milestones = JSON.parse(skill.milestones);
                this.milestonesContainer.innerHTML = '';
                milestones.forEach(milestone => {
                    const milestoneDiv = document.createElement('div');
                    milestoneDiv.className = 'milestone-input';
                    const uniqueId = `milestone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                    milestoneDiv.innerHTML = `
                        <input type="text" id="${uniqueId}" class="milestone-name" value="${milestone.name}" maxlength="100">
                        <button type="button" class="remove-milestone" onclick="this.parentElement.remove()">×</button>
                    `;
                    this.milestonesContainer.appendChild(milestoneDiv);
                });
            }
            
            this.handleSkillTypeChange();
            
            // Changer le mode en édition
            this.editingSkillId = skillId;
            document.getElementById('addSkillBtn').textContent = 'Modifier';
            document.querySelector('#addGoalModal .modal-header h2').textContent = 'Modifier l\'objectif';
            
            this.openAddGoalModal();
        }
    }

    renderBatteryBars(filledBars, totalBars, skillId) {
        // Créer un ID unique pour cette batterie avec timestamp pour éviter les conflits
        const batteryId = `battery-${skillId || 'temp'}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        
        let batteryHTML = `<div class="battery-bars" id="${batteryId}" data-filled="${filledBars}" data-total="${totalBars}">`;
        // Placeholder - sera rempli par calculateOptimalBars après le rendu
        batteryHTML += '</div>';
        
        // Programmer le calcul après que l'élément soit dans le DOM
        setTimeout(() => {
            this.calculateOptimalBars(batteryId, filledBars, totalBars);
            
            // Observer cet élément pour les changements de taille
            if (this.resizeObserver) {
                const element = document.getElementById(batteryId);
                if (element) {
                    this.resizeObserver.observe(element.closest('.skill-item'));
                }
            }
        }, 100);
        
        return batteryHTML;
    }

    async archiveSkill(skillId) {
        if (confirm('Êtes-vous sûr de vouloir archiver cette tâche terminée ?')) {
            try {
                const { error } = await supabaseClient
                    .from('skills')
                    .update({ archived: true })
                    .eq('id', skillId);

                if (error) throw error;

                // Retirer de la liste locale
                this.skills = this.skills.filter(s => s.id !== skillId);
                this.renderSkills();
                
                // Fermer le menu s'il existe (sécurité)
                const menu = document.getElementById(`menu-${skillId}`);
                if (menu) {
                    menu.style.display = 'none';
                }
            } catch (error) {
                alert('Erreur lors de l\'archivage: ' + error.message);
            }
        }
    }

    async openArchiveModal() {
        this.archiveModal.style.display = 'flex';
        await this.loadArchivedSkills();
        this.renderArchivedSkills();
        
        // Fermer le menu utilisateur
        this.userMenu.style.display = 'none';
    }

    closeArchiveModal() {
        this.archiveModal.style.display = 'none';
        this.archivedSkills = [];
    }

    async loadArchivedSkills() {
        try {
            const { data, error } = await supabaseClient
                .from('skills')
                .select('*')
                .eq('user_id', this.user.id)
                .eq('archived', true)
                .order('updated_at', { ascending: false });

            if (error) throw error;

            this.archivedSkills = data || [];
        } catch (error) {
            console.error('Erreur lors du chargement des skills archivées:', error);
            this.archivedSkills = [];
        }
    }

    filterArchive() {
        this.renderArchivedSkills();
    }

    renderArchivedSkills() {
        if (!this.archivedSkills || this.archivedSkills.length === 0) {
            this.archivedSkillsContainer.innerHTML = `
                <div class="empty-archive">
                    Aucune tâche archivée pour le moment.
                </div>
            `;
            return;
        }

        const filterType = this.archiveFilter.value;
        const filteredSkills = filterType === 'all' 
            ? this.archivedSkills 
            : this.archivedSkills.filter(skill => skill.type === filterType);

        if (filteredSkills.length === 0) {
            this.archivedSkillsContainer.innerHTML = `
                <div class="empty-archive">
                    Aucune tâche archivée de ce type.
                </div>
            `;
            return;
        }

        this.archivedSkillsContainer.innerHTML = filteredSkills
            .map(skill => this.renderArchivedSkillItem(skill))
            .join('');
    }

    renderArchivedSkillItem(skill) {
        const typeLabels = {
            continuous: 'Habitude',
            task: 'Tâche',
            project: 'Projet',
            target: 'Objectif'
        };

        let completionInfo = '';
        if (skill.type === 'target') {
            completionInfo = `${skill.hours}/${skill.target} ${skill.target_unit}`;
        } else if (skill.type === 'project' && skill.milestones) {
            const milestones = JSON.parse(skill.milestones);
            const completedCount = milestones.filter(m => m.completed).length;
            completionInfo = `${completedCount}/${milestones.length} milestones`;
        } else {
            // For continuous habits and tasks
            completionInfo = `${skill.hours} ${this.getSkillUnitLabel(skill)}`;
        }

        return `
            <div class="archived-skill-item">
                <div class="archived-skill-info">
                    <div class="archived-skill-name">${skill.name}</div>
                    <div class="archived-skill-details">
                        ${typeLabels[skill.type]} • ${completionInfo}
                    </div>
                </div>
                <div class="archived-skill-actions">
                    <button class="restore-btn" onclick="skillsTracker.restoreSkill(${skill.id})">
                        Restaurer
                    </button>
                    <button class="delete-archived-btn" onclick="skillsTracker.deleteArchivedSkill(${skill.id})">
                        Supprimer
                    </button>
                </div>
            </div>
        `;
    }

    async restoreSkill(skillId) {
        if (confirm('Restaurer cette tâche dans vos objectifs actifs ?')) {
            try {
                const { error } = await supabaseClient
                    .from('skills')
                    .update({ archived: false })
                    .eq('id', skillId);

                if (error) throw error;

                // Recharger les données
                await this.loadArchivedSkills();
                await this.loadSkillsFromDB();
                
                this.renderArchivedSkills();
            } catch (error) {
                alert('Erreur lors de la restauration: ' + error.message);
            }
        }
    }

    async deleteArchivedSkill(skillId) {
        if (confirm('Supprimer définitivement cette tâche archivée ? Cette action est irréversible.')) {
            try {
                const { error } = await supabaseClient
                    .from('skills')
                    .delete()
                    .eq('id', skillId);

                if (error) throw error;

                // Recharger les données
                await this.loadArchivedSkills();
                this.renderArchivedSkills();
            } catch (error) {
                alert('Erreur lors de la suppression: ' + error.message);
            }
        }
    }

    initializeDragAndDrop() {
        const skillItems = document.querySelectorAll('.skill-item');
        
        // Nettoyer les anciens event listeners
        this.skillsContainer.removeEventListener('dragover', this.boundDragOver);
        this.skillsContainer.removeEventListener('drop', this.boundDrop);
        
        // Créer les bound functions pour pouvoir les supprimer plus tard
        this.boundDragOver = (e) => this.handleDragOver(e);
        this.boundDrop = (e) => this.handleDrop(e);
        
        // Ajouter les event listeners au conteneur
        this.skillsContainer.addEventListener('dragover', this.boundDragOver);
        this.skillsContainer.addEventListener('drop', this.boundDrop);
        
        skillItems.forEach(item => {
            // Desktop drag and drop - seulement dragstart et dragend sur les items
            item.addEventListener('dragstart', (e) => this.handleDragStart(e));
            item.addEventListener('dragend', (e) => this.handleDragEnd(e));
            
            // Mobile touch events
            let longPressTimer;
            let isDragging = false;
            let startY = 0;
            
            item.addEventListener('touchstart', (e) => {
                // Ne pas déclencher sur les boutons
                if (e.target.closest('button')) return;
                
                startY = e.touches[0].clientY;
                longPressTimer = setTimeout(() => {
                    if (!isDragging) {
                        isDragging = true;
                        item.classList.add('long-press');
                        navigator.vibrate && navigator.vibrate(50); // Vibration si supportée
                        setTimeout(() => {
                            item.classList.remove('long-press');
                            item.classList.add('mobile-dragging');
                        }, 600);
                    }
                }, 500); // 500ms pour l'appui long
            });
            
            item.addEventListener('touchmove', (e) => {
                if (longPressTimer) {
                    clearTimeout(longPressTimer);
                    longPressTimer = null;
                }
                
                if (isDragging) {
                    e.preventDefault();
                    const touch = e.touches[0];
                    const currentY = touch.clientY;
                    
                    // Trouver l'élément sous le doigt
                    const elementBelow = document.elementFromPoint(touch.clientX, currentY);
                    const skillBelow = elementBelow?.closest('.skill-item');
                    
                    if (skillBelow && skillBelow !== item) {
                        this.handleMobileReorder(item, skillBelow, currentY);
                    }
                }
            });
            
            item.addEventListener('touchend', (e) => {
                if (longPressTimer) {
                    clearTimeout(longPressTimer);
                    longPressTimer = null;
                }
                
                if (isDragging) {
                    isDragging = false;
                    item.classList.remove('mobile-dragging', 'long-press');
                    this.finalizeMobileReorder();
                }
            });
        });
    }

    handleDragStart(e) {
        // S'assurer qu'on drag bien un skill-item
        const skillItem = e.target.closest('.skill-item');
        if (!skillItem) return;
        
        this.draggedElement = skillItem;
        skillItem.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', skillItem.dataset.skillId);
        
        console.log('Drag started for skill:', skillItem.dataset.skillId);
    }

    handleDragEnd(e) {
        const skillItem = e.target.closest('.skill-item');
        if (skillItem) {
            skillItem.classList.remove('dragging');
        }
        this.draggedElement = null;
        
        // Nettoyer les indicateurs visuels
        document.querySelectorAll('.drag-over').forEach(item => item.classList.remove('drag-over'));
        
        console.log('Drag ended');
    }

    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        
        if (!this.draggedElement) return;
        
        // Trouver l'élément le plus proche
        const afterElement = this.getDragAfterElement(this.skillsContainer, e.clientY);
        
        // Réorganiser visuellement
        if (afterElement == null) {
            this.skillsContainer.appendChild(this.draggedElement);
        } else {
            this.skillsContainer.insertBefore(this.draggedElement, afterElement);
        }
    }

    handleDrop(e) {
        e.preventDefault();
        console.log('Drop event triggered');
        
        if (this.draggedElement) {
            this.updateSkillsOrder();
        }
    }

    handleMobileReorder(draggedItem, targetItem, currentY) {
        const targetRect = targetItem.getBoundingClientRect();
        const targetMiddle = targetRect.top + targetRect.height / 2;
        
        if (currentY < targetMiddle) {
            // Insérer avant
            targetItem.parentNode.insertBefore(draggedItem, targetItem);
        } else {
            // Insérer après
            targetItem.parentNode.insertBefore(draggedItem, targetItem.nextSibling);
        }
    }

    finalizeMobileReorder() {
        this.updateSkillsOrder();
    }

    getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.skill-item:not(.dragging)')];
        
        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

    async updateSkillsOrder() {
        // Vérifier si order_index est disponible
        if (this.skills.length === 0 || this.skills[0].order_index === undefined) {
            console.log('order_index not available, skipping order update');
            return;
        }

        const skillItems = document.querySelectorAll('.skill-item');
        const updates = [];
        
        skillItems.forEach((item, index) => {
            const skillId = parseInt(item.dataset.skillId);
            const skill = this.skills.find(s => s.id === skillId);
            
            if (skill && skill.order_index !== index) {
                skill.order_index = index;
                updates.push({
                    id: skillId,
                    order_index: index
                });
            }
        });
        
        // Mettre à jour en base de données
        if (updates.length > 0) {
            try {
                for (const update of updates) {
                    await supabaseClient
                        .from('skills')
                        .update({ order_index: update.order_index })
                        .eq('id', update.id);
                }
                console.log('Ordre mis à jour:', updates);
            } catch (error) {
                console.error('Erreur lors de la mise à jour de l\'ordre:', error);
                // Recharger les skills en cas d'erreur
                await this.loadSkillsFromDB();
            }
        }
    }

    calculateOptimalBars(batteryId, filledBars, totalBars) {
        const batteryContainer = document.getElementById(batteryId);
        if (!batteryContainer) return;
        
        // S'assurer que le parent a une largeur définie
        const parentElement = batteryContainer.closest('.battery-indicator');
        if (!parentElement) return;
        
        // Calculer la largeur disponible en tenant compte du pourcentage et du gap
        const parentWidth = parentElement.offsetWidth;
        const percentageElement = parentElement.querySelector('.battery-percentage');
        const percentageWidth = percentageElement ? percentageElement.offsetWidth + 8 : 40; // 8px pour le gap
        
        // Ajouter une marge de sécurité sur mobile
        const screenWidth = window.innerWidth;
        const safetyMargin = screenWidth <= 768 ? 10 : 5; // Plus de marge sur mobile
        const containerWidth = Math.max(20, parentWidth - percentageWidth - safetyMargin);
        
        if (containerWidth <= 0) {
            // Réessayer après un court délai si la largeur n'est pas encore calculée
            setTimeout(() => this.calculateOptimalBars(batteryId, filledBars, totalBars), 100);
            return;
        }
        
        // Déterminer le nombre optimal de barres selon la largeur
        const minBarWidth = 2; // largeur minimale d'une barre
        const gap = 1; // espace entre les barres
        let displayBars, displayFilled, groupSize = 1;
        
        // Calculer combien de barres peuvent tenir avec une largeur minimale
        const maxPossibleBars = Math.max(1, Math.floor(containerWidth / (minBarWidth + gap)));
        
        // Limiter le nombre de barres selon la taille d'écran
        let maxBarsLimit;
        if (screenWidth <= 480) {
            maxBarsLimit = Math.min(maxPossibleBars, 20); // Max 20 barres sur très petit écran
        } else if (screenWidth <= 768) {
            maxBarsLimit = Math.min(maxPossibleBars, 30); // Max 30 barres sur mobile
        } else {
            maxBarsLimit = maxPossibleBars; // Pas de limite sur desktop
        }
        
        if (totalBars <= maxBarsLimit) {
            // Afficher toutes les barres si elles peuvent tenir
            displayBars = totalBars;
            displayFilled = filledBars;
        } else {
            // Grouper les unités pour s'adapter à la largeur
            displayBars = maxBarsLimit;
            groupSize = Math.ceil(totalBars / maxBarsLimit);
            displayFilled = Math.ceil(filledBars / groupSize);
        }
        
        // Calculer la largeur exacte de chaque barre pour utiliser tout l'espace
        const totalGapWidth = Math.max(0, (displayBars - 1) * gap);
        const availableBarWidth = containerWidth - totalGapWidth;
        const barWidth = Math.max(minBarWidth, Math.floor(availableBarWidth / displayBars));
        
        // Définir les variables CSS pour la largeur dynamique
        batteryContainer.style.setProperty('--bar-width', `${barWidth}px`);
        batteryContainer.style.setProperty('--bar-gap', `${gap}px`);
        batteryContainer.style.setProperty('--container-width', `${containerWidth}px`);
        
        // Générer les barres sans largeur inline
        let barsHTML = '';
        for (let i = 1; i <= displayBars; i++) {
            const isActive = i <= displayFilled;
            barsHTML += `<div class="battery-bar ${isActive ? 'active' : ''}" 
                              title="${this.getBatteryTooltip(i, groupSize, totalBars, filledBars)}"></div>`;
        }
        
        batteryContainer.innerHTML = barsHTML;
        
        // Ajouter une classe CSS selon la densité pour ajuster la hauteur
        if (barWidth < 4) {
            batteryContainer.classList.add('very-dense');
        } else if (barWidth < 6) {
            batteryContainer.classList.add('dense');
        }
    }

    getBatteryTooltip(barIndex, groupSize, totalBars, filledBars) {
        if (groupSize === 1) {
            return `${barIndex}/${totalBars}`;
        } else {
            const rangeStart = (barIndex - 1) * groupSize + 1;
            const rangeEnd = Math.min(barIndex * groupSize, totalBars);
            return `${rangeStart}-${rangeEnd}/${totalBars} (${filledBars} complétés)`;
        }
    }

    recalculateAllBatteries() {
        // Attendre que le layout soit stabilisé
        requestAnimationFrame(() => {
            requestAnimationFrame(() => { // Double RAF pour s'assurer que le layout est fini
                document.querySelectorAll('.battery-bars[data-filled]').forEach(battery => {
                    const filledBars = parseInt(battery.dataset.filled);
                    const totalBars = parseInt(battery.dataset.total);
                    // Reset des classes pour recalcul propre
                    battery.classList.remove('dense', 'very-dense');
                    // Reset des variables CSS
                    battery.style.removeProperty('--bar-width');
                    battery.style.removeProperty('--bar-gap');
                    battery.style.removeProperty('--container-width');
                    this.calculateOptimalBars(battery.id, filledBars, totalBars);
                });
            });
        });
    }

    toggleUserMenu() {
        const isVisible = this.userMenu.style.display === 'block';
        this.userMenu.style.display = isVisible ? 'none' : 'block';
    }

    async openWhiteboard(skillId) {
        const skill = this.skills.find(s => s.id === skillId);
        if (!skill) return;

        console.log('Opening whiteboard for skill:', skill.name);
        console.log('Saved whiteboard data:', skill.whiteboard_data);

        this.currentWhiteboardSkillId = skillId;
        this.excalidrawAPI = null;
        this.tempWhiteboardData = null;
        this.whiteboardTitle.textContent = `Tableau blanc - ${skill.name}`;
        this.whiteboardModal.style.display = 'flex';



        // Attendre que le modal soit visible
        await new Promise(resolve => setTimeout(resolve, 100));

        // Vérifier si Excalidraw est disponible, sinon essayer de le recharger
        if (!window.ExcalidrawLib && !window.Excalidraw) {
            await this.attemptExcalidrawReload();
        }

        // Initialiser Excalidraw
        this.initializeExcalidraw(skill.whiteboard_data);
    }

    async attemptExcalidrawReload() {
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/@excalidraw/excalidraw@0.15.0/dist/excalidraw.production.min.js';
            script.onload = () => {
                console.log('✅ Excalidraw reloaded successfully');
                resolve();
            };
            script.onerror = () => {
                console.error('❌ Failed to reload Excalidraw');
                alert('Impossible de charger Excalidraw. Veuillez recharger la page.');
                resolve();
            };
            document.head.appendChild(script);
        });
    }

    initializeExcalidraw(savedData) {
        // Nettoyer le conteneur
        this.excalidrawContainer.innerHTML = '';

        const excalidrawElement = document.createElement('div');
        excalidrawElement.style.height = '100%';
        excalidrawElement.style.width = '100%';
        this.excalidrawContainer.appendChild(excalidrawElement);

        // Vérifications des dépendances
        if (!window.React) {
            alert('Erreur: React n\'est pas chargé. Rechargez la page.');
            return;
        }

        if (!window.ReactDOM) {
            alert('Erreur: ReactDOM n\'est pas chargé. Rechargez la page.');
            return;
        }

        // Try different ways to access Excalidraw
        let Excalidraw = null;
        
        if (window.ExcalidrawLib && window.ExcalidrawLib.Excalidraw) {
            console.log('✅ Found Excalidraw in ExcalidrawLib');
            Excalidraw = window.ExcalidrawLib.Excalidraw;
            console.log('ExcalidrawLib contents:', Object.keys(window.ExcalidrawLib));
        } else if (window.Excalidraw) {
            console.log('✅ Found Excalidraw as global');
            Excalidraw = window.Excalidraw;
        } else if (window.ExcalidrawLib) {
            console.log('ExcalidrawLib available but no Excalidraw component');
            console.log('ExcalidrawLib contents:', Object.keys(window.ExcalidrawLib));
            
            // Try to find Excalidraw in any property
            for (const key of Object.keys(window.ExcalidrawLib)) {
                if (typeof window.ExcalidrawLib[key] === 'function' || 
                    (typeof window.ExcalidrawLib[key] === 'object' && window.ExcalidrawLib[key].$$typeof)) {
                    console.log('Trying Excalidraw from key:', key);
                    Excalidraw = window.ExcalidrawLib[key];
                    break;
                }
            }
        }
        
        if (!Excalidraw) {
            alert('Erreur: Le composant Excalidraw n\'est pas disponible. Rechargez la page.');
            return;
        }
        
        const initialData = savedData ? {
            elements: savedData.elements || [],
            appState: savedData.appState || {},
            files: savedData.files || {}
        } : {
            elements: [],
            appState: {},
            files: {}
        };



        try {
            
            // Try different API callback approaches for different Excalidraw versions
            const excalidrawProps = {
                initialData: initialData,
                onChange: (elements, appState, files) => {
                    // Filet de sécurité : on garde toujours la dernière scène,
                    // au cas où la capture de l'API (excalidrawAPI/ref) ne se déclenche pas.
                    this.tempWhiteboardData = {
                        elements: Array.isArray(elements) ? elements : [],
                        appState: appState || {},
                        files: files || {}
                    };
                }
            };

            // Multiple API detection methods for compatibility
            excalidrawProps.excalidrawAPI = (api) => {
                this.handleExcalidrawAPI(api);
            };

            excalidrawProps.ref = (api) => {
                this.handleExcalidrawAPI(api);
            };

            excalidrawProps.onPointerUpdate = (payload) => {
                if (payload && payload.excalidrawAPI && !this.excalidrawAPI) {
                    this.handleExcalidrawAPI(payload.excalidrawAPI);
                }
            };

            const excalidrawComponent = React.createElement(Excalidraw, excalidrawProps);

            ReactDOM.render(excalidrawComponent, excalidrawElement);
            
            // Fallback: Try to find API after render
            setTimeout(() => {
                this.tryFindExcalidrawAPI();
            }, 2000);
            
        } catch (error) {
            console.error('❌ Error rendering Excalidraw:', error);
            alert('Erreur lors de l\'initialisation d\'Excalidraw: ' + error.message);
        }
    }

    async saveWhiteboard() {
        console.log('saveWhiteboard function called!');
        console.log('excalidrawAPI:', this.excalidrawAPI);
        console.log('currentWhiteboardSkillId:', this.currentWhiteboardSkillId);
        
        // Si l'API n'a pas pu être captée, on tente une dernière récupération,
        // sinon on se rabattra sur les données captées via onChange (tempWhiteboardData).
        if (!this.excalidrawAPI) {
            this.tryFindExcalidrawAPI();
        }
        if (!this.excalidrawAPI && !this.tempWhiteboardData) {
            console.error('ExcalidrawAPI et données indisponibles');
            alert('Erreur: Le tableau blanc n\'est pas encore prêt. Dessinez quelque chose puis réessayez, ou fermez et rouvrez le tableau.');
            return;
        }

        if (!this.currentWhiteboardSkillId) {
            console.error('No current whiteboard skill ID');
            alert('Erreur: Aucun tableau blanc sélectionné.');
            return;
        }

        const saveBtn = document.querySelector('.save-whiteboard-btn');
        if (!saveBtn) {
            console.error('Save button not found');
            return;
        }

        saveBtn.classList.add('saving');
        saveBtn.innerHTML = `${icon('whiteboard__save')} Sauvegarde...`;

        try {
            // Récupère la scène : via l'API si disponible, sinon via les données captées par onChange
            let elements, appState, files;
            const apiOk = this.excalidrawAPI && typeof this.excalidrawAPI.getSceneElements === 'function';
            if (apiOk) {
                elements = this.excalidrawAPI.getSceneElements();
                appState = this.excalidrawAPI.getAppState();
                files = this.excalidrawAPI.getFiles();
            } else if (this.tempWhiteboardData) {
                console.warn('API Excalidraw indisponible, repli sur les données onChange');
                elements = this.tempWhiteboardData.elements;
                appState = this.tempWhiteboardData.appState;
                files = this.tempWhiteboardData.files;
            } else {
                throw new Error('Aucune donnée de tableau blanc disponible');
            }

            console.log('Saving whiteboard data...');
            console.log('Elements count:', elements ? elements.length : 0);
            console.log('AppState keys:', appState ? Object.keys(appState) : 'null');
            console.log('Files count:', files ? Object.keys(files).length : 0);

            // Validation des données
            if (!elements) {
                console.warn('No elements to save');
            }
            if (!appState) {
                console.warn('No app state to save');
            }

            const whiteboardData = {
                elements: elements || [],
                appState: appState ? {
                    viewBackgroundColor: appState.viewBackgroundColor,
                    currentItemStrokeColor: appState.currentItemStrokeColor,
                    currentItemBackgroundColor: appState.currentItemBackgroundColor,
                    currentItemFillStyle: appState.currentItemFillStyle,
                    currentItemStrokeWidth: appState.currentItemStrokeWidth,
                    currentItemRoughness: appState.currentItemRoughness,
                    currentItemOpacity: appState.currentItemOpacity,
                    gridSize: appState.gridSize,
                    colorPalette: appState.colorPalette
                } : {},
                files: files || {}
            };

            console.log('Whiteboard data to save:', whiteboardData);

            // Vérifier la connexion Supabase
            if (!supabaseClient) {
                throw new Error('Supabase client not available');
            }

            const { data, error } = await supabaseClient
                .from('skills')
                .update({ whiteboard_data: whiteboardData })
                .eq('id', this.currentWhiteboardSkillId)
                .select();

            if (error) {
                console.error('Supabase error:', error);
                throw error;
            }

            console.log('Successfully saved to database:', data);

            // Mettre à jour localement
            const skill = this.skills.find(s => s.id === this.currentWhiteboardSkillId);
            if (skill) {
                skill.whiteboard_data = whiteboardData;
                console.log('Updated local skill data:', skill);
            } else {
                console.warn('Skill not found in local array for ID:', this.currentWhiteboardSkillId);
            }

            saveBtn.textContent = '✓ Sauvegardé';
            setTimeout(() => {
                saveBtn.classList.remove('saving');
                saveBtn.innerHTML = `${icon('whiteboard__save')} Sauvegarder`;
            }, 2000);

            // Rafraîchir l'affichage pour mettre à jour l'indicateur
            this.renderSkills();
        } catch (error) {
            console.error('Erreur lors de la sauvegarde:', error);
            console.error('Error stack:', error.stack);
            
            let errorMessage = '❌ ERREUR DE SAUVEGARDE\n\n';
            errorMessage += `Détails: ${error.message}\n\n`;
            
            if (error.message.includes('getSceneElements')) {
                errorMessage += 'Problème: L\'API Excalidraw ne fonctionne pas.\n';
                errorMessage += 'Solution: Fermez et rouvrez le tableau blanc.';
            } else if (error.message.includes('Supabase')) {
                errorMessage += 'Problème: Erreur de base de données.\n';
                errorMessage += 'Solution: Vérifiez votre connexion internet.';
            } else {
                errorMessage += 'Problème inconnu. Consultez la console du navigateur.';
            }
            
            alert(errorMessage);
            saveBtn.classList.remove('saving');
            saveBtn.innerHTML = `${icon('whiteboard__save')} Sauvegarder`;
        }
    }



    handleExcalidrawAPI(api) {
        if (api) {
            this.excalidrawAPI = api;
            console.log('✅ ExcalidrawAPI initialized successfully');
        }
    }

    tryFindExcalidrawAPI() {
        // Try to find the API in the global scope
        if (window.excalidrawAPI) {
            this.handleExcalidrawAPI(window.excalidrawAPI);
        }
    }



    closeWhiteboard() {
        this.whiteboardModal.style.display = 'none';
        this.currentWhiteboardSkillId = null;
        this.excalidrawAPI = null;
        this.tempWhiteboardData = null;
        
        // Nettoyer le conteneur React
        if (this.excalidrawContainer.firstChild) {
            ReactDOM.unmountComponentAtNode(this.excalidrawContainer.firstChild);
        }
        this.excalidrawContainer.innerHTML = '';
    }





    async testDatabaseSave() {
        if (!this.currentWhiteboardSkillId) {
            alert('❌ No whiteboard open!');
            return;
        }

        const testData = {
            elements: [
                {
                    id: 'test-element-1',
                    type: 'rectangle',
                    x: 100,
                    y: 100,
                    width: 200,
                    height: 100,
                    strokeColor: '#000000',
                    backgroundColor: '#ffffff'
                }
            ],
            appState: {
                viewBackgroundColor: '#ffffff',
                currentItemStrokeColor: '#000000'
            },
            files: {},
            testTimestamp: new Date().toISOString()
        };

        try {
            alert('🧪 Testing database save with dummy data...');
            
            const { data, error } = await supabaseClient
                .from('skills')
                .update({ whiteboard_data: testData })
                .eq('id', this.currentWhiteboardSkillId)
                .select();

            if (error) {
                alert(`❌ DATABASE SAVE FAILED!\n\nError: ${error.message}\n\nThis means there's a database permission or connection issue.`);
                console.error('Database save error:', error);
            } else {
                alert(`✅ DATABASE SAVE SUCCESSFUL!\n\nTest data was saved successfully.\nThis means the database is working.\n\nThe issue is likely with the Excalidraw API not providing data to save.`);
                console.log('Database save successful:', data);
                
                // Update local data
                const skill = this.skills.find(s => s.id === this.currentWhiteboardSkillId);
                if (skill) {
                    skill.whiteboard_data = testData;
                }
                this.renderSkills();
            }
        } catch (error) {
            alert(`❌ DATABASE TEST FAILED!\n\nError: ${error.message}\n\nCheck your internet connection and Supabase setup.`);
            console.error('Database test error:', error);
        }
    }

    // ===== MAIN SPACE NAVIGATION =====

    switchMainSpace(space) {
        // Update tab states
        this.personalSpaceTab.classList.remove('active');
        this.publicSpaceTab.classList.remove('active');
        if (this.hyppoproofTab) this.hyppoproofTab.classList.remove('active');
        if (this.demystifyTab) this.demystifyTab.classList.remove('active');
        if (this.musicTab) this.musicTab.classList.remove('active');

        // Hide all spaces
        this.personalSpace.style.display = 'none';
        this.publicSpace.style.display = 'none';
        if (this.hyppoproofSpace) this.hyppoproofSpace.style.display = 'none';
        if (this.demystifySpace) this.demystifySpace.style.display = 'none';
        if (this.musicSpace) this.musicSpace.style.display = 'none';

        if (space === 'personal') {
            this.personalSpaceTab.classList.add('active');
            this.personalSpace.style.display = 'block';
        } else if (space === 'public') {
            this.publicSpaceTab.classList.add('active');
            this.publicSpace.style.display = 'block';
            // Load maps when switching to public space
            this.switchMapsTab('browse');
        } else if (space === 'hyppoproof') {
            this.hyppoproofTab.classList.add('active');
            this.hyppoproofSpace.style.display = 'block';
            // Load hypotheses when switching to hyppoproof space
            this.loadHypotheses();
        } else if (space === 'demystify') {
            this.demystifyTab.classList.add('active');
            this.demystifySpace.style.display = 'block';
            this.loadDemystify();
        } else if (space === 'music') {
            this.musicTab.classList.add('active');
            this.musicSpace.style.display = 'block';
            this.loadAlbums();
        }
    }

    // ===== SHARED MAPS FUNCTIONS =====

    async openSharedMapsModal() {
        // This function is now replaced by switchMainSpace('public')
        // Keeping for backward compatibility
        this.switchMainSpace('public');
    }

    closeSharedMapsModal() {
        // This function is now replaced by switchMainSpace('personal')
        // Keeping for backward compatibility
        this.switchMainSpace('personal');
    }

    switchMapsTab(tab) {
        const tabs = document.querySelectorAll('.tab-btn');
        tabs.forEach(t => t.classList.remove('active'));
        
        if (tab === 'browse') {
            tabs[0].classList.add('active');
            document.getElementById('browseMapsTab').style.display = 'block';
            document.getElementById('myMapsTab').style.display = 'none';
            this.loadSharedMaps();
        } else {
            tabs[1].classList.add('active');
            document.getElementById('browseMapsTab').style.display = 'none';
            document.getElementById('myMapsTab').style.display = 'block';
            this.loadMyMaps();
        }
    }

    async loadSharedMaps() {
        try {
            const { data, error } = await supabaseClient
                .from('shared_maps')
                .select('*')
                .eq('is_public', true)
                .order('created_at', { ascending: false });

            if (error) throw error;

            this.sharedMaps = data || [];
            this.renderSharedMaps();
        } catch (error) {
            console.error('Error loading shared maps:', error);
            alert('Erreur lors du chargement des stories partagées');
        }
    }

    async loadMyMaps() {
        try {
            const { data, error } = await supabaseClient
                .from('shared_maps')
                .select('*')
                .eq('owner_id', this.user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            this.renderMyMaps(data || []);
        } catch (error) {
            console.error('Error loading my maps:', error);
            alert('Erreur lors du chargement de vos stories');
        }
    }

    renderSharedMaps() {
        const grid = document.getElementById('sharedMapsGrid');
        
        if (this.sharedMaps.length === 0) {
            grid.innerHTML = `
                <div class="empty-maps-message">
                    <h3>Aucune story partagée pour le moment</h3>
                    <p>Soyez le premier à créer une Story !</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = this.sharedMaps.map(map => `
            <div class="map-card" onclick="skillsTracker.viewSharedMap(${map.id})">
                <div class="map-card-header">
                    <h3 class="map-card-title">${this.escapeHtml(map.title)}</h3>
                    <button class="map-action-btn" onclick="event.stopPropagation(); skillsTracker.shareMapLink(${map.id})" title="Partager le lien">${icon('thoughts-card__share-link')}</button>
                </div>
                ${map.description ? `<p class="map-card-description">${this.escapeHtml(map.description)}</p>` : ''}
                <div class="map-card-footer">
                    <span class="map-owner">Story</span>
                    <div class="map-stats">
                        <span class="map-stat">${icon('thoughts-card__view-count')} ${map.view_count || 0}</span>
                        <span class="map-stat">${icon('thoughts-card__date')} ${new Date(map.created_at).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    renderMyMaps(maps) {
        const grid = document.getElementById('myMapsGrid');
        
        if (maps.length === 0) {
            grid.innerHTML = `
                <div class="empty-maps-message">
                    <h3>Vous n'avez pas encore de stories</h3>
                    <p>Créez votre première Story !</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = maps.map(map => `
            <div class="map-card" onclick="skillsTracker.viewSharedMap(${map.id})">
                <div class="map-card-header">
                    <h3 class="map-card-title">${this.escapeHtml(map.title)}</h3>
                    <div class="map-card-actions">
                        <button class="map-action-btn" onclick="event.stopPropagation(); skillsTracker.toggleMapVisibility(${map.id}, ${map.is_public})" title="${map.is_public ? 'Rendre privé' : 'Rendre public'}">${map.is_public ? icon('thoughts-card__make-private') : icon('thoughts-card__make-public')}</button>
                        <button class="map-action-btn" onclick="event.stopPropagation(); skillsTracker.shareMapLink(${map.id})" title="Partager le lien">${icon('thoughts-card__share-link')}</button>
                        <button class="map-action-btn" onclick="event.stopPropagation(); skillsTracker.editMap(${map.id})" title="Modifier">${icon('thoughts-card__edit')}</button>
                        <button class="map-action-btn" onclick="event.stopPropagation(); skillsTracker.deleteMap(${map.id})" title="Supprimer">${icon('thoughts-card__delete')}</button>
                    </div>
                </div>
                ${map.description ? `<p class="map-card-description">${this.escapeHtml(map.description)}</p>` : ''}
                <div class="map-card-footer">
                    <span class="map-owner">${map.is_public ? icon('thoughts-card__make-public') + ' Public' : icon('thoughts-card__make-private') + ' Privé'}</span>
                    <div class="map-stats">
                        <span class="map-stat">${icon('thoughts-card__view-count')} ${map.view_count || 0}</span>
                        <span class="map-stat">${icon('thoughts-card__date')} ${new Date(map.created_at).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    openCreateMapModal() {
        this.currentMapId = null;
        document.getElementById('createMapTitle').textContent = 'Créer une Story';
        document.getElementById('mapTitle').value = '';
        document.getElementById('mapDescription').value = '';
        document.getElementById('mapIsPublic').checked = true;
        this.createMapModal.style.display = 'flex';
    }

    closeCreateMapModal() {
        this.createMapModal.style.display = 'none';
    }

    async saveMapMetadata() {
        const title = document.getElementById('mapTitle').value.trim();
        const description = document.getElementById('mapDescription').value.trim();
        const isPublic = document.getElementById('mapIsPublic').checked;

        if (!title) {
            alert('Veuillez entrer un titre pour la story');
            return;
        }

        // Store metadata temporarily
        this.tempMapMetadata = { title, description, isPublic };

        // Close metadata modal and open the block-based Thought editor
        this.closeCreateMapModal();
        this.openThoughtEditor({ title, description, isPublic }, [], null);
    }

    openMapEditor() {
        this.currentMapMode = 'edit';
        this.tempMapData = null; // Reset temp data for new map
        this.viewSharedMapModal.style.display = 'flex';
        document.getElementById('viewMapTitle').textContent = this.tempMapMetadata.title;
        document.getElementById('viewMapOwner').textContent = 'Nouvelle map';
        
        const readOnlyBadge = document.getElementById('viewMapReadOnly');
        if (readOnlyBadge) {
            readOnlyBadge.style.display = 'none';
        }

        // Clean existing buttons first
        const header = document.querySelector('#viewSharedMapModal .whiteboard-header .whiteboard-actions');
        let closeBtn = header.querySelector('.close-btn');
        header.innerHTML = '';
        
        // Recreate close button if it doesn't exist
        if (!closeBtn) {
            closeBtn = document.createElement('button');
            closeBtn.className = 'close-btn';
            closeBtn.textContent = '×';
            closeBtn.onclick = () => this.closeViewSharedMap();
        }
        header.appendChild(closeBtn);
        
        // Add save button for new map
        const saveBtn = document.createElement('button');
        saveBtn.className = 'save-whiteboard-btn';
        saveBtn.innerHTML = `${icon('whiteboard__save')} Sauvegarder la story`;
        saveBtn.onclick = () => this.saveSharedMap();
        header.insertBefore(saveBtn, closeBtn);

        // Initialize Excalidraw for editing
        this.initializeMapExcalidraw(null, false);
    }

    async viewSharedMap(mapId) {
        try {
            // Increment view count
            await supabaseClient.rpc('increment_map_view_count', { map_id: mapId });

            // Load map data
            const { data, error } = await supabaseClient
                .from('shared_maps')
                .select('*')
                .eq('id', mapId)
                .single();

            if (error) throw error;

            this.currentMapId = mapId;
            this.currentMapMode = 'view';

            const isOwner = data.owner_id === this.user.id;

            // Nouveau format "mur à blocs"
            if (Array.isArray(data.blocks) && data.blocks.length) {
                this.openThoughtViewer(data, isOwner);
                return;
            }

            document.getElementById('viewMapTitle').textContent = data.title;
            document.getElementById('viewMapOwner').textContent = isOwner ? 'Votre story' : 'Story';
            
            const readOnlyBadge = document.getElementById('viewMapReadOnly');
            if (readOnlyBadge) {
                readOnlyBadge.style.display = isOwner ? 'none' : 'inline-block';
            }
            
            this.viewSharedMapModal.style.display = 'flex';
            
            // Clean existing buttons first
            const header = document.querySelector('#viewSharedMapModal .whiteboard-header .whiteboard-actions');
            let closeBtn = header.querySelector('.close-btn');
            header.innerHTML = '';
            
            // Recreate close button if it doesn't exist
            if (!closeBtn) {
                closeBtn = document.createElement('button');
                closeBtn.className = 'close-btn';
                closeBtn.textContent = '×';
                closeBtn.onclick = () => this.closeViewSharedMap();
            }
            header.appendChild(closeBtn);
            
            // Add edit button if owner
            if (isOwner) {
                const editBtn = document.createElement('button');
                editBtn.className = 'save-whiteboard-btn';
                editBtn.innerHTML = `${icon('thoughts-card__edit')} Modifier`;
                editBtn.onclick = () => {
                    this.closeViewSharedMap();
                    this.editMap(mapId);
                };
                header.insertBefore(editBtn, closeBtn);
            }
            
            // Add share button if public
            if (data.is_public) {
                const shareBtn = document.createElement('button');
                shareBtn.className = 'save-whiteboard-btn share-thought-btn';
                shareBtn.innerHTML = `${icon('thoughts-card__share-link')} Partager`;
                shareBtn.onclick = () => this.shareMapLink(mapId);
                header.insertBefore(shareBtn, closeBtn);
            }
            
            // Initialize Excalidraw with map data in read-only mode
            this.initializeMapExcalidraw(data.excalidraw_data, true);
            
        } catch (error) {
            console.error('Error viewing map:', error);
            alert('Erreur lors du chargement de la story');
        }
    }

    closeViewSharedMap() {
        this.viewSharedMapModal.style.display = 'none';
        if (this.viewExcalidrawAPI) {
            this.viewExcalidrawAPI = null;
        }
        // Reset temp data
        this.tempMapData = null;
        this.currentMapId = null;
        this.currentMapMode = 'view';
        
        // Clear the container
        document.getElementById('viewExcalidrawContainer').innerHTML = '';
        
        // Remove all dynamic buttons
        const header = document.querySelector('#viewSharedMapModal .whiteboard-header .whiteboard-actions');
        if (header) {
            // Keep only the close button
            const closeBtn = header.querySelector('.close-btn');
            header.innerHTML = '';
            if (closeBtn) {
                header.appendChild(closeBtn);
            }
        }
    }

    initializeMapExcalidraw(initialData, readOnly) {
        const container = document.getElementById('viewExcalidrawContainer');
        container.innerHTML = '';

        const excalidrawElement = document.createElement('div');
        excalidrawElement.style.height = '100%';
        excalidrawElement.style.width = '100%';
        container.appendChild(excalidrawElement);

        // Vérifications des dépendances
        if (!window.React) {
            alert('Erreur: React n\'est pas chargé. Rechargez la page.');
            return;
        }

        if (!window.ReactDOM) {
            alert('Erreur: ReactDOM n\'est pas chargé. Rechargez la page.');
            return;
        }

        // Try different ways to access Excalidraw
        let Excalidraw = null;
        
        if (window.ExcalidrawLib && window.ExcalidrawLib.Excalidraw) {
            console.log('✅ Found Excalidraw in ExcalidrawLib');
            Excalidraw = window.ExcalidrawLib.Excalidraw;
        } else if (window.Excalidraw) {
            console.log('✅ Found Excalidraw as global');
            Excalidraw = window.Excalidraw;
        } else if (window.ExcalidrawLib) {
            console.log('ExcalidrawLib available but no Excalidraw component');
            console.log('ExcalidrawLib contents:', Object.keys(window.ExcalidrawLib));
            
            // Try to find Excalidraw in any property
            for (const key of Object.keys(window.ExcalidrawLib)) {
                if (typeof window.ExcalidrawLib[key] === 'function' || 
                    (typeof window.ExcalidrawLib[key] === 'object' && window.ExcalidrawLib[key].$typeof)) {
                    console.log('Trying Excalidraw from key:', key);
                    Excalidraw = window.ExcalidrawLib[key];
                    break;
                }
            }
        }
        
        if (!Excalidraw) {
            alert('Erreur: Le composant Excalidraw n\'est pas disponible. Rechargez la page.');
            return;
        }
        
        const excalidrawData = initialData ? {
            elements: Array.isArray(initialData.elements) ? initialData.elements : [],
            appState: {},  // Always use empty appState to avoid compatibility issues
            files: initialData.files || {}
        } : {
            elements: [],
            appState: {},
            files: {}
        };

        console.log('🎨 Initializing map Excalidraw with data:', excalidrawData);
        console.log('Elements is array:', Array.isArray(excalidrawData.elements));
        console.log('Elements content:', JSON.stringify(excalidrawData.elements));
        console.log('Files type:', typeof excalidrawData.files);
        console.log('Files content:', JSON.stringify(excalidrawData.files));
        console.log('AppState:', JSON.stringify(excalidrawData.appState));
        console.log('Read-only mode:', readOnly);

        try {
            const excalidrawProps = {
                initialData: excalidrawData
            };
            
            // Only add viewModeEnabled if readOnly
            if (readOnly) {
                excalidrawProps.viewModeEnabled = true;
            }

            // onChange callback
            excalidrawProps.onChange = (elements, appState, files) => {
                if (!readOnly) {
                    console.log('📝 Map onChange called');
                    console.log('Elements type:', typeof elements, 'Is array:', Array.isArray(elements));
                    console.log('Elements count:', Array.isArray(elements) ? elements.length : 'N/A');
                    
                    // Store the data whenever it changes
                    this.tempMapData = { 
                        elements: Array.isArray(elements) ? elements : [],
                        appState: appState || {},
                        files: files || {}
                    };
                }
            };

            // Multiple API detection methods for compatibility
            excalidrawProps.excalidrawAPI = (api) => {
                console.log('✅ Map Excalidraw API received via excalidrawAPI');
                this.viewExcalidrawAPI = api;
            };

            excalidrawProps.ref = (api) => {
                console.log('✅ Map Excalidraw API received via ref');
                this.viewExcalidrawAPI = api;
            };

            excalidrawProps.onPointerUpdate = (payload) => {
                if (payload && payload.excalidrawAPI && !this.viewExcalidrawAPI) {
                    console.log('✅ Map Excalidraw API received via onPointerUpdate');
                    this.viewExcalidrawAPI = payload.excalidrawAPI;
                }
            };

            const excalidrawComponent = React.createElement(Excalidraw, excalidrawProps);
            ReactDOM.render(excalidrawComponent, excalidrawElement);
            
            console.log('✅ Map Excalidraw rendered successfully');
        } catch (error) {
            console.error('❌ Error rendering map Excalidraw:', error);
            alert('Erreur lors de l\'initialisation d\'Excalidraw: ' + error.message);
        }
    }

    async saveSharedMap() {
        try {
            console.log('💾 Saving shared map...');
            console.log('tempMapData:', this.tempMapData);
            console.log('viewExcalidrawAPI:', this.viewExcalidrawAPI);
            
            // Get current data from Excalidraw API if tempMapData is not set
            let dataToSave = this.tempMapData;
            
            if (!dataToSave && this.viewExcalidrawAPI) {
                console.log('Getting data from API...');
                const elements = this.viewExcalidrawAPI.getSceneElements();
                const appState = this.viewExcalidrawAPI.getAppState();
                const files = this.viewExcalidrawAPI.getFiles();
                dataToSave = { elements, appState, files };
                console.log('Data from API:', dataToSave);
            }
            
            if (!dataToSave || !dataToSave.elements || dataToSave.elements.length === 0) {
                alert('Créez du contenu avant de sauvegarder');
                return;
            }

            // Clean appState - only keep essential properties
            const cleanAppState = {
                viewBackgroundColor: dataToSave.appState?.viewBackgroundColor || '#ffffff',
                gridSize: dataToSave.appState?.gridSize || null
            };

            const cleanData = {
                elements: dataToSave.elements,
                appState: cleanAppState,
                files: dataToSave.files || {}
            };

            console.log('Saving to database:', cleanData);

            const mapData = {
                title: this.tempMapMetadata.title,
                description: this.tempMapMetadata.description,
                is_public: this.tempMapMetadata.isPublic,
                excalidraw_data: cleanData,
                owner_id: this.user.id
            };

            const { data, error } = await supabaseClient
                .from('shared_maps')
                .insert([mapData])
                .select()
                .single();

            if (error) throw error;

            console.log('✅ Saved successfully:', data);
            alert('✅ Story sauvegardée avec succès !');
            this.closeViewSharedMap();
            this.switchMapsTab('my-maps');
            
        } catch (error) {
            console.error('Error saving map:', error);
            alert('Erreur lors de la sauvegarde de la story: ' + error.message);
        }
    }

    async editMap(mapId) {
        try {
            console.log('Editing map:', mapId);
            
            // Close shared maps modal first
            this.closeSharedMapsModal();
            
            const { data, error } = await supabaseClient
                .from('shared_maps')
                .select('*')
                .eq('id', mapId)
                .single();

            console.log('Map data loaded:', data, 'Error:', error);

            if (error) throw error;

            this.currentMapId = mapId;
            this.currentMapMode = 'edit';
            this.tempMapData = null; // Reset temp data
            this.tempMapMetadata = {
                title: data.title,
                description: data.description,
                isPublic: data.is_public
            };

            // Nouveau format "mur à blocs" : ouvrir l'éditeur de blocs
            const existingBlocks = (Array.isArray(data.blocks) && data.blocks.length)
                ? data.blocks
                : (data.excalidraw_data && Array.isArray(data.excalidraw_data.elements) && data.excalidraw_data.elements.length
                    ? [{ id: this.genBlockId(), type: 'whiteboard', data: { ...data.excalidraw_data, preview: null } }]
                    : []);
            this.openThoughtEditor(
                { title: data.title, description: data.description, isPublic: data.is_public },
                existingBlocks,
                mapId
            );

        } catch (error) {
            console.error('Error loading map for edit:', error);
            alert('Erreur lors du chargement de la story');
        }
    }

    async updateSharedMap() {
        try {
            console.log('💾 Updating shared map...');
            console.log('currentMapId:', this.currentMapId);
            console.log('tempMapData:', this.tempMapData);
            console.log('viewExcalidrawAPI:', this.viewExcalidrawAPI);
            
            // Get current data from Excalidraw API if tempMapData is not set
            let dataToSave = this.tempMapData;
            
            if (!dataToSave && this.viewExcalidrawAPI) {
                console.log('Getting data from API...');
                const elements = this.viewExcalidrawAPI.getSceneElements();
                const appState = this.viewExcalidrawAPI.getAppState();
                const files = this.viewExcalidrawAPI.getFiles();
                dataToSave = { elements, appState, files };
                console.log('Data from API:', dataToSave);
            }
            
            if (!dataToSave) {
                alert('Aucune modification à sauvegarder');
                return;
            }

            // Clean appState - only keep essential properties
            const cleanAppState = {
                viewBackgroundColor: dataToSave.appState?.viewBackgroundColor || '#ffffff',
                gridSize: dataToSave.appState?.gridSize || null
            };

            const cleanData = {
                elements: dataToSave.elements,
                appState: cleanAppState,
                files: dataToSave.files || {}
            };

            console.log('Updating database with:', cleanData);

            const { error } = await supabaseClient
                .from('shared_maps')
                .update({
                    excalidraw_data: cleanData,
                    updated_at: new Date().toISOString()
                })
                .eq('id', this.currentMapId);

            if (error) throw error;

            console.log('✅ Updated successfully');
            alert('✅ Story mise à jour avec succès !');
            this.closeViewSharedMap();
            this.loadMyMaps();
            
        } catch (error) {
            console.error('Error updating map:', error);
            alert('Erreur lors de la mise à jour de la story: ' + error.message);
        }
    }

    async deleteMap(mapId) {
        if (!confirm('Êtes-vous sûr de vouloir supprimer cette story ?')) {
            return;
        }

        try {
            const { error } = await supabaseClient
                .from('shared_maps')
                .delete()
                .eq('id', mapId);

            if (error) throw error;

            alert('✅ Story supprimée');
            this.loadMyMaps();
            
        } catch (error) {
            console.error('Error deleting map:', error);
            alert('Erreur lors de la suppression de la story');
        }
    }

    async toggleMapVisibility(mapId, currentIsPublic) {
        const newIsPublic = !currentIsPublic;
        const actionLabel = newIsPublic ? 'rendre cette story publique (visible par tous)' : 'rendre cette story privée';
        if (!confirm(`Voulez-vous ${actionLabel} ?`)) {
            return;
        }

        try {
            const { error } = await supabaseClient
                .from('shared_maps')
                .update({ is_public: newIsPublic, updated_at: new Date().toISOString() })
                .eq('id', mapId);

            if (error) throw error;

            alert(newIsPublic ? '🌍 Story rendue publique' : '🔒 Story rendue privée');
            this.loadMyMaps();

        } catch (error) {
            console.error('Error updating map visibility:', error);
            alert('Erreur lors du changement de visibilité de la story: ' + error.message);
        }
    }

    shareMapLink(mapId) {
        // Always use the current domain (works for localhost and production)
        const baseUrl = window.location.origin;
        const shareUrl = `${baseUrl}?thought=${mapId}`;
        
        // Copy to clipboard
        if (navigator.clipboard) {
            navigator.clipboard.writeText(shareUrl).then(() => {
                alert('🔗 Lien copié dans le presse-papier !\n\n' + shareUrl);
            }).catch(() => {
                this.showShareModal(shareUrl);
            });
        } else {
            this.showShareModal(shareUrl);
        }
    }

    showShareModal(url) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'flex';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h2>Partager cette story</h2>
                    <button class="close-btn" onclick="this.closest('.modal').remove()">×</button>
                </div>
                <div style="padding: 20px;">
                    <p style="color: #888; margin-bottom: 15px;">Copiez ce lien pour partager :</p>
                    <input type="text" value="${url}" readonly 
                           style="width: 100%; padding: 12px; background: #1a1a1a; border: 1px solid #2a2a2a; 
                                  border-radius: 8px; color: #fff; font-size: 14px;"
                           onclick="this.select()">
                    <button onclick="this.previousElementSibling.select(); document.execCommand('copy'); alert('Copié !');" 
                            style="width: 100%; margin-top: 15px; padding: 12px; background: #4a9eff; 
                                   color: white; border: none; border-radius: 8px; cursor: pointer;">
                        ${icon('thoughts-share__copy-link')} Copier le lien
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    checkUrlForSharedMap() {
        const urlParams = new URLSearchParams(window.location.search);
        const thoughtId = urlParams.get('thought');
        
        if (thoughtId) {
            // Try to view immediately (works for public thoughts)
            // If user is not authenticated, will show auth modal but still attempt to load
            setTimeout(() => {
                this.viewSharedMapFromUrl(parseInt(thoughtId));
            }, 500);
        }
    }

    async viewSharedMapFromUrl(mapId) {
        try {
            // Load map data (no auth required for public maps)
            const { data, error } = await supabaseClient
                .from('shared_maps')
                .select('*')
                .eq('id', mapId)
                .single();

            if (error) throw error;

            // Check if map is public or user is owner
            if (!data.is_public && (!this.user || data.owner_id !== this.user.id)) {
                alert('Cette story est privée. Connectez-vous pour y accéder.');
                window.history.replaceState({}, document.title, window.location.pathname);
                return;
            }

            // Increment view count (only if public or user is authenticated)
            if (data.is_public || this.user) {
                await supabaseClient.rpc('increment_map_view_count', { map_id: mapId });
            }

            this.currentMapId = mapId;
            this.currentMapMode = 'view';
            
            const isOwner = this.user && data.owner_id === this.user.id;

            // Hide auth modal if showing
            this.authModal.style.display = 'none';

            // Nouveau format "mur à blocs"
            if (Array.isArray(data.blocks) && data.blocks.length) {
                this.openThoughtViewer(data, isOwner);
                window.history.replaceState({}, document.title, window.location.pathname);
                return;
            }

            document.getElementById('viewMapTitle').textContent = data.title;
            document.getElementById('viewMapOwner').textContent = isOwner ? 'Votre story' : 'Story';
            
            const readOnlyBadge = document.getElementById('viewMapReadOnly');
            if (readOnlyBadge) {
                readOnlyBadge.style.display = isOwner ? 'none' : 'inline-block';
            }
            
            this.viewSharedMapModal.style.display = 'flex';
            
            // Clean existing buttons first
            const header = document.querySelector('#viewSharedMapModal .whiteboard-header .whiteboard-actions');
            let closeBtn = header.querySelector('.close-btn');
            header.innerHTML = '';
            
            // Recreate close button if it doesn't exist
            if (!closeBtn) {
                closeBtn = document.createElement('button');
                closeBtn.className = 'close-btn';
                closeBtn.textContent = '×';
                closeBtn.onclick = () => this.closeViewSharedMap();
            }
            header.appendChild(closeBtn);
            
            // Add share button if public
            if (data.is_public) {
                const shareBtn = document.createElement('button');
                shareBtn.className = 'save-whiteboard-btn share-thought-btn';
                shareBtn.innerHTML = `${icon('thoughts-card__share-link')} Partager`;
                shareBtn.onclick = () => this.shareMapLink(mapId);
                header.insertBefore(shareBtn, closeBtn);
            }
            
            // Add login prompt if not authenticated
            if (!this.user) {
                const loginBtn = document.createElement('button');
                loginBtn.className = 'save-whiteboard-btn';
                loginBtn.innerHTML = `${icon('auth__login')} Se connecter`;
                loginBtn.onclick = () => {
                    this.closeViewSharedMap();
                    this.showAuth();
                };
                header.insertBefore(loginBtn, closeBtn);
            }
            
            // Initialize Excalidraw with map data (always read-only if not owner)
            this.initializeMapExcalidraw(data.excalidraw_data, !isOwner);
            
            // Clean URL after opening
            window.history.replaceState({}, document.title, window.location.pathname);
            
        } catch (error) {
            console.error('Error viewing map from URL:', error);
            alert('Erreur lors du chargement de la story. Elle n\'existe peut-être plus.');
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }

    // ===== THOUGHT "MUR À BLOCS" =====

    genBlockId() {
        return 'blk_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    makeBlock(type) {
        const block = { id: this.genBlockId(), type };
        if (type === 'text') block.data = { text: '', audio: null };
        else if (type === 'whiteboard') block.data = { elements: [], appState: {}, files: {}, preview: null, audio: null };
        else if (type === 'carousel') block.data = { images: [] };
        else if (type === 'video') block.data = { url: '', path: '', mime: '' };
        else block.data = {};
        return block;
    }

    openThoughtEditor(meta, blocks, thoughtId) {
        this.editorMeta = { ...meta };
        this.editorBlocks = Array.isArray(blocks) ? JSON.parse(JSON.stringify(blocks)) : [];
        this.editorThoughtId = thoughtId || null;
        document.getElementById('thoughtEditorTitle').textContent = 'Éditeur';
        this.thoughtEditorModal.style.display = 'flex';
        this.renderEditorBlocks();
        // Réinitialise le chat assistant pour cette histoire
        this.chatMessages = [];
        this._chatLoading = false;
        const chatPanel = document.getElementById('editorChatPanel');
        if (chatPanel) chatPanel.style.display = 'none';
        const editorContainer = document.querySelector('#thoughtEditorModal .thought-container');
        if (editorContainer) editorContainer.classList.remove('chat-open');
        this.renderChatMessages();
    }

    closeThoughtEditor() {
        if (this.editorBlocks.length && !confirm('Fermer l\'éditeur ? Les modifications non publiées seront perdues.')) {
            return;
        }
        this.thoughtEditorModal.style.display = 'none';
        this.editorBlocks = [];
        this.editorMeta = null;
        this.editorThoughtId = null;
    }

    addBlock(type) {
        const block = this.makeBlock(type);
        this.editorBlocks.push(block);
        this.renderEditorBlocks();
        const el = document.getElementById('block-' + block.id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    moveBlock(blockId, dir) {
        const i = this.editorBlocks.findIndex(b => b.id === blockId);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= this.editorBlocks.length) return;
        [this.editorBlocks[i], this.editorBlocks[j]] = [this.editorBlocks[j], this.editorBlocks[i]];
        this.renderEditorBlocks();
    }

    removeBlock(blockId) {
        if (!confirm('Supprimer ce bloc ?')) return;
        const block = this.editorBlocks.find(b => b.id === blockId);
        // Nettoyer les médias associés
        if (block) {
            if (block.type === 'carousel') {
                (block.data.images || []).forEach(img => img.path && this.deleteMedia(img.path));
            } else if (block.type === 'video' && block.data.path) {
                this.deleteMedia(block.data.path);
            }
        }
        this.editorBlocks = this.editorBlocks.filter(b => b.id !== blockId);
        this.renderEditorBlocks();
    }

    updateTextBlock(blockId, value) {
        const block = this.editorBlocks.find(b => b.id === blockId);
        if (block) block.data.text = value;
    }

    renderEditorBlocks() {
        const container = document.getElementById('thoughtBlocks');
        if (!container) return;
        const title = (this.editorMeta && this.editorMeta.title) || '';
        const head = `<div class="story-head"><h1 class="story-title">${this.escapeHtml(title)}</h1></div>`;
        const body = this.editorBlocks.length
            ? this.editorBlocks.map((b, i) => this.editorBlockHtml(b, i)).join('')
            : `<div class="blocks-empty">
                <p>Votre mur est vide.</p>
                <p class="blocks-empty-sub">Ajoutez un premier bloc ci-dessous.</p>
            </div>`;
        container.innerHTML = head + body;
    }

    editorBlockHtml(block, index) {
        const last = this.editorBlocks.length - 1;
        const labels = { text: '📝 Texte', whiteboard: '🎨 Tableau blanc', carousel: '🖼️ Carrousel', video: '🎬 Vidéo' };
        let body = '';

        if (block.type === 'text') {
            body = `<textarea class="block-text-input" placeholder="Écrivez votre texte…" oninput="skillsTracker.updateTextBlock('${block.id}', this.value)">${this.escapeHtml(block.data.text || '')}</textarea>
                ${this.audioControlHtml(block.id, block.data.audio, -1)}`;
        } else if (block.type === 'whiteboard') {
            const preview = block.data && block.data.preview;
            body = `<div class="block-wb">
                ${preview ? `<img src="${preview}" class="block-wb-preview" alt="Aperçu du tableau">` : `<div class="block-wb-empty">Aucun dessin pour l'instant</div>`}
                <button class="block-action-btn" onclick="skillsTracker.openBlockWhiteboard('${block.id}')">${preview ? 'Modifier le tableau' : 'Dessiner'}</button>
            </div>
            ${this.audioControlHtml(block.id, block.data.audio, -1)}`;
        } else if (block.type === 'carousel') {
            const rows = (block.data.images || []).map((img, i) =>
                `<div class="block-img-row">
                    <div class="block-thumb"><img src="${img.url}" alt=""><button class="thumb-remove" title="Retirer" onclick="skillsTracker.removeCarouselImage('${block.id}', ${i})">×</button></div>
                    <div class="block-img-audio">${this.audioControlHtml(block.id, img.audio, i)}</div>
                </div>`
            ).join('');
            body = `<div class="block-carousel-edit">
                <div class="block-img-list">${rows}${block._uploading ? '<div class="block-img-row uploading">Téléversement…</div>' : ''}</div>
                <label class="block-action-btn file-label">＋ Ajouter des photos
                    <input type="file" accept="image/*" multiple style="display:none" onchange="skillsTracker.handleCarouselUpload('${block.id}', this)">
                </label>
            </div>`;
        } else if (block.type === 'video') {
            if (block.data.url) {
                body = `<div class="block-video-edit">
                    <video class="block-video" src="${block.data.url}" controls></video>
                    <button class="block-action-btn danger" onclick="skillsTracker.removeVideoBlock('${block.id}')">Retirer la vidéo</button>
                </div>`;
            } else {
                body = `<div class="block-video-edit">
                    <label class="block-action-btn file-label">${block._uploading ? 'Téléversement…' : '＋ Choisir une vidéo'}
                        <input type="file" accept="video/*" style="display:none" onchange="skillsTracker.handleVideoUpload('${block.id}', this)">
                    </label>
                </div>`;
            }
        }

        return `<div class="thought-block" id="block-${block.id}">
            <div class="block-head">
                <span class="block-type">${labels[block.type] || block.type}</span>
                <div class="block-controls">
                    <button class="block-ctrl" ${index === 0 ? 'disabled' : ''} title="Monter" onclick="skillsTracker.moveBlock('${block.id}', -1)">↑</button>
                    <button class="block-ctrl" ${index === last ? 'disabled' : ''} title="Descendre" onclick="skillsTracker.moveBlock('${block.id}', 1)">↓</button>
                    <button class="block-ctrl danger" title="Supprimer" onclick="skillsTracker.removeBlock('${block.id}')">🗑</button>
                </div>
            </div>
            <div class="block-body">${body}</div>
        </div>`;
    }

    // ---- Stockage des médias (Supabase Storage) ----

    async uploadMedia(file) {
        if (!this.user) throw new Error('Vous devez être connecté pour téléverser un fichier.');
        const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
        const path = `${this.user.id}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabaseClient.storage
            .from('thought-media')
            .upload(path, file, { contentType: file.type, upsert: false });
        if (error) throw error;
        const { data } = supabaseClient.storage.from('thought-media').getPublicUrl(path);
        return { url: data.publicUrl, path };
    }

    async deleteMedia(path) {
        try {
            await supabaseClient.storage.from('thought-media').remove([path]);
        } catch (e) {
            console.warn('Could not delete media:', path, e);
        }
    }

    async handleCarouselUpload(blockId, input) {
        const files = Array.from(input.files || []);
        input.value = '';
        if (!files.length) return;
        const block = this.editorBlocks.find(b => b.id === blockId);
        if (!block) return;
        block._uploading = true;
        this.renderEditorBlocks();
        try {
            for (const file of files) {
                if (!file.type.startsWith('image/')) continue;
                const media = await this.uploadMedia(file);
                block.data.images.push({ url: media.url, path: media.path, audio: null });
            }
        } catch (e) {
            console.error('Carousel upload error:', e);
            alert('Erreur lors du téléversement des images: ' + e.message);
        } finally {
            block._uploading = false;
            this.renderEditorBlocks();
        }
    }

    removeCarouselImage(blockId, index) {
        const block = this.editorBlocks.find(b => b.id === blockId);
        if (!block) return;
        const img = block.data.images[index];
        block.data.images.splice(index, 1);
        this.renderEditorBlocks();
        if (img && img.path) this.deleteMedia(img.path);
        if (img && img.audio && img.audio.path) this.deleteMedia(img.audio.path);
    }

    // ---- Audio attaché à un texte / une image (lu pendant l'affichage) ----

    audioControlHtml(blockId, audio, imageIndex) {
        if (audio && audio.url) {
            return `<div class="block-audio">
                <audio src="${audio.url}" controls preload="none"></audio>
                <button class="audio-remove" title="Retirer l'audio" onclick="skillsTracker.removeBlockAudio('${blockId}', ${imageIndex})">×</button>
            </div>`;
        }
        return `<label class="block-audio-add">🎵 Ajouter un audio
            <input type="file" accept="audio/*" style="display:none" onchange="skillsTracker.handleBlockAudioUpload('${blockId}', this, ${imageIndex})">
        </label>`;
    }

    async handleBlockAudioUpload(blockId, input, imageIndex) {
        const file = (input.files || [])[0];
        input.value = '';
        if (!file) return;
        if (!file.type.startsWith('audio/')) { alert('Veuillez choisir un fichier audio.'); return; }
        const block = this.editorBlocks.find(b => b.id === blockId);
        if (!block) return;
        block._uploading = true;
        this.renderEditorBlocks();
        try {
            const media = await this.uploadMedia(file);
            if (imageIndex >= 0) {
                const img = block.data.images[imageIndex];
                if (img) { if (img.audio && img.audio.path) this.deleteMedia(img.audio.path); img.audio = media; }
            } else {
                if (block.data.audio && block.data.audio.path) this.deleteMedia(block.data.audio.path);
                block.data.audio = media;
            }
        } catch (e) {
            console.error('Audio upload error:', e);
            alert('Erreur lors du téléversement de l\'audio: ' + e.message);
        } finally {
            block._uploading = false;
            this.renderEditorBlocks();
        }
    }

    removeBlockAudio(blockId, imageIndex) {
        const block = this.editorBlocks.find(b => b.id === blockId);
        if (!block) return;
        let removed = null;
        if (imageIndex >= 0) {
            const img = block.data.images[imageIndex];
            if (img) { removed = img.audio; img.audio = null; }
        } else {
            removed = block.data.audio;
            block.data.audio = null;
        }
        this.renderEditorBlocks();
        if (removed && removed.path) this.deleteMedia(removed.path);
    }

    async handleVideoUpload(blockId, input) {
        const file = (input.files || [])[0];
        input.value = '';
        if (!file) return;
        if (!file.type.startsWith('video/')) {
            alert('Veuillez choisir un fichier vidéo.');
            return;
        }
        const block = this.editorBlocks.find(b => b.id === blockId);
        if (!block) return;
        block._uploading = true;
        this.renderEditorBlocks();
        try {
            const media = await this.uploadMedia(file);
            block.data = { url: media.url, path: media.path, mime: file.type };
        } catch (e) {
            console.error('Video upload error:', e);
            alert('Erreur lors du téléversement de la vidéo: ' + e.message);
        } finally {
            block._uploading = false;
            this.renderEditorBlocks();
        }
    }

    removeVideoBlock(blockId) {
        const block = this.editorBlocks.find(b => b.id === blockId);
        if (!block) return;
        const oldPath = block.data.path;
        block.data = { url: '', path: '', mime: '' };
        this.renderEditorBlocks();
        if (oldPath) this.deleteMedia(oldPath);
    }

    // ---- Bloc whiteboard : édition plein écran (réutilise Excalidraw) ----

    openBlockWhiteboard(blockId) {
        const block = this.editorBlocks.find(b => b.id === blockId);
        if (!block) return;
        this.activeWhiteboardBlockId = blockId;
        this.tempMapData = null;
        this.viewExcalidrawAPI = null;

        const modal = this.viewSharedMapModal;
        modal.style.zIndex = '4000';
        modal.style.display = 'flex';
        document.getElementById('viewMapTitle').textContent = 'Tableau blanc';
        document.getElementById('viewMapOwner').textContent = 'Bloc de votre Story';
        const readOnlyBadge = document.getElementById('viewMapReadOnly');
        if (readOnlyBadge) readOnlyBadge.style.display = 'none';

        const header = document.querySelector('#viewSharedMapModal .whiteboard-header .whiteboard-actions');
        header.innerHTML = '';
        const saveBtn = document.createElement('button');
        saveBtn.className = 'save-whiteboard-btn';
        saveBtn.innerHTML = `${icon('whiteboard__save')} Enregistrer le tableau`;
        saveBtn.onclick = () => this.saveBlockWhiteboard();
        const closeBtn = document.createElement('button');
        closeBtn.className = 'close-btn';
        closeBtn.textContent = '×';
        closeBtn.onclick = () => this.closeBlockWhiteboard();
        header.appendChild(saveBtn);
        header.appendChild(closeBtn);

        const hasData = block.data && Array.isArray(block.data.elements) && block.data.elements.length;
        this.initializeMapExcalidraw(hasData ? block.data : null, false);
    }

    async saveBlockWhiteboard() {
        const block = this.editorBlocks.find(b => b.id === this.activeWhiteboardBlockId);
        if (!block) { this.closeBlockWhiteboard(); return; }

        let dataToSave = this.tempMapData;
        if (!dataToSave && this.viewExcalidrawAPI) {
            dataToSave = {
                elements: this.viewExcalidrawAPI.getSceneElements(),
                appState: this.viewExcalidrawAPI.getAppState(),
                files: this.viewExcalidrawAPI.getFiles()
            };
        }
        if (!dataToSave) dataToSave = { elements: [], appState: {}, files: {} };

        const cleanData = {
            elements: Array.isArray(dataToSave.elements) ? dataToSave.elements : [],
            appState: {
                viewBackgroundColor: dataToSave.appState?.viewBackgroundColor || '#ffffff',
                gridSize: dataToSave.appState?.gridSize || null
            },
            files: dataToSave.files || {}
        };
        cleanData.preview = await this.generateWhiteboardPreview(cleanData);

        block.data = cleanData;
        this.closeBlockWhiteboard();
        this.renderEditorBlocks();
    }

    closeBlockWhiteboard() {
        const modal = this.viewSharedMapModal;
        modal.style.display = 'none';
        modal.style.zIndex = '';
        document.getElementById('viewExcalidrawContainer').innerHTML = '';
        this.viewExcalidrawAPI = null;
        this.tempMapData = null;
        this.activeWhiteboardBlockId = null;
    }

    async generateWhiteboardPreview(data) {
        try {
            const lib = window.ExcalidrawLib;
            if (!lib || typeof lib.exportToBlob !== 'function') return null;
            if (!Array.isArray(data.elements) || data.elements.length === 0) return null;
            const blob = await lib.exportToBlob({
                elements: data.elements,
                files: data.files || {},
                appState: { exportBackground: true, viewBackgroundColor: '#ffffff' },
                mimeType: 'image/png',
                quality: 0.85,
                getDimensions: (w, h) => {
                    const scale = Math.min(1, 1200 / Math.max(w, 1));
                    return { width: w * scale, height: h * scale, scale };
                }
            });
            return await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = () => resolve(null);
                reader.readAsDataURL(blob);
            });
        } catch (e) {
            console.warn('Aperçu du tableau indisponible:', e);
            return null;
        }
    }

    // ---- Publication ----

    async saveThought() {
        if (!this.editorMeta) return;
        if (!this.editorBlocks.length) {
            alert('Ajoutez au moins un bloc avant de publier.');
            return;
        }
        if (this.editorBlocks.some(b => b._uploading)) {
            alert('Un téléversement est en cours, veuillez patienter.');
            return;
        }

        const hasContent = this.editorBlocks.some(b => {
            if (b.type === 'text') return (b.data.text || '').trim().length;
            if (b.type === 'whiteboard') return Array.isArray(b.data.elements) && b.data.elements.length;
            if (b.type === 'carousel') return (b.data.images || []).length;
            if (b.type === 'video') return !!b.data.url;
            return false;
        });
        if (!hasContent) {
            alert('Vos blocs sont vides. Ajoutez du contenu avant de publier.');
            return;
        }

        // Retirer les flags transitoires (_uploading) avant sauvegarde
        const blocks = this.editorBlocks.map(b => ({ id: b.id, type: b.type, data: b.data }));

        const payload = {
            title: this.editorMeta.title,
            description: this.editorMeta.description,
            is_public: this.editorMeta.isPublic,
            blocks: blocks,
            updated_at: new Date().toISOString()
        };

        try {
            if (this.editorThoughtId) {
                const { error } = await supabaseClient
                    .from('shared_maps')
                    .update(payload)
                    .eq('id', this.editorThoughtId);
                if (error) throw error;
            } else {
                payload.owner_id = this.user.id;
                const { error } = await supabaseClient
                    .from('shared_maps')
                    .insert([payload]);
                if (error) throw error;
            }

            this.thoughtEditorModal.style.display = 'none';
            this.editorBlocks = [];
            this.editorMeta = null;
            this.editorThoughtId = null;
            alert('✅ Story publiée !');
            this.switchMainSpace('public');
            this.switchMapsTab('my-maps');
        } catch (e) {
            console.error('Error saving thought:', e);
            alert('Erreur lors de la publication: ' + e.message);
        }
    }

    // ---- Lecture du mur ----

    openThoughtViewer(thought, isOwner) {
        const blocks = Array.isArray(thought.blocks) ? thought.blocks : [];
        // Le titre s'affiche en gras en tête de l'histoire (pas dans la barre du modal)
        const titleWrap = document.querySelector('#thoughtViewerModal .thought-title-wrap');
        if (titleWrap) titleWrap.style.display = 'none';
        document.getElementById('thoughtViewerOwner').textContent = isOwner ? 'Votre Story' : 'Story';

        const actions = document.getElementById('thoughtViewerActions');
        actions.innerHTML = '';

        const watchBtn = document.createElement('button');
        watchBtn.className = 'save-whiteboard-btn watch-story-btn';
        watchBtn.innerHTML = '▶ Regarder';
        watchBtn.onclick = () => this.openStoryPlayer(thought);
        actions.appendChild(watchBtn);

        const downloadBtn = document.createElement('button');
        downloadBtn.className = 'save-whiteboard-btn';
        downloadBtn.innerHTML = '⬇ Télécharger la vidéo';
        downloadBtn.onclick = () => this.exportStoryVideo(thought);
        actions.appendChild(downloadBtn);

        if (thought.is_public) {
            const shareBtn = document.createElement('button');
            shareBtn.className = 'save-whiteboard-btn share-thought-btn';
            shareBtn.innerHTML = `${icon('thoughts-card__share-link')} Partager`;
            shareBtn.onclick = () => this.shareMapLink(thought.id);
            actions.appendChild(shareBtn);
        }
        if (isOwner) {
            const editBtn = document.createElement('button');
            editBtn.className = 'save-whiteboard-btn';
            editBtn.innerHTML = `${icon('thoughts-card__edit')} Modifier`;
            editBtn.onclick = () => { this.closeThoughtViewer(); this.editMap(thought.id); };
            actions.appendChild(editBtn);
        }
        if (!this.user) {
            const loginBtn = document.createElement('button');
            loginBtn.className = 'save-whiteboard-btn';
            loginBtn.innerHTML = `${icon('auth__login')} Se connecter`;
            loginBtn.onclick = () => { this.closeThoughtViewer(); this.showAuth(); };
            actions.appendChild(loginBtn);
        }
        const closeBtn = document.createElement('button');
        closeBtn.className = 'close-btn';
        closeBtn.textContent = '×';
        closeBtn.onclick = () => this.closeThoughtViewer();
        actions.appendChild(closeBtn);

        const head = `<div class="story-head"><h1 class="story-title">${this.escapeHtml(thought.title || 'Story')}</h1><p class="story-owner">${isOwner ? 'Votre Story' : 'Story'}</p></div>`;
        const container = document.getElementById('thoughtViewerBlocks');
        container.innerHTML = head + (blocks.length
            ? blocks.map(b => this.viewerBlockHtml(b)).join('')
            : '<div class="blocks-empty"><p>Cette story est vide.</p></div>');
        this.thoughtViewerModal.style.display = 'flex';
    }

    closeThoughtViewer() {
        this.thoughtViewerModal.style.display = 'none';
        document.getElementById('thoughtViewerBlocks').innerHTML = '';
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    viewerBlockHtml(block) {
        if (block.type === 'text') {
            const safe = this.escapeHtml(block.data.text || '').replace(/\n/g, '<br>');
            if (!safe.trim()) return '';
            return `<div class="view-block view-text">${safe}</div>`;
        }
        if (block.type === 'whiteboard') {
            if (block.data.preview) {
                return `<div class="view-block view-wb"><img src="${block.data.preview}" alt="Tableau blanc"></div>`;
            }
            return '';
        }
        if (block.type === 'carousel') {
            const imgs = block.data.images || [];
            if (!imgs.length) return '';
            const slides = imgs.map(img => `<div class="carousel-slide"><img src="${img.url}" alt=""></div>`).join('');
            const arrows = imgs.length > 1 ? `
                <button class="carousel-arrow prev" onclick="skillsTracker.carouselScroll(this, -1)">‹</button>
                <button class="carousel-arrow next" onclick="skillsTracker.carouselScroll(this, 1)">›</button>` : '';
            return `<div class="view-block view-carousel"><div class="carousel-track">${slides}</div>${arrows}</div>`;
        }
        if (block.type === 'video') {
            if (!block.data.url) return '';
            return `<div class="view-block view-video"><video src="${block.data.url}" controls playsinline></video></div>`;
        }
        return '';
    }

    carouselScroll(btn, dir) {
        const track = btn.closest('.view-carousel').querySelector('.carousel-track');
        track.scrollBy({ left: dir * track.clientWidth, behavior: 'smooth' });
    }

    // ===== LECTEUR "VIDÉO CONSOLIDÉE" =====

    // Construit la liste ordonnée de scènes à partir des blocs
    buildPlayerScenes(thought) {
        const scenes = [];
        (thought.blocks || []).forEach(b => {
            if (b.type === 'text' && (b.data.text || '').trim()) {
                scenes.push({ kind: 'text', text: b.data.text, audio: b.data.audio ? b.data.audio.url : null });
            } else if (b.type === 'whiteboard' && b.data.preview) {
                scenes.push({ kind: 'image', url: b.data.preview, audio: b.data.audio ? b.data.audio.url : null });
            } else if (b.type === 'carousel') {
                (b.data.images || []).forEach(img => scenes.push({ kind: 'image', url: img.url, audio: img.audio ? img.audio.url : null }));
            } else if (b.type === 'video' && b.data.url) {
                scenes.push({ kind: 'video', url: b.data.url });
            }
        });
        return scenes;
    }

    openStoryPlayer(thought) {
        this.playerScenes = this.buildPlayerScenes(thought);
        if (!this.playerScenes.length) {
            alert('Cette story n\'a pas de contenu à lire.');
            return;
        }
        this.playerIndex = 0;
        this.playerPaused = false;
        const btn = document.getElementById('playerPlayPause');
        if (btn) btn.textContent = '⏸';
        document.getElementById('storyPlayerModal').style.display = 'flex';
        this.playScene(0);
    }

    closeStoryPlayer() {
        this.clearPlayerTimer();
        this.playerToken++; // invalide toute avance en attente
        this.stopPlayerAudio();
        const v = document.querySelector('#playerStage video');
        if (v) { try { v.pause(); } catch (e) {} }
        document.getElementById('storyPlayerModal').style.display = 'none';
        const frame = document.getElementById('playerFrame');
        if (frame) frame.innerHTML = '';
        this.playerPaused = false;
    }

    clearPlayerTimer() {
        if (this.playerTimer) { clearTimeout(this.playerTimer); this.playerTimer = null; }
    }

    stopPlayerAudio() {
        if (this.playerAudio) {
            try { this.playerAudio.pause(); } catch (e) {}
            this.playerAudio.onended = null;
            this.playerAudio.onerror = null;
            this.playerAudio = null;
        }
    }

    playScene(index) {
        this.clearPlayerTimer();
        this.stopPlayerAudio();

        if (index >= this.playerScenes.length) { this.closeStoryPlayer(); return; }
        if (index < 0) index = 0;
        this.playerIndex = index;
        const token = ++this.playerToken;
        const scene = this.playerScenes[index];

        this.renderScene(scene);
        this.updatePlayerProgress();

        if (this.playerPaused) return; // attend la reprise
        this.runScene(scene, token);
    }

    runScene(scene, token) {
        const advance = () => {
            if (token === this.playerToken && !this.playerPaused) {
                this.playScene(this.playerIndex + 1);
            }
        };

        if (scene.kind === 'video') {
            const v = document.querySelector('#playerStage video');
            if (!v) { this.playerTimer = setTimeout(advance, 3000); return; }
            v.onended = advance;
            v.onerror = () => { this.playerTimer = setTimeout(advance, 800); };
            const p = v.play();
            if (p && p.catch) p.catch(() => { this.playerTimer = setTimeout(advance, 3000); });
            return;
        }

        // Titre / Texte / Image : si un audio est attaché, on le joue et on avance à la fin ;
        // sinon on affiche pendant une durée par défaut.
        const defaultMs = scene.kind === 'title' ? 3000 : (scene.kind === 'text' ? 5000 : 3800);
        if (scene.audio) {
            this.stopPlayerAudio();
            const a = new Audio(scene.audio);
            this.playerAudio = a;
            a.onended = advance;
            a.onerror = () => { this.playerTimer = setTimeout(advance, defaultMs); };
            const p = a.play();
            if (p && p.catch) p.catch(() => { this.playerTimer = setTimeout(advance, defaultMs); });
        } else {
            this.playerTimer = setTimeout(advance, defaultMs);
        }
    }

    playerNext() { this.playScene(this.playerIndex + 1); }
    playerPrev() { this.playScene(this.playerIndex - 1); }

    togglePlayPause() {
        const btn = document.getElementById('playerPlayPause');
        const v = document.querySelector('#playerStage video');
        this.playerPaused = !this.playerPaused;

        if (this.playerPaused) {
            if (btn) btn.textContent = '▶';
            this.clearPlayerTimer();
            this.stopPlayerAudio();
            if (v) { try { v.pause(); } catch (e) {} }
        } else {
            if (btn) btn.textContent = '⏸';
            // Reprend la scène courante proprement
            this.runScene(this.playerScenes[this.playerIndex], ++this.playerToken);
        }
    }

    updatePlayerProgress() {
        const el = document.getElementById('playerProgress');
        if (el) el.textContent = `${this.playerIndex + 1} / ${this.playerScenes.length}`;
    }

    renderScene(scene) {
        const stage = document.getElementById('playerFrame');
        if (!stage) return;
        if (scene.kind === 'title') {
            stage.innerHTML = `<div class="player-title">${this.escapeHtml(scene.text)}</div>`;
        } else if (scene.kind === 'text') {
            stage.innerHTML = `<div class="player-text">${this.escapeHtml(scene.text).replace(/\n/g, '<br>')}</div>`;
        } else if (scene.kind === 'image') {
            stage.innerHTML = `<img class="player-image" src="${scene.url}" alt="">`;
        } else if (scene.kind === 'video') {
            stage.innerHTML = `<video class="player-video" src="${scene.url}" playsinline></video>`;
        }
    }

    // ===== EXPORT DE LA VIDÉO (téléchargement) =====
    // Rejoue les scènes dans un <canvas> 9:16 et enregistre image + son avec
    // MediaRecorder. L'enregistrement se fait en temps réel : il dure aussi
    // longtemps que la Story.

    pickRecorderMime() {
        const candidates = [
            'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
            'video/mp4',
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm'
        ];
        return candidates.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
    }

    loadExportImage(url) {
        return new Promise(resolve => {
            const img = new Image();
            if (!url.startsWith('data:')) img.crossOrigin = 'anonymous';
            const done = ok => { clearTimeout(t); resolve(ok ? img : null); };
            const t = setTimeout(() => done(false), 20000);
            img.onload = () => done(true);
            img.onerror = () => done(false);
            img.src = url;
        });
    }

    // Prépare un <audio>/<video> branché sur la piste son de l'enregistrement
    loadExportMedia(tag, url, audioCtx, audioDest) {
        return new Promise(resolve => {
            const el = document.createElement(tag);
            el.crossOrigin = 'anonymous';
            el.preload = 'auto';
            el.playsInline = true;
            const done = ok => {
                clearTimeout(t);
                el.oncanplay = el.onerror = null;
                resolve(ok ? el : null);
            };
            const t = setTimeout(() => done(false), 30000);
            el.oncanplay = () => done(true);
            el.onerror = () => done(false);
            el.src = url;
            try {
                audioCtx.createMediaElementSource(el).connect(audioDest);
            } catch (e) {
                console.warn('Audio routing failed:', e);
            }
            el.load();
        });
    }

    wrapCanvasText(ctx, text, maxWidth) {
        const lines = [];
        String(text).split('\n').forEach(par => {
            const words = par.split(/\s+/).filter(Boolean);
            if (!words.length) { lines.push(''); return; }
            let line = '';
            words.forEach(w => {
                const test = line ? line + ' ' + w : w;
                if (ctx.measureText(test).width > maxWidth && line) {
                    lines.push(line);
                    line = w;
                } else {
                    line = test;
                }
            });
            lines.push(line);
        });
        return lines;
    }

    drawExportText(ctx, W, H, text, isTitle) {
        const maxWidth = W * 0.84;
        let size = isTitle ? 72 : 50;
        const weight = isTitle ? 700 : 500;
        const lh = isTitle ? 1.2 : 1.5;
        const font = s => `${weight} ${s}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        let lines;
        // Réduit la police jusqu'à ce que le texte tienne dans le cadre
        for (;;) {
            ctx.font = font(size);
            lines = this.wrapCanvasText(ctx, text, maxWidth);
            if (lines.length * size * lh <= H * 0.86 || size <= 20) break;
            size -= 2;
        }
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const total = lines.length * size * lh;
        let y = (H - total) / 2 + (size * lh) / 2;
        lines.forEach(l => { ctx.fillText(l, W / 2, y); y += size * lh; });
    }

    drawExportContain(ctx, W, H, media, mw, mh) {
        if (!mw || !mh) return;
        const s = Math.min(W / mw, H / mh);
        const w = mw * s, h = mh * s;
        ctx.drawImage(media, (W - w) / 2, (H - h) / 2, w, h);
    }

    async exportStoryVideo(thought) {
        if (this._exporting) return;
        const scenes = this.buildPlayerScenes(thought);
        if (!scenes.length) { alert('Cette story n\'a pas de contenu à exporter.'); return; }
        const mime = this.pickRecorderMime();
        const canvas = document.createElement('canvas');
        if (!mime || !canvas.captureStream) {
            alert('Votre navigateur ne permet pas d\'exporter la vidéo. Essayez avec Chrome, Edge ou Safari récent.');
            return;
        }

        this._exporting = true;
        this._exportCancel = false;
        const overlay = document.getElementById('exportOverlay');
        const status = document.getElementById('exportStatus');
        const bar = document.getElementById('exportBar');
        const setStatus = (msg, pct) => {
            if (status) status.textContent = msg;
            if (bar && pct !== undefined) bar.style.width = Math.round(pct * 100) + '%';
        };
        overlay.style.display = 'flex';
        const heading = document.getElementById('exportHeading');
        if (heading) heading.textContent = 'Création de la vidéo';
        setStatus('Préparation des médias…', 0);

        const W = 720, H = 1280, FPS = 30;
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        const AC = window.AudioContext || window.webkitAudioContext;
        const audioCtx = new AC();
        const audioDest = audioCtx.createMediaStreamDestination();
        let drawTimer = null;
        let recorder = null;

        try {
            await audioCtx.resume();

            // Précharge toutes les images pour éviter des images noires
            const images = {};
            await Promise.all(scenes.filter(s => s.kind === 'image').map(async s => {
                images[s.url] = await this.loadExportImage(s.url);
            }));
            if (this._exportCancel) throw new Error('cancelled');

            // Boucle de dessin : la scène courante + un fondu d'entrée de 0,5 s
            let current = null;
            let sceneStart = 0;
            const draw = () => {
                ctx.globalAlpha = 1;
                ctx.fillStyle = '#000';
                ctx.fillRect(0, 0, W, H);
                if (!current) return;
                ctx.globalAlpha = Math.min(1, (performance.now() - sceneStart) / 500);
                if (current.kind === 'title' || current.kind === 'text') {
                    this.drawExportText(ctx, W, H, current.text, current.kind === 'title');
                } else if (current.kind === 'image' && current.img) {
                    this.drawExportContain(ctx, W, H, current.img, current.img.naturalWidth, current.img.naturalHeight);
                } else if (current.kind === 'video' && current.el) {
                    this.drawExportContain(ctx, W, H, current.el, current.el.videoWidth, current.el.videoHeight);
                }
            };
            draw();
            drawTimer = setInterval(draw, 1000 / FPS);

            const stream = canvas.captureStream(FPS);
            audioDest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
            const chunks = [];
            recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5000000 });
            recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
            const stopped = new Promise(r => { recorder.onstop = r; });
            recorder.start(1000);

            const wait = ms => new Promise(r => setTimeout(r, ms));
            // Attend la fin d'un média (ou une durée max), en surveillant l'annulation
            const playUntilEnd = (el, fallbackMs) => new Promise(resolve => {
                let finished = false;
                const finish = () => {
                    if (finished) return;
                    finished = true;
                    clearInterval(poll);
                    clearTimeout(guard);
                    try { el.pause(); } catch (e) {}
                    resolve();
                };
                const poll = setInterval(() => { if (this._exportCancel) finish(); }, 200);
                const limit = isFinite(el.duration) && el.duration > 0 ? el.duration * 1000 + 2000 : 10 * 60 * 1000;
                const guard = setTimeout(finish, limit);
                el.onended = finish;
                el.onerror = () => { wait(fallbackMs).then(finish); };
                const p = el.play();
                if (p && p.catch) p.catch(() => { wait(fallbackMs).then(finish); });
            });
            const waitCancellable = async ms => {
                const end = Date.now() + ms;
                while (Date.now() < end && !this._exportCancel) await wait(Math.min(200, end - Date.now()));
            };

            for (let i = 0; i < scenes.length && !this._exportCancel; i++) {
                const s = scenes[i];
                setStatus(`Enregistrement de la scène ${i + 1} / ${scenes.length}…`, i / scenes.length);
                const defaultMs = s.kind === 'title' ? 3000 : (s.kind === 'text' ? 5000 : 3800);

                if (s.kind === 'video') {
                    const el = await this.loadExportMedia('video', s.url, audioCtx, audioDest);
                    if (!el) continue; // vidéo illisible : on la saute
                    current = { kind: 'video', el };
                    sceneStart = performance.now();
                    await playUntilEnd(el, 1000);
                } else {
                    current = { ...s, img: s.kind === 'image' ? images[s.url] : null };
                    if (s.kind === 'image' && !current.img) continue; // image introuvable
                    const audioEl = s.audio ? await this.loadExportMedia('audio', s.audio, audioCtx, audioDest) : null;
                    sceneStart = performance.now();
                    if (audioEl) await playUntilEnd(audioEl, defaultMs);
                    else await waitCancellable(defaultMs);
                }
            }

            if (this._exportCancel) throw new Error('cancelled');
            setStatus('Finalisation du fichier…', 1);
            await wait(300);
            recorder.stop();
            await stopped;

            const type = mime.split(';')[0];
            const ext = type === 'video/mp4' ? 'mp4' : 'webm';
            const blob = new Blob(chunks, { type });
            const name = (thought.title || 'story')
                .normalize('NFD').replace(/[̀-ͯ]/g, '')
                .replace(/[^a-zA-Z0-9-_ ]/g, '').trim().replace(/\s+/g, '-') || 'story';
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `${name}.${ext}`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        } catch (e) {
            if (e.message !== 'cancelled') {
                console.error('Video export error:', e);
                alert('Erreur lors de l\'export de la vidéo: ' + e.message);
            }
            if (recorder && recorder.state !== 'inactive') {
                try { recorder.stop(); } catch (err) {}
            }
        } finally {
            clearInterval(drawTimer);
            try { audioCtx.close(); } catch (e) {}
            overlay.style.display = 'none';
            this._exporting = false;
            this._exportCancel = false;
        }
    }

    cancelStoryExport() {
        this._exportCancel = true;
    }

    // ===== IMPORT D'UN DOSSIER → STORY + VIDÉO =====
    // Format attendu (voir le message d'aide ci-dessous) :
    //   titre.txt (facultatif), 01.jpg + 01.txt, 02.png + 02.txt, …
    // Chaque texte est lu par la voix ElevenLabs (/api/tts) pendant que son image est affichée.

    importFormatHelp() {
        return 'Format attendu dans le dossier :\n' +
            '• titre.txt : le titre (facultatif)\n' +
            '• 01.jpg + 01.txt, 02.jpg + 02.txt… : une image et le texte lu par la voix\n' +
            '  (images .jpg, .png ou .webp ; un .txt sans image devient un écran texte)';
    }

    parseStoryFolder(files) {
        let title = '';
        let titleFile = null;
        const scenes = {};
        let folderName = '';
        files.forEach(f => {
            const name = f.name.trim();
            if (!folderName && f.webkitRelativePath && f.webkitRelativePath.includes('/')) {
                folderName = f.webkitRelativePath.split('/')[0];
            }
            if (/^(titre|title)\.txt$/i.test(name)) { titleFile = f; return; }
            let m = name.match(/^(\d+)\.(jpe?g|png|webp)$/i);
            if (m) { const n = parseInt(m[1], 10); (scenes[n] = scenes[n] || {}).image = f; return; }
            m = name.match(/^(\d+)\.txt$/i);
            if (m) { const n = parseInt(m[1], 10); (scenes[n] = scenes[n] || {}).text = f; }
        });
        const list = Object.keys(scenes).map(Number).sort((a, b) => a - b)
            .map(n => ({ num: n, ...scenes[n] }));
        return { titleFile, folderName, scenes: list, title };
    }

    async generateSpeech(text, token) {
        const r = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ text })
        });
        if (!r.ok) {
            let msg = `HTTP ${r.status}`;
            try { const j = await r.json(); if (j.error) msg = j.error; } catch (e) {}
            throw new Error(msg);
        }
        const blob = await r.blob();
        if (!blob.size) throw new Error('Audio vide reçu.');
        return blob;
    }

    async importStoryFolder(input) {
        const files = Array.from(input.files || []);
        input.value = '';
        if (!files.length) return;
        if (!this.user) { alert('Vous devez être connecté.'); return; }
        if (this._exporting || this._importing) return;

        const parsed = this.parseStoryFolder(files);
        if (!parsed.scenes.length) {
            alert('Aucune scène trouvée.\n\n' + this.importFormatHelp());
            return;
        }

        // Lit les textes tout de suite pour pouvoir les vérifier avant de dépenser des crédits
        let title = parsed.folderName || 'Story';
        try {
            if (parsed.titleFile) title = (await parsed.titleFile.text()).trim().split('\n')[0] || title;
            for (const s of parsed.scenes) {
                s.textContent = s.text ? (await s.text.text()).trim() : '';
            }
        } catch (e) {
            alert('Impossible de lire les fichiers texte: ' + e.message);
            return;
        }
        const tooLong = parsed.scenes.find(s => s.textContent.length > 2500);
        if (tooLong) {
            alert(`Le texte ${String(tooLong.num).padStart(2, '0')}.txt est trop long (${tooLong.textContent.length} caractères, maximum 2500).`);
            return;
        }
        const usable = parsed.scenes.filter(s => s.image || s.textContent);
        if (!usable.length) {
            alert('Les fichiers texte sont vides et il n\'y a pas d\'image.\n\n' + this.importFormatHelp());
            return;
        }
        const voices = usable.filter(s => s.textContent).length;
        const chars = usable.reduce((n, s) => n + s.textContent.length, 0);
        const noText = usable.filter(s => s.image && !s.textContent).map(s => String(s.num).padStart(2, '0'));
        let summary = `Story « ${title} »\n${usable.length} scène(s), ${voices} voix à générer (${chars} caractères ElevenLabs).`;
        if (noText.length) summary += `\n\nSans texte (image affichée sans voix) : ${noText.join(', ')}`;
        if (!confirm(summary + '\n\nCréer la Story et la vidéo ?')) return;

        const { data: sess } = await supabaseClient.auth.getSession();
        const token = sess && sess.session && sess.session.access_token;
        if (!token) { alert('Session expirée, reconnectez-vous.'); return; }

        this._importing = true;
        this._exportCancel = false;
        const overlay = document.getElementById('exportOverlay');
        const status = document.getElementById('exportStatus');
        const bar = document.getElementById('exportBar');
        const heading = document.getElementById('exportHeading');
        if (heading) heading.textContent = 'Import de la Story';
        const setStatus = (msg, pct) => {
            if (status) status.textContent = msg;
            if (bar) bar.style.width = Math.round(pct * 100) + '%';
        };
        overlay.style.display = 'flex';

        const uploaded = [];
        let saved = null;
        try {
            const blocks = [];
            for (let i = 0; i < usable.length; i++) {
                if (this._exportCancel) throw new Error('cancelled');
                const s = usable[i];
                const label = String(s.num).padStart(2, '0');

                let audio = null;
                if (s.textContent) {
                    setStatus(`Voix de la scène ${label} (${i + 1} / ${usable.length})…`, i / usable.length);
                    const blob = await this.generateSpeech(s.textContent, token)
                        .catch(e => { throw new Error(`voix de la scène ${label} : ${e.message}`); });
                    if (this._exportCancel) throw new Error('cancelled');
                    audio = await this.uploadMedia(new File([blob], `voix-${label}.mp3`, { type: 'audio/mpeg' }));
                    uploaded.push(audio.path);
                }

                if (s.image) {
                    setStatus(`Envoi de l'image ${label} (${i + 1} / ${usable.length})…`, (i + 0.5) / usable.length);
                    const media = await this.uploadMedia(s.image);
                    uploaded.push(media.path);
                    blocks.push({ id: this.genBlockId(), type: 'carousel', data: { images: [{ url: media.url, path: media.path, audio }] } });
                } else {
                    blocks.push({ id: this.genBlockId(), type: 'text', data: { text: s.textContent, audio } });
                }
            }

            if (this._exportCancel) throw new Error('cancelled');
            setStatus('Enregistrement de la Story…', 1);
            const { data, error } = await supabaseClient
                .from('shared_maps')
                .insert([{ title, description: '', is_public: false, blocks, owner_id: this.user.id }])
                .select()
                .single();
            if (error) throw error;
            saved = data;
        } catch (e) {
            // Nettoie les fichiers déjà envoyés si la Story n'a pas été créée
            if (uploaded.length) {
                supabaseClient.storage.from('thought-media').remove(uploaded).catch(() => {});
            }
            if (e.message !== 'cancelled') {
                console.error('Story import error:', e);
                alert('Erreur lors de l\'import : ' + e.message);
            }
        } finally {
            overlay.style.display = 'none';
            this._importing = false;
            this._exportCancel = false;
        }

        if (!saved) return;
        this.switchMainSpace('public');
        this.switchMapsTab('my-maps');
        // La Story est créée (privée) : on enchaîne sur la vidéo
        await this.exportStoryVideo(saved);
    }

    // ===== ASSISTANT IA (CHAT) =====
    // Conversationnel uniquement : n'agit jamais sur l'histoire.

    toggleChat() {
        const panel = document.getElementById('editorChatPanel');
        if (!panel) return;
        const open = panel.style.display !== 'flex';
        panel.style.display = open ? 'flex' : 'none';
        const container = document.querySelector('#thoughtEditorModal .thought-container');
        if (container) container.classList.toggle('chat-open', open);
        if (open) {
            this.renderChatMessages();
            setTimeout(() => { const i = document.getElementById('chatInput'); if (i) i.focus(); }, 50);
        }
    }

    renderChatMessages() {
        const box = document.getElementById('chatMessages');
        if (!box) return;
        if (!this.chatMessages.length && !this._chatLoading) {
            box.innerHTML = `<div class="chat-empty">Salut ! Je peux t'aider à développer ton histoire : idées, structure, ordre des blocs, formulations… Pose-moi une question.</div>`;
            return;
        }
        let html = this.chatMessages.map(m => `
            <div class="chat-msg chat-${m.role}">
                <div class="chat-bubble">${this.escapeHtml(m.content).replace(/\n/g, '<br>')}</div>
            </div>`).join('');
        if (this._chatLoading) {
            html += `<div class="chat-msg chat-assistant"><div class="chat-bubble chat-typing">…</div></div>`;
        }
        box.innerHTML = html;
        box.scrollTop = box.scrollHeight;
    }

    buildStoryContext() {
        return {
            title: (this.editorMeta && this.editorMeta.title) || '',
            blocks: (this.editorBlocks || []).map(b => {
                if (b.type === 'text') return { type: 'text', text: b.data.text || '' };
                if (b.type === 'carousel') return { type: 'carousel', count: (b.data.images || []).length };
                if (b.type === 'whiteboard') return { type: 'whiteboard' };
                if (b.type === 'video') return { type: 'video' };
                return { type: b.type };
            })
        };
    }

    async sendChatMessage() {
        const input = document.getElementById('chatInput');
        if (!input) return;
        const text = (input.value || '').trim();
        if (!text || this._chatLoading) return;

        input.value = '';
        this.chatMessages.push({ role: 'user', content: text });
        this._chatLoading = true;
        this.renderChatMessages();

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: this.chatMessages,
                    story: this.buildStoryContext()
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
            this.chatMessages.push({ role: 'assistant', content: data.reply || '(réponse vide)' });
        } catch (e) {
            this.chatMessages.push({
                role: 'assistant',
                content: '⚠️ Erreur: ' + e.message + '\n(En local, /api/chat nécessite « vercel dev » ; en prod, vérifie la variable MISTRAL_API_KEY dans Vercel.)'
            });
        } finally {
            this._chatLoading = false;
            this.renderChatMessages();
        }
    }

    // ===== HYPPOPROOF FUNCTIONS =====

    openAddHypothesisModal() {
        this.hypothesisInput.value = '';
        this.addHypothesisModal.style.display = 'flex';
        setTimeout(() => this.hypothesisInput.focus(), 50);
    }

    closeAddHypothesisModal() {
        this.addHypothesisModal.style.display = 'none';
    }

    async saveHypothesis() {
        const content = this.hypothesisInput.value.trim();
        if (!content) {
            alert('Veuillez énoncer votre hypothèse');
            return;
        }

        try {
            const { error } = await supabaseClient
                .from('hypotheses')
                .insert([{ content, owner_id: this.user.id }]);

            if (error) throw error;

            this.closeAddHypothesisModal();
            this.loadHypotheses();
        } catch (error) {
            console.error('Error saving hypothesis:', error);
            alert('Erreur lors de la création de l\'hypothèse: ' + error.message);
        }
    }

    async loadHypotheses() {
        try {
            const { data, error } = await supabaseClient
                .from('hypotheses')
                .select('*, proofs(count)')
                .order('created_at', { ascending: false });

            if (error) throw error;

            this.hypotheses = data || [];
            this.renderHypotheses();
        } catch (error) {
            console.error('Error loading hypotheses:', error);
            alert('Erreur lors du chargement des hypothèses');
        }
    }

    renderHypotheses() {
        const container = this.hypothesesContainer;
        if (!container) return;

        if (!this.hypotheses || this.hypotheses.length === 0) {
            container.innerHTML = `
                <div class="empty-maps-message">
                    <h3>Aucune hypothèse pour le moment</h3>
                    <p>Soyez le premier à poser une hypothèse !</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.hypotheses.map(hyp => {
            const count = (hyp.proofs && hyp.proofs[0] && hyp.proofs[0].count) || 0;
            const isOwner = hyp.owner_id === this.user.id;
            return `
            <div class="hypothesis-card" id="hypothesis-${hyp.id}">
                <div class="hypothesis-main" onclick="skillsTracker.toggleHypothesisProofs(${hyp.id})">
                    <div class="hypothesis-content">
                        <span class="hypothesis-icon">${icon('hyppoproof-card__hypothesis')}</span>
                        <p class="hypothesis-text">${this.escapeHtml(hyp.content)}</p>
                    </div>
                    <div class="hypothesis-meta">
                        <span class="proof-count">${icon('hyppoproof-card__proof-count')} ${count}</span>
                        ${isOwner ? `<button class="hypothesis-delete" onclick="event.stopPropagation(); skillsTracker.deleteHypothesis(${hyp.id})" title="Supprimer">${icon('hyppoproof-card__delete-hypothesis')}</button>` : ''}
                        <span class="expand-chevron">▾</span>
                    </div>
                </div>
                <div class="proofs-panel" id="proofs-panel-${hyp.id}" style="display: none;">
                    <div class="proofs-header">Preuves</div>
                    <div class="proofs-list" id="proofs-list-${hyp.id}">
                        <div class="proofs-empty">Chargement...</div>
                    </div>
                    <div class="add-proof">
                        <textarea class="proof-input" id="proof-input-${hyp.id}" placeholder="Apportez une preuve..." maxlength="500" rows="2"></textarea>
                        <button class="add-proof-btn" onclick="skillsTracker.addProof(${hyp.id})">Ajouter une preuve</button>
                    </div>
                </div>
            </div>
        `;
        }).join('');
    }

    toggleHypothesisProofs(id) {
        const panel = document.getElementById(`proofs-panel-${id}`);
        const card = document.getElementById(`hypothesis-${id}`);
        if (!panel || !card) return;

        const isOpen = panel.style.display !== 'none';
        if (isOpen) {
            panel.style.display = 'none';
            card.classList.remove('expanded');
        } else {
            panel.style.display = 'block';
            card.classList.add('expanded');
            this.loadProofs(id);
        }
    }

    async loadProofs(hypothesisId) {
        const list = document.getElementById(`proofs-list-${hypothesisId}`);
        try {
            const { data, error } = await supabaseClient
                .from('proofs')
                .select('*')
                .eq('hypothesis_id', hypothesisId)
                .order('created_at', { ascending: true });

            if (error) throw error;

            this.renderProofs(hypothesisId, data || []);
        } catch (error) {
            console.error('Error loading proofs:', error);
            if (list) list.innerHTML = `<div class="proofs-empty">Erreur de chargement des preuves</div>`;
        }
    }

    renderProofs(hypothesisId, proofs) {
        const list = document.getElementById(`proofs-list-${hypothesisId}`);
        if (!list) return;

        if (proofs.length === 0) {
            list.innerHTML = `<div class="proofs-empty">Aucune preuve pour l'instant. Apportez la première !</div>`;
            return;
        }

        list.innerHTML = proofs.map(proof => {
            const isAuthor = proof.author_id === this.user.id;
            return `
            <div class="proof-item">
                <p class="proof-text">${this.escapeHtml(proof.content)}</p>
                <div class="proof-item-footer">
                    <span class="proof-date">${icon('hyppoproof-proof__date')} ${new Date(proof.created_at).toLocaleDateString()}</span>
                    ${isAuthor ? `<button class="proof-delete" onclick="skillsTracker.deleteProof(${proof.id}, ${hypothesisId})" title="Supprimer">${icon('hyppoproof-proof__delete-proof')}</button>` : ''}
                </div>
            </div>
        `;
        }).join('');
    }

    async addProof(hypothesisId) {
        const input = document.getElementById(`proof-input-${hypothesisId}`);
        if (!input) return;
        const content = input.value.trim();
        if (!content) {
            alert('Veuillez écrire votre preuve');
            return;
        }

        try {
            const { error } = await supabaseClient
                .from('proofs')
                .insert([{ hypothesis_id: hypothesisId, content, author_id: this.user.id }]);

            if (error) throw error;

            input.value = '';
            await this.loadProofs(hypothesisId);
            this.updateProofCount(hypothesisId);
        } catch (error) {
            console.error('Error adding proof:', error);
            alert('Erreur lors de l\'ajout de la preuve: ' + error.message);
        }
    }

    updateProofCount(hypothesisId) {
        const list = document.getElementById(`proofs-list-${hypothesisId}`);
        const card = document.getElementById(`hypothesis-${hypothesisId}`);
        if (!list || !card) return;
        const count = list.querySelectorAll('.proof-item').length;
        const badge = card.querySelector('.proof-count');
        if (badge) badge.innerHTML = `${icon('hyppoproof-card__proof-count')} ${count}`;
    }

    async deleteHypothesis(id) {
        if (!confirm('Supprimer cette hypothèse et toutes ses preuves ?')) return;
        try {
            const { error } = await supabaseClient
                .from('hypotheses')
                .delete()
                .eq('id', id);

            if (error) throw error;

            this.loadHypotheses();
        } catch (error) {
            console.error('Error deleting hypothesis:', error);
            alert('Erreur lors de la suppression: ' + error.message);
        }
    }

    async deleteProof(proofId, hypothesisId) {
        if (!confirm('Supprimer cette preuve ?')) return;
        try {
            const { error } = await supabaseClient
                .from('proofs')
                .delete()
                .eq('id', proofId);

            if (error) throw error;

            await this.loadProofs(hypothesisId);
            this.updateProofCount(hypothesisId);
        } catch (error) {
            console.error('Error deleting proof:', error);
            alert('Erreur lors de la suppression: ' + error.message);
        }
    }

    // ===== DEMYSTIFY (arbre de questions) =====

    async loadDemystify() {
        try {
            const { data, error } = await supabaseClient
                .from('demystify')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            this.demystifyItems = data || [];
            this.renderDemystifyList();
        } catch (e) {
            console.error('Error loading demystify:', e);
            alert('Erreur lors du chargement des questions');
        }
    }

    countNodes(node) {
        if (!node) return 0;
        let n = 1;
        (node.children || []).forEach(c => { n += this.countNodes(c); });
        return n;
    }

    renderDemystifyList() {
        const c = this.demystifyContainer;
        if (!c) return;
        if (!this.demystifyItems.length) {
            c.innerHTML = `<div class="empty-maps-message">
                <h3>Aucune question pour le moment</h3>
                <p>Posez une grande question à démystifier !</p>
            </div>`;
            return;
        }
        c.innerHTML = this.demystifyItems.map(item => {
            const isOwner = this.user && item.owner_id === this.user.id;
            const count = Math.max(0, this.countNodes(item.tree) - 1);
            return `<div class="demystify-card" onclick="skillsTracker.openDemystify(${item.id})">
                <div class="demystify-card-head">
                    <h3 class="demystify-card-title">❓ ${this.escapeHtml(item.title)}</h3>
                    ${isOwner ? `<button class="map-action-btn" onclick="event.stopPropagation(); skillsTracker.deleteDemystify(${item.id})" title="Supprimer">${icon('thoughts-card__delete')}</button>` : ''}
                </div>
                <div class="demystify-card-footer">
                    <span>${isOwner ? 'Votre arbre' : 'Arbre'}</span>
                    <span class="map-stat">${count} sous-question${count > 1 ? 's' : ''}</span>
                </div>
            </div>`;
        }).join('');
    }

    openNewDemystify() {
        const q = (window.prompt('Quelle grande question veux-tu démystifier ?') || '').trim();
        if (!q) return;
        this.createDemystify(q);
    }

    // Convertit un nœud (ancien format {question,answer,children} ou nouveau {type,text,children})
    // vers le format typé : { id, type:'question'|'answer', text, children:[] }
    normalizeNode(node) {
        if (!node) return { id: this.genBlockId(), type: 'question', text: '', children: [] };
        if (node.type === 'question' || node.type === 'answer') {
            return {
                id: node.id || this.genBlockId(),
                type: node.type,
                text: node.text || '',
                children: (node.children || []).map(c => this.normalizeNode(c))
            };
        }
        // Ancien format : question + réponse unique + sous-questions
        const q = { id: node.id || this.genBlockId(), type: 'question', text: node.question || '', children: [] };
        if (node.answer) {
            q.children.push({ id: this.genBlockId(), type: 'answer', text: node.answer, children: [] });
        }
        (node.children || []).forEach(c => q.children.push(this.normalizeNode(c)));
        return q;
    }

    async createDemystify(question) {
        const tree = { id: this.genBlockId(), type: 'question', text: question, children: [] };
        try {
            const { data, error } = await supabaseClient
                .from('demystify')
                .insert([{ title: question, tree, owner_id: this.user.id }])
                .select()
                .single();
            if (error) throw error;
            this.currentDemystify = data;
            this.demystifyEditable = true;
            this.openDemystifyModal();
            this.loadDemystify();
        } catch (e) {
            console.error('Error creating demystify:', e);
            alert('Erreur lors de la création: ' + e.message);
        }
    }

    async openDemystify(id) {
        try {
            const { data, error } = await supabaseClient
                .from('demystify')
                .select('*')
                .eq('id', id)
                .single();
            if (error) throw error;
            data.tree = this.normalizeNode(data.tree);
            this.currentDemystify = data;
            this.demystifyEditable = this.user && data.owner_id === this.user.id;
            this.openDemystifyModal();
        } catch (e) {
            console.error('Error opening demystify:', e);
            alert('Erreur lors du chargement de la question');
        }
    }

    openDemystifyModal() {
        this.selectedDemystifyId = null;
        document.getElementById('demystifyTitle').textContent = 'Demystify';
        document.getElementById('demystifyOwner').textContent = this.demystifyEditable
            ? 'Votre arbre — cliquez un élément pour agir dessus'
            : 'Lecture seule';
        const actions = document.getElementById('demystifyActions');
        actions.innerHTML = '';
        const closeBtn = document.createElement('button');
        closeBtn.className = 'close-btn';
        closeBtn.textContent = '×';
        closeBtn.onclick = () => this.closeDemystifyModal();
        actions.appendChild(closeBtn);
        this.renderDemystifyTree();
        this.demystifyModal.style.display = 'flex';
    }

    closeDemystifyModal() {
        this.demystifyModal.style.display = 'none';
        this.currentDemystify = null;
        this.selectedDemystifyId = null;
        document.getElementById('demystifyTree').innerHTML = '';
    }

    renderDemystifyTree() {
        const el = document.getElementById('demystifyTree');
        if (!el || !this.currentDemystify) return;
        el.innerHTML = this.demystifyNodeHtml(this.currentDemystify.tree, this.demystifyEditable, true);
    }

    demystifyNodeHtml(node, editable, isRoot) {
        if (!node) return '';
        const isAnswer = node.type === 'answer';
        const children = node.children || [];
        const hasChildren = children.length > 0;

        let controls = '';
        if (editable) {
            if (isAnswer) {
                controls = `<div class="dm-actions">
                    <button class="dm-btn" onclick="event.stopPropagation(); skillsTracker.addSubQuestion('${node.id}')">＋ Poser une question</button>
                    <button class="dm-btn ghost" title="Modifier" onclick="event.stopPropagation(); skillsTracker.editNodeText('${node.id}')">✎</button>
                    <button class="dm-btn ghost danger" title="Supprimer" onclick="event.stopPropagation(); skillsTracker.removeNode('${node.id}')">🗑</button>
                </div>`;
            } else {
                controls = `<div class="dm-actions">
                    <button class="dm-btn" onclick="event.stopPropagation(); skillsTracker.addSubQuestion('${node.id}')">＋ Décomposer</button>
                    <button class="dm-btn" onclick="event.stopPropagation(); skillsTracker.addAnswer('${node.id}')">＋ Répondre</button>
                    <button class="dm-btn ghost" title="Modifier" onclick="event.stopPropagation(); skillsTracker.editNodeText('${node.id}')">✎</button>
                    ${isRoot ? '' : `<button class="dm-btn ghost danger" title="Supprimer" onclick="event.stopPropagation(); skillsTracker.removeNode('${node.id}')">🗑</button>`}
                </div>`;
            }
        }

        const caret = hasChildren
            ? `<button class="dm-caret" title="Replier/déplier" onclick="event.stopPropagation(); this.closest('.dm-node').classList.toggle('collapsed')">▾</button>`
            : `<span class="dm-caret-spacer"></span>`;
        const childrenHtml = hasChildren
            ? `<div class="dm-children">${children.map(c => this.demystifyNodeHtml(c, editable, false)).join('')}</div>`
            : '';

        const rowClass = isAnswer ? 'dm-a-row' : 'dm-q';
        const textClass = isAnswer ? 'dm-atext' : 'dm-qtext';
        const selected = this.selectedDemystifyId === node.id ? 'selected' : '';
        const rowClick = editable ? `onclick="event.stopPropagation(); skillsTracker.selectDemystifyNode('${node.id}')"` : '';
        return `<div class="dm-node ${isRoot ? 'dm-root' : ''} ${isAnswer ? 'dm-answer-node' : ''} ${selected}" id="dm-${node.id}">
            <div class="${rowClass}" ${rowClick}>
                ${caret}
                <span class="${textClass}">${this.escapeHtml(node.text).replace(/\n/g, '<br>')}</span>
                ${controls}
            </div>
            ${childrenHtml}
        </div>`;
    }

    selectDemystifyNode(nodeId) {
        this.selectedDemystifyId = (this.selectedDemystifyId === nodeId) ? null : nodeId;
        document.querySelectorAll('#demystifyTree .dm-node.selected').forEach(el => el.classList.remove('selected'));
        if (this.selectedDemystifyId) {
            const el = document.getElementById('dm-' + this.selectedDemystifyId);
            if (el) el.classList.add('selected');
        }
    }

    findDemystifyNode(node, id) {
        if (!node) return null;
        if (node.id === id) return node;
        for (const c of (node.children || [])) {
            const r = this.findDemystifyNode(c, id);
            if (r) return r;
        }
        return null;
    }

    findDemystifyParent(node, id, parent = null) {
        if (!node) return null;
        if (node.id === id) return parent;
        for (const c of (node.children || [])) {
            const r = this.findDemystifyParent(c, id, node);
            if (r !== null) return r;
        }
        return null;
    }

    addSubQuestion(nodeId) {
        if (!this.demystifyEditable || !this.currentDemystify) return;
        const node = this.findDemystifyNode(this.currentDemystify.tree, nodeId);
        if (!node) return;
        const label = node.type === 'answer' ? 'Question sur cette réponse :' : 'Nouvelle sous-question :';
        const q = (window.prompt(label) || '').trim();
        if (!q) return;
        node.children = node.children || [];
        node.children.push({ id: this.genBlockId(), type: 'question', text: q, children: [] });
        this.renderDemystifyTree();
        this.saveDemystifyTree();
    }

    addAnswer(nodeId) {
        if (!this.demystifyEditable || !this.currentDemystify) return;
        const node = this.findDemystifyNode(this.currentDemystify.tree, nodeId);
        if (!node) return;
        const a = (window.prompt('Nouvelle réponse :') || '').trim();
        if (!a) return;
        node.children = node.children || [];
        node.children.push({ id: this.genBlockId(), type: 'answer', text: a, children: [] });
        this.renderDemystifyTree();
        this.saveDemystifyTree();
    }

    editNodeText(nodeId) {
        if (!this.demystifyEditable || !this.currentDemystify) return;
        const node = this.findDemystifyNode(this.currentDemystify.tree, nodeId);
        if (!node) return;
        const label = node.type === 'answer' ? 'Modifier la réponse :' : 'Modifier la question :';
        const q = window.prompt(label, node.text);
        if (q === null) return;
        const t = q.trim();
        if (!t) return;
        node.text = t;
        if (node === this.currentDemystify.tree) this.currentDemystify.title = t;
        this.renderDemystifyTree();
        this.saveDemystifyTree();
    }

    removeNode(nodeId) {
        if (!this.demystifyEditable || !this.currentDemystify) return;
        const node = this.findDemystifyNode(this.currentDemystify.tree, nodeId);
        const label = node && node.type === 'answer'
            ? 'Supprimer cette réponse et tout ce qu\'elle contient ?'
            : 'Supprimer cette question et tout ce qu\'elle contient ?';
        if (!confirm(label)) return;
        const parent = this.findDemystifyParent(this.currentDemystify.tree, nodeId);
        if (!parent) return; // racine
        parent.children = (parent.children || []).filter(c => c.id !== nodeId);
        this.renderDemystifyTree();
        this.saveDemystifyTree();
    }

    async saveDemystifyTree() {
        const d = this.currentDemystify;
        if (!d) return;
        try {
            const { error } = await supabaseClient
                .from('demystify')
                .update({ tree: d.tree, title: d.tree.text, updated_at: new Date().toISOString() })
                .eq('id', d.id);
            if (error) throw error;
        } catch (e) {
            console.error('Error saving demystify:', e);
            alert('Erreur lors de la sauvegarde: ' + e.message);
        }
    }

    async deleteDemystify(id) {
        if (!confirm('Supprimer cet arbre de questions ?')) return;
        try {
            const { error } = await supabaseClient.from('demystify').delete().eq('id', id);
            if (error) throw error;
            this.loadDemystify();
        } catch (e) {
            console.error('Error deleting demystify:', e);
            alert('Erreur lors de la suppression: ' + e.message);
        }
    }

    // ===== MUSIC (albums → chansons : audio + paroles) =====

    async loadAlbums() {
        if (!this.user) return;
        try {
            const { data, error } = await supabaseClient
                .from('music_albums')
                .select('*, music_songs(id, audio_path, lyrics_name)')
                .order('created_at', { ascending: false });
            if (error) throw error;
            this.musicAlbums = data || [];
            this.renderAlbums();
        } catch (e) {
            console.error('Error loading albums:', e);
            alert('Erreur lors du chargement des albums: ' + e.message);
        }
    }

    renderAlbums() {
        const c = this.musicAlbumsContainer;
        if (!c) return;
        if (!this.musicAlbums.length) {
            c.innerHTML = `<div class="empty-maps-message">
                <h3>Aucun album pour le moment</h3>
                <p>Créez un album pour commencer à documenter vos chansons.</p>
            </div>`;
            return;
        }
        c.innerHTML = this.musicAlbums.map(album => {
            const songs = album.music_songs || [];
            const n = songs.length;
            const withAudio = songs.filter(s => s.audio_path).length;
            const withLyrics = songs.filter(s => s.lyrics_name).length;
            return `<div class="demystify-card" onclick="skillsTracker.openAlbum(${album.id})">
                <div class="demystify-card-head">
                    <h3 class="demystify-card-title">${this.escapeHtml(album.title)}</h3>
                    <button class="map-action-btn" onclick="event.stopPropagation(); skillsTracker.deleteAlbum(${album.id})" title="Supprimer">${icon('thoughts-card__delete')}</button>
                </div>
                <div class="demystify-card-footer">
                    <span>${n} chanson${n > 1 ? 's' : ''}</span>
                    <span class="map-stat">${withAudio}/${n} audio · ${withLyrics}/${n} paroles</span>
                </div>
            </div>`;
        }).join('');
    }

    async createAlbum() {
        const title = (window.prompt("Nom de l'album :") || '').trim();
        if (!title) return;
        try {
            const { data, error } = await supabaseClient
                .from('music_albums')
                .insert([{ title, owner_id: this.user.id }])
                .select()
                .single();
            if (error) throw error;
            await this.loadAlbums();
            this.openAlbum(data.id);
        } catch (e) {
            console.error('Error creating album:', e);
            alert("Erreur lors de la création de l'album: " + e.message);
        }
    }

    async renameAlbum() {
        const album = this.currentAlbum;
        if (!album) return;
        const t = window.prompt("Nouveau nom de l'album :", album.title);
        if (t === null || !t.trim()) return;
        try {
            const { error } = await supabaseClient
                .from('music_albums')
                .update({ title: t.trim(), updated_at: new Date().toISOString() })
                .eq('id', album.id);
            if (error) throw error;
            album.title = t.trim();
            document.getElementById('musicAlbumTitle').textContent = album.title;
            this.loadAlbums();
        } catch (e) {
            alert('Erreur lors du renommage: ' + e.message);
        }
    }

    async deleteAlbum(id) {
        if (!confirm('Supprimer cet album, toutes ses chansons et leurs fichiers audio ? Cette action est irréversible.')) return;
        try {
            const { data: songs } = await supabaseClient
                .from('music_songs').select('audio_path').eq('album_id', id);
            const paths = (songs || []).map(s => s.audio_path).filter(Boolean);
            if (paths.length) await supabaseClient.storage.from('music-media').remove(paths);
            const { error } = await supabaseClient.from('music_albums').delete().eq('id', id);
            if (error) throw error;
            this.loadAlbums();
        } catch (e) {
            console.error('Error deleting album:', e);
            alert('Erreur lors de la suppression: ' + e.message);
        }
    }

    async openAlbum(id) {
        const album = this.musicAlbums.find(a => a.id === id);
        if (!album) return;
        this.currentAlbum = album;
        this.currentSongs = [];
        this.songAudioUrls = {};
        this.songBusy = {};
        this.editingLyricsId = null;
        document.getElementById('musicAlbumTitle').textContent = album.title;
        document.getElementById('musicAlbumSub').textContent = 'Chargement…';
        document.getElementById('musicSongsList').innerHTML = '';
        this.musicAlbumModal.style.display = 'flex';
        await this.loadSongs();
    }

    closeAlbum() {
        this.musicAlbumModal.style.display = 'none';
        document.getElementById('musicSongsList').innerHTML = ''; // stoppe la lecture audio
        this.currentAlbum = null;
        this.currentSongs = [];
        this.loadAlbums();
    }

    async loadSongs() {
        if (!this.currentAlbum) return;
        try {
            const { data, error } = await supabaseClient
                .from('music_songs')
                .select('*')
                .eq('album_id', this.currentAlbum.id)
                .order('position', { ascending: true })
                .order('id', { ascending: true });
            if (error) throw error;
            this.currentSongs = data || [];
            await this.refreshAudioUrls();
            this.renderSongs();
        } catch (e) {
            console.error('Error loading songs:', e);
            alert('Erreur lors du chargement des chansons: ' + e.message);
        }
    }

    // Le bucket est privé : on génère des liens signés valables 6 h.
    async refreshAudioUrls() {
        const paths = this.currentSongs.map(s => s.audio_path).filter(Boolean);
        this.songAudioUrls = {};
        if (!paths.length) return;
        const { data, error } = await supabaseClient.storage
            .from('music-media')
            .createSignedUrls(paths, 6 * 3600);
        if (error) { console.warn('Signed URLs error:', error); return; }
        (data || []).forEach(d => { if (d.signedUrl) this.songAudioUrls[d.path] = d.signedUrl; });
    }

    renderSongs() {
        const el = document.getElementById('musicSongsList');
        if (!el) return;
        const n = this.currentSongs.length;
        document.getElementById('musicAlbumSub').textContent = `${n} chanson${n > 1 ? 's' : ''}`;
        if (!n) {
            el.innerHTML = `<div class="empty-maps-message">
                <h3>Aucune chanson</h3>
                <p>Cliquez sur « Ajouter une chanson » pour commencer.</p>
            </div>`;
            return;
        }
        el.innerHTML = this.currentSongs.map((s, i) => this.songHtml(s, i, n)).join('');
    }

    songHtml(song, index, total) {
        const id = song.id;
        const busy = this.songBusy && this.songBusy[id];
        const url = song.audio_path ? this.songAudioUrls[song.audio_path] : null;

        const audioHtml = song.audio_path
            ? `<div class="music-row">
                    ${url ? `<audio controls preload="none" src="${url}"></audio>` : `<span class="music-muted">Audio indisponible</span>`}
                    <div class="music-file">
                        <span class="music-filename" title="${this.escapeHtml(song.audio_name || '')}">🎵 ${this.escapeHtml(song.audio_name || 'audio')}</span>
                        <label class="dm-btn ghost">Remplacer<input type="file" accept="audio/*" hidden onchange="skillsTracker.uploadSongAudio(${id}, this)"></label>
                    </div>
               </div>`
            : `<div class="music-row music-missing">
                    <label class="dm-btn">＋ Ajouter l'audio<input type="file" accept="audio/*" hidden onchange="skillsTracker.uploadSongAudio(${id}, this)"></label>
               </div>`;

        let lyricsHtml;
        if (this.editingLyricsId === id) {
            lyricsHtml = `<div class="music-lyrics-edit">
                <textarea id="lyricsEdit-${id}" rows="12" placeholder="Paroles…">${this.escapeHtml(song.lyrics || '')}</textarea>
                <div class="music-actions">
                    <button class="dm-btn" onclick="skillsTracker.saveLyricsEdit(${id})">Enregistrer</button>
                    <button class="dm-btn ghost" onclick="skillsTracker.editLyrics(null)">Annuler</button>
                </div>
            </div>`;
        } else if (song.lyrics_name) {
            lyricsHtml = `<details class="music-lyrics">
                <summary>📄 Paroles <span class="music-muted">(${this.escapeHtml(song.lyrics_name)})</span></summary>
                <pre>${this.escapeHtml(song.lyrics || '')}</pre>
                <div class="music-actions">
                    <button class="dm-btn ghost" onclick="skillsTracker.editLyrics(${id})">✎ Modifier</button>
                    <label class="dm-btn ghost">Remplacer (.txt)<input type="file" accept=".txt,text/plain" hidden onchange="skillsTracker.uploadSongLyrics(${id}, this)"></label>
                    <button class="dm-btn ghost" onclick="skillsTracker.downloadLyrics(${id})">⬇ Télécharger</button>
                </div>
            </details>`;
        } else {
            lyricsHtml = `<div class="music-row music-missing">
                <label class="dm-btn">＋ Ajouter les paroles (.txt)<input type="file" accept=".txt,text/plain" hidden onchange="skillsTracker.uploadSongLyrics(${id}, this)"></label>
                <button class="dm-btn ghost" onclick="skillsTracker.editLyrics(${id})">✎ Écrire</button>
            </div>`;
        }

        return `<div class="music-song">
            <div class="music-song-head">
                <span class="music-track">${index + 1}</span>
                <h3 class="music-song-title">${this.escapeHtml(song.title)}</h3>
                <div class="music-actions">
                    <button class="dm-btn ghost" title="Monter" ${index === 0 ? 'disabled' : ''} onclick="skillsTracker.moveSong(${id}, -1)">↑</button>
                    <button class="dm-btn ghost" title="Descendre" ${index === total - 1 ? 'disabled' : ''} onclick="skillsTracker.moveSong(${id}, 1)">↓</button>
                    <button class="dm-btn ghost" title="Renommer" onclick="skillsTracker.renameSong(${id})">✎</button>
                    <button class="dm-btn ghost danger" title="Supprimer" onclick="skillsTracker.deleteSong(${id})">🗑</button>
                </div>
            </div>
            ${busy ? `<div class="music-busy">${this.escapeHtml(busy)}</div>` : ''}
            ${audioHtml}
            ${lyricsHtml}
        </div>`;
    }

    findSong(id) {
        return this.currentSongs.find(s => s.id === id);
    }

    async updateSong(id, fields) {
        const { error } = await supabaseClient
            .from('music_songs')
            .update({ ...fields, updated_at: new Date().toISOString() })
            .eq('id', id);
        if (error) throw error;
        Object.assign(this.findSong(id) || {}, fields);
    }

    async addSong() {
        if (!this.currentAlbum) return;
        const title = (window.prompt('Titre de la chanson :') || '').trim();
        if (!title) return;
        const position = this.currentSongs.length
            ? Math.max(...this.currentSongs.map(s => s.position || 0)) + 1
            : 0;
        try {
            const { data, error } = await supabaseClient
                .from('music_songs')
                .insert([{ album_id: this.currentAlbum.id, title, position, owner_id: this.user.id }])
                .select()
                .single();
            if (error) throw error;
            this.currentSongs.push(data);
            this.renderSongs();
        } catch (e) {
            console.error('Error adding song:', e);
            alert("Erreur lors de l'ajout de la chanson: " + e.message);
        }
    }

    async renameSong(id) {
        const song = this.findSong(id);
        if (!song) return;
        const t = window.prompt('Nouveau titre :', song.title);
        if (t === null || !t.trim()) return;
        try {
            await this.updateSong(id, { title: t.trim() });
            this.renderSongs();
        } catch (e) {
            alert('Erreur lors du renommage: ' + e.message);
        }
    }

    async moveSong(id, dir) {
        const i = this.currentSongs.findIndex(s => s.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= this.currentSongs.length) return;
        const list = this.currentSongs;
        [list[i], list[j]] = [list[j], list[i]];
        this.renderSongs();
        try {
            // Renumérote toute la liste pour garder un ordre propre
            await Promise.all(list.map((s, k) => s.position === k
                ? null
                : supabaseClient.from('music_songs').update({ position: k }).eq('id', s.id)
                    .then(({ error }) => { if (error) throw error; s.position = k; })));
        } catch (e) {
            alert("Erreur lors du changement d'ordre: " + e.message);
            this.loadSongs();
        }
    }

    async deleteSong(id) {
        const song = this.findSong(id);
        if (!song) return;
        if (!confirm(`Supprimer « ${song.title} » et son fichier audio ? Cette action est irréversible.`)) return;
        try {
            const { error } = await supabaseClient.from('music_songs').delete().eq('id', id);
            if (error) throw error;
            if (song.audio_path) await supabaseClient.storage.from('music-media').remove([song.audio_path]);
            this.currentSongs = this.currentSongs.filter(s => s.id !== id);
            this.renderSongs();
        } catch (e) {
            console.error('Error deleting song:', e);
            alert('Erreur lors de la suppression: ' + e.message);
        }
    }

    async uploadSongAudio(id, input) {
        const file = input.files && input.files[0];
        input.value = '';
        const song = this.findSong(id);
        if (!file || !song) return;
        const isAudio = (file.type || '').startsWith('audio/') || /\.(mp3|wav|m4a|aac|flac|ogg|aiff?)$/i.test(file.name);
        if (!isAudio) {
            alert('Choisissez un fichier audio (mp3, wav, m4a, flac…).');
            return;
        }
        const ext = (file.name.split('.').pop() || 'audio').toLowerCase().replace(/[^a-z0-9]/g, '');
        const path = `${this.user.id}/album_${song.album_id}/song_${id}_${Date.now()}.${ext}`;
        this.songBusy[id] = `Téléversement de « ${file.name} »…`;
        this.renderSongs();
        try {
            const { error } = await supabaseClient.storage
                .from('music-media')
                .upload(path, file, { contentType: file.type || 'audio/mpeg', upsert: false });
            if (error) throw error;
            const oldPath = song.audio_path;
            await this.updateSong(id, { audio_path: path, audio_name: file.name });
            if (oldPath) supabaseClient.storage.from('music-media').remove([oldPath]);
            await this.refreshAudioUrls();
        } catch (e) {
            console.error('Error uploading audio:', e);
            const tooBig = /size|large|exceed/i.test(e.message || '');
            alert("Erreur lors du téléversement de l'audio: " + e.message +
                (tooBig ? '\n\nLe fichier est peut-être trop lourd pour votre plan Supabase (50 Mo par défaut). Essayez un MP3 ou M4A.' : ''));
        } finally {
            delete this.songBusy[id];
            this.renderSongs();
        }
    }

    async uploadSongLyrics(id, input) {
        const file = input.files && input.files[0];
        input.value = '';
        if (!file || !this.findSong(id)) return;
        if (file.size > 1024 * 1024) {
            alert('Fichier de paroles trop lourd (1 Mo maximum).');
            return;
        }
        try {
            const text = await file.text();
            await this.updateSong(id, { lyrics: text, lyrics_name: file.name });
            this.renderSongs();
        } catch (e) {
            console.error('Error uploading lyrics:', e);
            alert("Erreur lors de l'import des paroles: " + e.message);
        }
    }

    editLyrics(id) {
        this.editingLyricsId = id;
        this.renderSongs();
        if (id) {
            const ta = document.getElementById('lyricsEdit-' + id);
            if (ta) ta.focus();
        }
    }

    async saveLyricsEdit(id) {
        const song = this.findSong(id);
        const ta = document.getElementById('lyricsEdit-' + id);
        if (!song || !ta) return;
        const text = ta.value;
        const name = song.lyrics_name || `${song.title}.txt`;
        try {
            await this.updateSong(id, text.trim()
                ? { lyrics: text, lyrics_name: name }
                : { lyrics: null, lyrics_name: null });
            this.editingLyricsId = null;
            this.renderSongs();
        } catch (e) {
            alert('Erreur lors de la sauvegarde des paroles: ' + e.message);
        }
    }

    downloadLyrics(id) {
        const song = this.findSong(id);
        if (!song || !song.lyrics) return;
        const blob = new Blob([song.lyrics], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = song.lyrics_name || `${song.title}.txt`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the app
const skillsTracker = new SkillsTracker();
// Make it globally available for onclick handlers
window.skillsTracker = skillsTracker;