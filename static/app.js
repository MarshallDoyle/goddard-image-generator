/**
 * NASA AI Image Generator - Frontend Application
 * AI-powered image generation for NASA teams
 */

(function() {
    'use strict';

    // ==========================================================================
    // Configuration
    // ==========================================================================

    // Model display names
    const MODEL_LABELS = {
        'flash': 'Gemini 2.5 Flash',
        'pro': 'Gemini 3 Pro'
    };

    // Style display names
    const STYLE_LABELS = {
        'none': 'No Style',
        'digital_art': 'Digital Art',
        'retro_futuristic': 'Retro Futuristic',
        'illustrated': 'Illustrated',
        '3d_render': '3D Render',
        'watercolor': 'Watercolor',
        'studio_photo': 'Studio Photo',
        'editorial': 'Editorial',
        'product_photo': 'Product Photo',
        'infographic': 'Infographic',
        'icon': 'Icon',
        'presentation': 'Presentation Graphic',
        'technical': 'Technical Diagram'
    };

    // Placeholder images for demo galleries - Community (20 images)
    const COMMUNITY_IMAGES = [
        {
            id: 'demo-1',
            url: '/static/images/nasa-1.jpg',
            prompt: 'Webb\'s First Deep Field: Thousands of galaxies flood this near-infrared image of galaxy cluster SMACS 0723',
            aspect_ratio: '1:1',
            resolution: '2K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal'],
            created_at: '2024-12-28T14:30:00Z',
            shared: true,
            creator: 'sarah.chen'
        },
        {
            id: 'demo-2',
            url: '/static/images/nasa-2.jpg',
            prompt: 'A dramatic spiral galaxy with glowing arms of gas and dust, billions of stars illuminating the cosmic structure',
            aspect_ratio: '1:1',
            resolution: '1K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'user_footer'],
            created_at: '2024-12-27T09:15:00Z',
            shared: true,
            creator: 'mike.johnson'
        },
        {
            id: 'demo-3',
            url: '/static/images/nasa-3.jpg',
            prompt: 'The Milky Way stretching across the night sky, millions of stars creating a river of light',
            aspect_ratio: '16:9',
            resolution: '2K',
            model: 'pro',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal'],
            created_at: '2024-12-26T18:45:00Z',
            shared: true,
            creator: 'lisa.rodriguez'
        },
        {
            id: 'demo-4',
            url: '/static/images/nasa-4.jpg',
            prompt: 'A breathtaking nebula with swirling clouds of hydrogen gas, stellar nurseries birthing new stars',
            aspect_ratio: '1:1',
            resolution: '2K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal', 'no_distribute'],
            created_at: '2024-12-25T11:20:00Z',
            shared: true,
            creator: 'james.wong'
        },
        {
            id: 'demo-5',
            url: '/static/images/nasa-5.jpg',
            prompt: 'An astronaut floating in the void of space, Earth reflecting in the helmet visor',
            aspect_ratio: '1:1',
            resolution: '1K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'user_footer'],
            created_at: '2024-12-24T16:00:00Z',
            shared: true,
            creator: 'emma.davis'
        },
        {
            id: 'demo-6',
            url: '/static/images/nasa-6.jpg',
            prompt: 'Saturn with its magnificent rings in exquisite detail, storm bands visible on the surface',
            aspect_ratio: '1:1',
            resolution: '1K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal'],
            created_at: '2024-12-23T08:30:00Z',
            shared: true,
            creator: 'david.kim'
        },
        {
            id: 'demo-7',
            url: '/static/images/nasa-7.jpg',
            prompt: 'The Moon rising over Earth\'s horizon, captured from the International Space Station',
            aspect_ratio: '1:1',
            resolution: '2K',
            model: 'pro',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal', 'user_footer'],
            created_at: '2024-12-22T12:00:00Z',
            shared: true,
            creator: 'anna.patel'
        },
        {
            id: 'demo-8',
            url: '/static/images/nasa-8.jpg',
            prompt: 'A supernova remnant expanding outward, shock waves rippling through interstellar medium',
            aspect_ratio: '1:1',
            resolution: '2K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'user_footer'],
            created_at: '2024-12-21T15:30:00Z',
            shared: true,
            creator: 'robert.garcia'
        },
        {
            id: 'demo-9',
            url: '/static/images/nasa-9.jpg',
            prompt: 'The Carina Nebula\'s cosmic cliffs, towering pillars of gas and dust backlit by young stars',
            aspect_ratio: '16:9',
            resolution: '2K',
            model: 'pro',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal'],
            created_at: '2024-12-20T10:45:00Z',
            shared: true,
            creator: 'jennifer.lee'
        },
        {
            id: 'demo-10',
            url: '/static/images/nasa-10.jpg',
            prompt: 'Mars surface panorama showing ancient river valleys and layered rock formations',
            aspect_ratio: '16:9',
            resolution: '2K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal', 'no_distribute'],
            created_at: '2024-12-19T08:00:00Z',
            shared: true,
            creator: 'michael.brown'
        },
        {
            id: 'demo-11',
            url: '/static/images/nasa-11.jpg',
            prompt: 'Galaxy collision in progress, gravitational forces creating spectacular tidal tails',
            aspect_ratio: '1:1',
            resolution: '1K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'user_footer'],
            created_at: '2024-12-18T14:15:00Z',
            shared: true,
            creator: 'susan.taylor'
        },
        {
            id: 'demo-12',
            url: '/static/images/nasa-12.jpg',
            prompt: 'The Northern Lights dancing over Arctic landscape, solar particles creating green curtains',
            aspect_ratio: '9:16',
            resolution: '2K',
            model: 'pro',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal'],
            created_at: '2024-12-17T22:30:00Z',
            shared: true,
            creator: 'chris.anderson'
        },
        {
            id: 'demo-13',
            url: '/static/images/nasa-13.jpg',
            prompt: 'A detailed view of Jupiter\'s Great Red Spot, massive storms swirling in the atmosphere',
            aspect_ratio: '1:1',
            resolution: '2K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal', 'user_footer'],
            created_at: '2024-12-16T11:00:00Z',
            shared: true,
            creator: 'amanda.white'
        },
        {
            id: 'demo-14',
            url: '/static/images/nasa-14.jpg',
            prompt: 'Binary star system with accretion disk, matter spiraling into gravitational embrace',
            aspect_ratio: '1:1',
            resolution: '1K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'user_footer'],
            created_at: '2024-12-15T09:45:00Z',
            shared: true,
            creator: 'kevin.harris'
        },
        {
            id: 'demo-15',
            url: '/static/images/nasa-15.jpg',
            prompt: 'Space shuttle launch at sunset, fiery exhaust trail illuminating clouds',
            aspect_ratio: '1:1',
            resolution: '2K',
            model: 'pro',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal'],
            created_at: '2024-12-14T18:00:00Z',
            shared: true,
            creator: 'rachel.clark'
        },
        {
            id: 'demo-16',
            url: '/static/images/nasa-16.jpg',
            prompt: 'Distant exoplanet orbiting a red dwarf star, alien world with potential for life',
            aspect_ratio: '1:1',
            resolution: '2K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal', 'no_distribute'],
            created_at: '2024-12-13T13:30:00Z',
            shared: true,
            creator: 'steven.wright'
        },
        {
            id: 'demo-17',
            url: '/static/images/nasa-17.jpg',
            prompt: 'The Pillars of Creation in infrared, revealing hidden stars within dust columns',
            aspect_ratio: '9:16',
            resolution: '2K',
            model: 'pro',
            mode: 'text-to-image',
            watermarks: ['nasa', 'user_footer'],
            created_at: '2024-12-12T16:15:00Z',
            shared: true,
            creator: 'linda.martin'
        },
        {
            id: 'demo-18',
            url: '/static/images/nasa-18.jpg',
            prompt: 'Comet approaching the Sun, brilliant tail streaming millions of miles through space',
            aspect_ratio: '1:1',
            resolution: '1K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal'],
            created_at: '2024-12-11T07:00:00Z',
            shared: true,
            creator: 'jason.thompson'
        },
        {
            id: 'demo-19',
            url: '/static/images/nasa-19.jpg',
            prompt: 'Black hole\'s event horizon, light bending around the cosmic abyss',
            aspect_ratio: '1:1',
            resolution: '2K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal', 'user_footer'],
            created_at: '2024-12-10T20:45:00Z',
            shared: true,
            creator: 'patricia.moore'
        },
        {
            id: 'demo-20',
            url: '/static/images/nasa-20.jpg',
            prompt: 'Night sky timelapse showing star trails circling the celestial pole',
            aspect_ratio: '16:9',
            resolution: '2K',
            model: 'pro',
            mode: 'text-to-image',
            watermarks: ['nasa', 'user_footer'],
            created_at: '2024-12-09T23:00:00Z',
            shared: true,
            creator: 'daniel.jackson'
        }
    ];

    // My Images placeholder (4 images) - shared by default (opt-out model)
    const MY_IMAGES_PLACEHOLDER = [
        {
            id: 'my-1',
            url: '/static/images/nasa-4.jpg',
            prompt: 'A breathtaking nebula with swirling clouds of hydrogen gas, stellar nurseries birthing new stars',
            aspect_ratio: '1:1',
            resolution: '2K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal'],
            created_at: '2024-12-28T10:30:00Z',
            shared: true
        },
        {
            id: 'my-2',
            url: '/static/images/nasa-9.jpg',
            prompt: 'The Carina Nebula\'s cosmic cliffs, towering pillars of gas and dust backlit by young stars',
            aspect_ratio: '16:9',
            resolution: '2K',
            model: 'pro',
            mode: 'text-to-image',
            watermarks: ['nasa', 'user_footer'],
            created_at: '2024-12-27T14:00:00Z',
            shared: true
        },
        {
            id: 'my-3',
            url: '/static/images/nasa-14.jpg',
            prompt: 'Binary star system with accretion disk, matter spiraling into gravitational embrace',
            aspect_ratio: '1:1',
            resolution: '1K',
            model: 'flash',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal', 'no_distribute'],
            created_at: '2024-12-26T09:15:00Z',
            shared: false  // User opted out of sharing
        },
        {
            id: 'my-4',
            url: '/static/images/nasa-17.jpg',
            prompt: 'The Pillars of Creation in infrared, revealing hidden stars within dust columns',
            aspect_ratio: '9:16',
            resolution: '2K',
            model: 'pro',
            mode: 'text-to-image',
            watermarks: ['nasa', 'internal', 'user_footer'],
            created_at: '2024-12-25T16:45:00Z',
            shared: true
        }
    ];

    // ==========================================================================
    // State Management
    // ==========================================================================

    const state = {
        isAuthenticated: false,
        userId: null,
        email: null,
        currentTab: 'generate',
        currentMode: 'text-to-image',
        myImages: [],
        sharedGalleryImages: [],
        currentImageId: null,
        currentImageData: null,
        isGenerating: false,
        uploadedImages: [],  // Array of base64 images for multi-image support
        pendingOAuthError: null  // Error message from OAuth redirect
    };

    // ==========================================================================
    // DOM Elements
    // ==========================================================================

    const elements = {
        // Login
        loginScreen: document.getElementById('login-screen'),
        loginForm: document.getElementById('login-form'),
        emailInput: document.getElementById('email'),
        passwordInput: document.getElementById('password'),
        loginError: document.getElementById('login-error'),

        // App
        appContainer: document.getElementById('app-container'),
        userEmail: document.getElementById('user-email'),
        userAvatar: document.getElementById('user-avatar'),
        logoutBtn: document.getElementById('logout-btn'),

        // Navigation
        navItems: document.querySelectorAll('.nav-item'),
        tabs: {
            generate: document.getElementById('tab-generate'),
            'my-images': document.getElementById('tab-my-images'),
            'shared-gallery': document.getElementById('tab-shared-gallery'),
            'get-started': document.getElementById('tab-get-started'),
            'usage': document.getElementById('tab-usage'),
            'help': document.getElementById('tab-help')
        },

        // Mode tabs
        modeTabs: document.querySelectorAll('.mode-tab'),
        imageUploadSection: document.getElementById('image-upload-section'),
        multiUploadContainer: document.getElementById('multi-upload-container'),
        uploadArea: document.getElementById('upload-area'),
        imageUpload: document.getElementById('image-upload'),
        uploadPlaceholder: document.getElementById('upload-placeholder'),
        uploadCount: document.getElementById('upload-count'),

        // Generate Form
        prompt: document.getElementById('prompt'),
        charCount: document.getElementById('char-count'),
        aspectRatio: document.getElementById('aspect-ratio'),
        resolution: document.getElementById('resolution'),
        model: document.getElementById('model'),
        style: document.getElementById('style'),
        numImages: document.getElementById('num-images'),
        generateBtn: document.getElementById('generate-btn'),
        generateError: document.getElementById('generate-error'),

        // Watermark settings
        watermarkPosition: document.getElementById('watermark-position'),
        watermarkSize: document.getElementById('watermark-size'),
        watermarkOpacity: document.getElementById('watermark-opacity'),
        watermarkChips: document.querySelectorAll('.watermark-chip:not(.required)'),

        // Generation Loading
        generationLoading: document.getElementById('generation-loading'),

        // Result Preview
        resultPreview: document.getElementById('result-preview'),
        resultImage: document.getElementById('result-image'),
        resultPromptText: document.getElementById('result-prompt-text'),
        resultAspectRatio: document.getElementById('result-aspect-ratio'),
        resultResolution: document.getElementById('result-resolution'),
        resultModel: document.getElementById('result-model'),
        resultStyle: document.getElementById('result-style'),
        resultTimestamp: document.getElementById('result-timestamp'),
        shareResultBtn: document.getElementById('share-result-btn'),
        generateAnotherBtn: document.getElementById('generate-another-btn'),

        // Batch Results
        batchResults: document.getElementById('batch-results'),
        batchResultsGrid: document.getElementById('batch-results-grid'),
        batchCount: document.getElementById('batch-count'),
        batchPromptText: document.getElementById('batch-prompt-text'),
        batchAspectRatio: document.getElementById('batch-aspect-ratio'),
        batchResolution: document.getElementById('batch-resolution'),
        batchModel: document.getElementById('batch-model'),
        batchStyle: document.getElementById('batch-style'),
        batchGenerateAnotherBtn: document.getElementById('batch-generate-another-btn'),

        // My Images
        myImagesLoading: document.getElementById('my-images-loading'),
        myImagesEmpty: document.getElementById('my-images-empty'),
        myImagesGrid: document.getElementById('my-images-grid'),

        // Shared Gallery
        sharedGalleryLoading: document.getElementById('shared-gallery-loading'),
        sharedGalleryEmpty: document.getElementById('shared-gallery-empty'),
        sharedGalleryGrid: document.getElementById('shared-gallery-grid'),

        // Modal
        modal: document.getElementById('image-modal'),
        modalImage: document.getElementById('modal-image'),
        modalPrompt: document.getElementById('modal-prompt'),
        modalAspectRatio: document.getElementById('modal-aspect-ratio'),
        modalResolution: document.getElementById('modal-resolution'),
        modalModel: document.getElementById('modal-model'),
        modalStyle: document.getElementById('modal-style'),
        modalWatermarks: document.getElementById('modal-watermarks'),
        modalSourceRow: document.getElementById('modal-source-row'),
        modalSourceImage: document.getElementById('modal-source-image'),
        modalCreated: document.getElementById('modal-created'),
        modalCreator: document.getElementById('modal-creator'),
        modalCreatorRow: document.getElementById('modal-creator-row'),
        modalOwnerActions: document.getElementById('modal-owner-actions'),
        modalShareBtn: document.getElementById('modal-share-btn'),
        modalShareText: document.getElementById('modal-share-text'),
        modalDeleteBtn: document.getElementById('modal-delete-btn'),
        modalSimilarBtn: document.getElementById('modal-similar-btn'),
        modalViewBtn: document.getElementById('modal-view-btn'),
        modalClose: document.querySelector('.modal-close'),
        modalBackdrop: document.querySelector('.modal-backdrop'),

        // Fullscreen Viewer
        fullscreenViewer: document.getElementById('fullscreen-viewer'),
        fullscreenImage: document.getElementById('fullscreen-image'),
        fullscreenCounter: document.getElementById('fullscreen-counter'),
        fullscreenPrev: document.getElementById('fullscreen-prev'),
        fullscreenNext: document.getElementById('fullscreen-next'),
        fullscreenDownload: document.getElementById('fullscreen-download'),
        fullscreenClose: document.getElementById('fullscreen-close'),

        // Usage Stats
        usageEmail: document.getElementById('usage-email'),
        usageUserId: document.getElementById('usage-user-id'),
        usageAccountCreated: document.getElementById('usage-account-created'),
        usageLastActive: document.getElementById('usage-last-active'),
        usageTotalImages: document.getElementById('usage-total-images'),
        usageSharedImages: document.getElementById('usage-shared-images'),
        usageTodayImages: document.getElementById('usage-today-images'),
        usageThisWeek: document.getElementById('usage-this-week'),
        usageTextToImage: document.getElementById('usage-text-to-image'),
        usageImageToImage: document.getElementById('usage-image-to-image'),
        usageModelFlash: document.getElementById('usage-model-flash'),
        usageModelPro: document.getElementById('usage-model-pro'),
        usageRateMinute: document.getElementById('usage-rate-minute'),
        usageRateHour: document.getElementById('usage-rate-hour'),
        usageRateDay: document.getElementById('usage-rate-day'),
        usageStorageUsed: document.getElementById('usage-storage-used'),
        usageStorageLimit: document.getElementById('usage-storage-limit'),
        usageStorageBar: document.getElementById('usage-storage-bar')
    };

    // ==========================================================================
    // API Functions
    // ==========================================================================

    async function api(endpoint, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'same-origin'
        };

        const response = await fetch(endpoint, { ...defaultOptions, ...options });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'An error occurred');
        }

        return data;
    }

    // ==========================================================================
    // Authentication
    // ==========================================================================

    async function checkAuthStatus() {
        // Check for OAuth error redirects
        const urlParams = new URLSearchParams(window.location.search);
        const oauthError = urlParams.get('error');
        if (oauthError) {
            // Clean up URL
            window.history.replaceState({}, document.title, window.location.pathname);

            // Show appropriate error message
            const errorMessages = {
                'oauth_failed': 'GitHub authentication failed. Please try again.',
                'no_email': 'Could not retrieve email from GitHub. Please ensure your email is public or verified.',
                'nasa_email_required': 'A @nasa.gov email address is required for GitHub login.'
            };
            const errorMsg = errorMessages[oauthError] || 'Authentication failed. Please try again.';

            // Store error to show after login screen renders
            state.pendingOAuthError = errorMsg;
        }

        try {
            const data = await api('/api/auth/status');
            if (data.authenticated) {
                state.isAuthenticated = true;
                state.userId = data.user_id;
                state.email = data.email;
                showApp();
            } else {
                showLogin();
            }
        } catch (error) {
            console.error('Auth check failed:', error);
            showLogin();
        }
    }

    async function login(email, password) {
        try {
            const data = await api('/api/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });

            state.isAuthenticated = true;
            state.userId = data.user_id;
            state.email = email;
            showApp();
            return true;
        } catch (error) {
            showError(elements.loginError, error.message);
            return false;
        }
    }

    async function logout() {
        try {
            await api('/api/auth/logout', { method: 'POST' });
        } catch (error) {
            console.error('Logout error:', error);
        }

        state.isAuthenticated = false;
        state.userId = null;
        state.email = null;
        showLogin();
    }

    // ==========================================================================
    // UI State Management
    // ==========================================================================

    function showLogin() {
        elements.loginScreen.classList.remove('hidden');
        elements.appContainer.classList.add('hidden');
        elements.loginError.classList.add('hidden');
        elements.emailInput.value = '';
        elements.passwordInput.value = '';

        // Show pending OAuth error if any
        if (state.pendingOAuthError) {
            showError(elements.loginError, state.pendingOAuthError);
            state.pendingOAuthError = null;
        }
    }

    function showApp() {
        elements.loginScreen.classList.add('hidden');
        elements.appContainer.classList.remove('hidden');

        // Update user info
        elements.userEmail.textContent = state.email || 'User';
        if (state.email) {
            const initial = state.email.charAt(0).toUpperCase();
            elements.userAvatar.textContent = initial;
        }

        switchTab('generate');
    }

    function showError(element, message) {
        element.textContent = message;
        element.classList.remove('hidden');
    }

    function hideError(element) {
        element.classList.add('hidden');
    }

    function switchTab(tabName) {
        state.currentTab = tabName;

        // Update navigation
        elements.navItems.forEach(item => {
            if (item.dataset.tab === tabName) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Update tab content
        Object.entries(elements.tabs).forEach(([name, element]) => {
            if (name === tabName) {
                element.classList.remove('hidden');
                element.classList.add('active');
            } else {
                element.classList.add('hidden');
                element.classList.remove('active');
            }
        });

        // Load data for tabs
        if (tabName === 'my-images') {
            loadMyImages();
        } else if (tabName === 'shared-gallery') {
            loadSharedGalleryImages();
        } else if (tabName === 'usage') {
            loadUsageStats();
        }
    }

    // ==========================================================================
    // Mode Switching (Text-to-Image / Image-to-Image)
    // ==========================================================================

    function switchMode(mode) {
        state.currentMode = mode;

        // Update mode tab UI
        elements.modeTabs.forEach(tab => {
            if (tab.dataset.mode === mode) {
                tab.classList.add('active');
            } else {
                tab.classList.remove('active');
            }
        });

        // Show/hide image upload section
        if (mode === 'image-to-image') {
            elements.imageUploadSection.classList.remove('hidden');
            elements.prompt.placeholder = 'Describe how to combine or modify these images...';
        } else {
            elements.imageUploadSection.classList.add('hidden');
            elements.prompt.placeholder = 'A photograph of the International Space Station orbiting Earth at sunset, with the aurora borealis visible below...';
            clearAllUploadedImages();
        }
    }

    // ==========================================================================
    // Image Upload Handling
    // ==========================================================================

    function handleImageUpload(file) {
        if (!file) return;

        // Check max images limit
        if (state.uploadedImages.length >= 4) {
            alert('Maximum 4 images allowed');
            return;
        }

        // Validate file type
        if (!file.type.startsWith('image/')) {
            alert('Please upload an image file (PNG, JPG, etc.)');
            return;
        }

        // Validate file size (4MB max)
        if (file.size > 4 * 1024 * 1024) {
            alert('Image must be less than 4MB');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            state.uploadedImages.push(e.target.result);
            renderUploadedImages();
        };
        reader.readAsDataURL(file);
    }

    function handleMultipleImageUpload(files) {
        const fileArray = Array.from(files);
        const remainingSlots = 4 - state.uploadedImages.length;

        if (fileArray.length > remainingSlots) {
            alert(`Only ${remainingSlots} more image(s) can be added. Maximum is 4.`);
        }

        // Process only files that fit within the limit
        fileArray.slice(0, remainingSlots).forEach(file => {
            handleImageUpload(file);
        });
    }

    function removeUploadedImage(index) {
        state.uploadedImages.splice(index, 1);
        renderUploadedImages();
    }

    function clearAllUploadedImages() {
        state.uploadedImages = [];
        elements.imageUpload.value = '';
        renderUploadedImages();
    }

    function renderUploadedImages() {
        // Update count
        elements.uploadCount.textContent = `${state.uploadedImages.length}/4 images`;

        // Remove existing thumbnails (keep the add button)
        const existingThumbs = elements.multiUploadContainer.querySelectorAll('.uploaded-image-thumb');
        existingThumbs.forEach(thumb => thumb.remove());

        // Add thumbnails for each uploaded image
        state.uploadedImages.forEach((imageData, index) => {
            const thumb = document.createElement('div');
            thumb.className = 'uploaded-image-thumb';
            thumb.innerHTML = `
                <img src="${imageData}" alt="Reference image ${index + 1}">
                <span class="image-number">${index + 1}</span>
                <button class="remove-image-btn" data-index="${index}">&times;</button>
            `;

            // Insert before the add button
            elements.multiUploadContainer.insertBefore(thumb, elements.uploadArea);

            // Add remove handler
            thumb.querySelector('.remove-image-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                removeUploadedImage(index);
            });
        });

        // Hide add button if at max
        if (state.uploadedImages.length >= 4) {
            elements.uploadArea.classList.add('hidden');
        } else {
            elements.uploadArea.classList.remove('hidden');
        }

        // Reset file input
        elements.imageUpload.value = '';
    }

    // ==========================================================================
    // Watermark Handling
    // ==========================================================================

    function getSelectedWatermarks() {
        const watermarks = ['nasa']; // Always include NASA watermark

        elements.watermarkChips.forEach(chip => {
            const checkbox = chip.querySelector('input[type="checkbox"]');
            if (checkbox && checkbox.checked) {
                watermarks.push(checkbox.value);
            }
        });

        return watermarks;
    }

    function updateWatermarkChip(chip) {
        const checkbox = chip.querySelector('input[type="checkbox"]');
        if (checkbox.checked) {
            chip.classList.add('selected');
            chip.querySelector('.chip-check').innerHTML = '&#10003;';
        } else {
            chip.classList.remove('selected');
            chip.querySelector('.chip-check').innerHTML = '';
        }
    }

    // ==========================================================================
    // Image Generation
    // ==========================================================================

    async function generateImage() {
        if (state.isGenerating) return;

        const prompt = elements.prompt.value.trim();
        if (!prompt) {
            showError(elements.generateError, 'Please enter a prompt');
            return;
        }

        if (prompt.length > 1000) {
            showError(elements.generateError, 'Prompt exceeds 1000 characters');
            return;
        }

        state.isGenerating = true;
        hideError(elements.generateError);
        elements.resultPreview.classList.add('hidden');
        elements.batchResults.classList.add('hidden');

        // Show loading indicator
        elements.generationLoading.classList.remove('hidden');
        elements.generationLoading.scrollIntoView({ behavior: 'smooth' });

        // Update button state
        const btnText = elements.generateBtn.querySelector('.btn-text');
        const btnLoading = elements.generateBtn.querySelector('.btn-loading');
        const btnIcon = elements.generateBtn.querySelector('.btn-icon');
        btnText.classList.add('hidden');
        btnIcon.classList.add('hidden');
        btnLoading.classList.remove('hidden');
        elements.generateBtn.disabled = true;

        try {
            // Get Gemini parameters
            const aspectRatio = elements.aspectRatio.value;
            const resolution = elements.resolution.value;
            const model = elements.model.value;
            const style = elements.style.value;
            const numImages = parseInt(elements.numImages.value) || 1;

            // Build request body
            const requestBody = {
                prompt: prompt,
                aspect_ratio: aspectRatio,
                resolution: resolution,
                model: model,
                style: style,
                mode: state.currentMode,
                num_images: numImages,
                watermarks: getSelectedWatermarks(),
                watermark_position: elements.watermarkPosition.value,
                watermark_size: elements.watermarkSize.value,
                watermark_opacity: elements.watermarkOpacity.value
            };

            // Include source images for image-to-image mode (supports multiple)
            if (state.currentMode === 'image-to-image' && state.uploadedImages.length > 0) {
                requestBody.source_images = state.uploadedImages;
            }

            const data = await api('/api/generate', {
                method: 'POST',
                body: JSON.stringify(requestBody)
            });

            // Check if batch or single result
            if (data.images && data.images.length > 1) {
                // Batch result - show grid
                renderBatchResults(data);
            } else {
                // Single result (or batch with 1 image)
                const imageData = data.images ? data.images[0] : data;
                state.currentImageId = imageData.image_id;
                elements.resultImage.src = imageData.image_url;
                elements.resultPromptText.textContent = imageData.prompt;
                elements.resultAspectRatio.textContent = `Aspect: ${imageData.aspect_ratio}`;
                elements.resultResolution.textContent = `Resolution: ${imageData.resolution}`;
                elements.resultModel.textContent = `Model: ${MODEL_LABELS[imageData.model] || imageData.model}`;
                elements.resultStyle.textContent = `Style: ${STYLE_LABELS[imageData.style] || imageData.style || 'No Style'}`;
                elements.resultTimestamp.textContent = new Date(imageData.created_at).toLocaleString();
                elements.resultPreview.classList.remove('hidden');

                // Images are shared by default (opt-out model)
                elements.shareResultBtn.textContent = 'Remove from Shared Gallery';
                elements.shareResultBtn.disabled = false;

                // Scroll to result
                elements.resultPreview.scrollIntoView({ behavior: 'smooth' });
            }

            // Refresh galleries so new image appears immediately
            loadMyImages();
            loadSharedGalleryImages();

        } catch (error) {
            showError(elements.generateError, error.message);
        } finally {
            state.isGenerating = false;
            elements.generationLoading.classList.add('hidden');
            btnText.classList.remove('hidden');
            btnIcon.classList.remove('hidden');
            btnLoading.classList.add('hidden');
            elements.generateBtn.disabled = false;
        }
    }

    function renderBatchResults(data) {
        const images = data.images;

        // Update batch header info
        elements.batchCount.textContent = `${images.length} images`;
        elements.batchPromptText.textContent = images[0].prompt;
        elements.batchAspectRatio.textContent = `Aspect: ${images[0].aspect_ratio}`;
        elements.batchResolution.textContent = `Resolution: ${images[0].resolution}`;
        elements.batchModel.textContent = `Model: ${MODEL_LABELS[images[0].model] || images[0].model}`;
        elements.batchStyle.textContent = `Style: ${STYLE_LABELS[images[0].style] || images[0].style || 'No Style'}`;

        // Clear and populate grid
        elements.batchResultsGrid.innerHTML = '';

        images.forEach((image, index) => {
            const item = document.createElement('div');
            item.className = 'batch-result-item';
            item.innerHTML = `
                <img src="${image.image_url}" alt="Generated image ${index + 1}" class="batch-result-image" data-image-id="${image.image_id}">
                <div class="batch-result-actions">
                    <button class="btn btn-secondary batch-view-btn" data-image-id="${image.image_id}">View</button>
                    <button class="btn btn-ghost batch-download-btn" data-url="${image.image_url}" data-prompt="${escapeHtml(image.prompt).slice(0, 30)}">Download</button>
                </div>
            `;
            elements.batchResultsGrid.appendChild(item);
        });

        // Add click handlers for batch images
        elements.batchResultsGrid.querySelectorAll('.batch-result-image, .batch-view-btn').forEach(el => {
            el.addEventListener('click', () => {
                const imageId = el.dataset.imageId;
                const image = images.find(img => img.image_id === imageId);
                if (image) {
                    openImageModal(image);
                }
            });
        });

        // Add download handlers
        elements.batchResultsGrid.querySelectorAll('.batch-download-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const url = btn.dataset.url;
                const prompt = btn.dataset.prompt;
                const link = document.createElement('a');
                link.href = url;
                link.download = `${prompt.replace(/[^a-zA-Z0-9]/g, '-')}.png`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            });
        });

        // Show batch results
        elements.batchResults.classList.remove('hidden');
        elements.batchResults.scrollIntoView({ behavior: 'smooth' });
    }

    // ==========================================================================
    // My Images
    // ==========================================================================

    async function loadMyImages() {
        elements.myImagesLoading.classList.remove('hidden');
        elements.myImagesEmpty.classList.add('hidden');
        elements.myImagesGrid.classList.add('hidden');

        try {
            const data = await api('/api/images/my');
            state.myImages = data.images;

            if (state.myImages.length === 0) {
                // Show placeholder images for demo
                state.myImages = MY_IMAGES_PLACEHOLDER;
                renderImageGrid(elements.myImagesGrid, state.myImages, false);
                elements.myImagesGrid.classList.remove('hidden');
            } else {
                renderImageGrid(elements.myImagesGrid, state.myImages, false);
                elements.myImagesGrid.classList.remove('hidden');
            }
        } catch (error) {
            console.error('Failed to load images:', error);
            // Show placeholder images for demo
            state.myImages = MY_IMAGES_PLACEHOLDER;
            renderImageGrid(elements.myImagesGrid, state.myImages, false);
            elements.myImagesGrid.classList.remove('hidden');
        } finally {
            elements.myImagesLoading.classList.add('hidden');
        }
    }

    // ==========================================================================
    // Shared Gallery Images
    // ==========================================================================

    async function loadSharedGalleryImages() {
        elements.sharedGalleryLoading.classList.remove('hidden');
        elements.sharedGalleryEmpty.classList.add('hidden');
        elements.sharedGalleryGrid.classList.add('hidden');

        try {
            const data = await api('/api/images/community');
            state.sharedGalleryImages = data.images;

            if (state.sharedGalleryImages.length === 0) {
                // Show placeholder images for demo
                state.sharedGalleryImages = COMMUNITY_IMAGES;
                renderImageGrid(elements.sharedGalleryGrid, state.sharedGalleryImages, true);
                elements.sharedGalleryGrid.classList.remove('hidden');
            } else {
                renderImageGrid(elements.sharedGalleryGrid, state.sharedGalleryImages, true);
                elements.sharedGalleryGrid.classList.remove('hidden');
            }
        } catch (error) {
            console.error('Failed to load shared gallery images:', error);
            // Show placeholder images for demo
            state.sharedGalleryImages = COMMUNITY_IMAGES;
            renderImageGrid(elements.sharedGalleryGrid, state.sharedGalleryImages, true);
            elements.sharedGalleryGrid.classList.remove('hidden');
        } finally {
            elements.sharedGalleryLoading.classList.add('hidden');
        }
    }

    // ==========================================================================
    // Usage Statistics
    // ==========================================================================

    async function loadUsageStats() {
        try {
            const data = await api('/api/usage');

            // Account Information
            if (elements.usageEmail) {
                elements.usageEmail.textContent = data.email || state.email || '—';
            }
            if (elements.usageUserId) {
                elements.usageUserId.textContent = data.user_id || state.userId || '—';
            }
            if (elements.usageAccountCreated) {
                elements.usageAccountCreated.textContent = data.account_created
                    ? formatDate(data.account_created)
                    : '—';
            }
            if (elements.usageLastActive) {
                elements.usageLastActive.textContent = data.last_active
                    ? formatDate(data.last_active)
                    : 'Just now';
            }

            // Generation Statistics
            if (elements.usageTotalImages) {
                elements.usageTotalImages.textContent = data.total_images || 0;
            }
            if (elements.usageSharedImages) {
                elements.usageSharedImages.textContent = data.shared_images || 0;
            }
            if (elements.usageTodayImages) {
                elements.usageTodayImages.textContent = data.today_images || 0;
            }
            if (elements.usageThisWeek) {
                elements.usageThisWeek.textContent = data.week_images || 0;
            }

            // Usage by Mode
            if (elements.usageTextToImage) {
                elements.usageTextToImage.textContent = data.text_to_image || 0;
            }
            if (elements.usageImageToImage) {
                elements.usageImageToImage.textContent = data.image_to_image || 0;
            }

            // Usage by Model
            if (elements.usageModelFlash) {
                elements.usageModelFlash.textContent = data.model_flash || 0;
            }
            if (elements.usageModelPro) {
                elements.usageModelPro.textContent = data.model_pro || 0;
            }

            // Rate Limits
            if (elements.usageRateMinute) {
                elements.usageRateMinute.textContent = `${data.rate_minute || 0} / 10`;
            }
            if (elements.usageRateHour) {
                elements.usageRateHour.textContent = `${data.rate_hour || 0} / 50`;
            }
            if (elements.usageRateDay) {
                elements.usageRateDay.textContent = `${data.rate_day || 0} / 200`;
            }

            // Storage
            const storageUsedMB = data.storage_used_bytes
                ? (data.storage_used_bytes / (1024 * 1024)).toFixed(1)
                : 0;
            const storageLimitMB = 1024; // 1 GB
            const storagePercent = Math.min((storageUsedMB / storageLimitMB) * 100, 100);

            if (elements.usageStorageUsed) {
                elements.usageStorageUsed.textContent = `${storageUsedMB} MB`;
            }
            if (elements.usageStorageLimit) {
                elements.usageStorageLimit.textContent = '1 GB';
            }
            if (elements.usageStorageBar) {
                elements.usageStorageBar.style.width = `${storagePercent}%`;
            }

        } catch (error) {
            console.error('Failed to load usage stats:', error);
            // Set defaults on error
            if (elements.usageEmail) {
                elements.usageEmail.textContent = state.email || '—';
            }
            if (elements.usageUserId) {
                elements.usageUserId.textContent = state.userId || '—';
            }
        }
    }

    // ==========================================================================
    // Image Grid Rendering
    // ==========================================================================

    function renderImageGrid(container, images, isCommunity) {
        container.innerHTML = '';

        images.forEach(image => {
            const card = document.createElement('div');
            card.className = 'image-card';
            card.dataset.imageId = image.id;
            card.dataset.community = isCommunity ? 'true' : 'false';

            const formattedDate = new Date(image.created_at).toLocaleDateString();
            const sharedBadge = !isCommunity && image.shared
                ? '<span class="shared-badge">Shared</span>'
                : '';

            const creatorInfo = isCommunity && image.creator
                ? `<span class="creator-badge">by ${escapeHtml(image.creator)}</span>`
                : sharedBadge;

            card.innerHTML = `
                <div class="image-card-thumb">
                    <img src="${escapeHtml(image.url)}" alt="Generated image" loading="lazy">
                </div>
                <div class="image-card-info">
                    <p class="image-card-prompt">${escapeHtml(image.prompt)}</p>
                    <div class="image-card-meta">
                        <span>${formattedDate}</span>
                        ${creatorInfo}
                    </div>
                </div>
            `;

            card.addEventListener('click', () => openImageModal(image, isCommunity));
            container.appendChild(card);
        });
    }

    // ==========================================================================
    // Image Modal
    // ==========================================================================

    function openImageModal(image, isSharedGallery) {
        state.currentImageId = image.id;
        state.currentImageData = image;

        elements.modalImage.src = image.url;
        elements.modalPrompt.textContent = image.prompt;
        elements.modalAspectRatio.textContent = image.aspect_ratio || '1:1';
        elements.modalResolution.textContent = image.resolution || '1K';
        elements.modalModel.textContent = MODEL_LABELS[image.model] || image.model || 'Gemini Flash';
        elements.modalStyle.textContent = STYLE_LABELS[image.style] || image.style || 'No Style';
        elements.modalWatermarks.textContent = formatWatermarks(image.watermarks);

        // Show source image if this was an image-to-image generation
        if (image.source_image_url) {
            elements.modalSourceRow.classList.remove('hidden');
            elements.modalSourceImage.src = image.source_image_url;
        } else {
            elements.modalSourceRow.classList.add('hidden');
        }

        elements.modalCreated.textContent = new Date(image.created_at).toLocaleString();

        if (isSharedGallery && image.creator) {
            elements.modalCreatorRow.classList.remove('hidden');
            elements.modalCreator.textContent = image.creator;
            elements.modalOwnerActions.classList.add('hidden');
        } else {
            elements.modalCreatorRow.classList.add('hidden');
            elements.modalOwnerActions.classList.remove('hidden');
            // Images are shared by default - button is for opting out
            updateShareButtonText(image.shared !== false);
        }

        elements.modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    function makeSimilarImage() {
        if (!state.currentImageData) return;

        const image = state.currentImageData;

        // Close modal
        closeModal();

        // Switch to generate tab
        switchTab('generate');

        // Populate form with image data
        elements.prompt.value = image.prompt || '';
        updateCharCount();

        // Set aspect ratio
        if (image.aspect_ratio && elements.aspectRatio) {
            elements.aspectRatio.value = image.aspect_ratio;
        }

        // Set resolution
        if (image.resolution && elements.resolution) {
            elements.resolution.value = image.resolution;
        }

        // Set model
        if (image.model && elements.model) {
            elements.model.value = image.model;
        }

        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Focus on prompt
        elements.prompt.focus();
    }

    function closeModal() {
        elements.modal.classList.add('hidden');
        document.body.style.overflow = '';
        state.currentImageId = null;
        state.currentImageData = null;
    }

    // ==========================================================================
    // Fullscreen Viewer
    // ==========================================================================

    function openFullscreenViewer() {
        if (!state.currentImageData) return;

        // Set the image
        elements.fullscreenImage.src = state.currentImageData.url;

        // Update counter based on which gallery we're in
        const currentImages = getCurrentImageList();
        const currentIndex = currentImages.findIndex(img => img.id === state.currentImageId);

        if (currentIndex >= 0 && currentImages.length > 0) {
            elements.fullscreenCounter.textContent = `${currentIndex + 1} / ${currentImages.length}`;
            // Show/hide nav buttons based on position
            elements.fullscreenPrev.style.visibility = currentIndex > 0 ? 'visible' : 'hidden';
            elements.fullscreenNext.style.visibility = currentIndex < currentImages.length - 1 ? 'visible' : 'hidden';
        } else {
            elements.fullscreenCounter.textContent = '1 / 1';
            elements.fullscreenPrev.style.visibility = 'hidden';
            elements.fullscreenNext.style.visibility = 'hidden';
        }

        // Show the viewer
        elements.fullscreenViewer.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    function closeFullscreenViewer() {
        elements.fullscreenViewer.classList.add('hidden');
        // Only restore overflow if modal is also closed
        if (elements.modal.classList.contains('hidden')) {
            document.body.style.overflow = '';
        }
    }

    function getCurrentImageList() {
        // Return the appropriate image list based on current tab
        if (state.currentTab === 'my-images') {
            return state.myImages;
        } else if (state.currentTab === 'shared-gallery') {
            return state.sharedGalleryImages;
        }
        return [];
    }

    function navigateFullscreen(direction) {
        const currentImages = getCurrentImageList();
        if (currentImages.length === 0) return;

        const currentIndex = currentImages.findIndex(img => img.id === state.currentImageId);
        if (currentIndex < 0) return;

        let newIndex;
        if (direction === 'prev') {
            newIndex = currentIndex - 1;
            if (newIndex < 0) return;
        } else {
            newIndex = currentIndex + 1;
            if (newIndex >= currentImages.length) return;
        }

        // Update state and UI
        const newImage = currentImages[newIndex];
        state.currentImageId = newImage.id;
        state.currentImageData = newImage;

        // Update fullscreen image
        elements.fullscreenImage.src = newImage.url;

        // Update counter
        elements.fullscreenCounter.textContent = `${newIndex + 1} / ${currentImages.length}`;

        // Update nav button visibility
        elements.fullscreenPrev.style.visibility = newIndex > 0 ? 'visible' : 'hidden';
        elements.fullscreenNext.style.visibility = newIndex < currentImages.length - 1 ? 'visible' : 'hidden';

        // Also update the modal behind it
        updateModalContent(newImage);
    }

    function updateModalContent(image) {
        // Update modal image and details
        elements.modalImage.src = image.url;
        elements.modalPrompt.textContent = image.prompt || 'No prompt available';
        elements.modalAspectRatio.textContent = image.aspect_ratio || '1:1';
        elements.modalResolution.textContent = image.resolution || '1K';
        elements.modalModel.textContent = MODEL_LABELS[image.model] || image.model || 'Unknown';
        elements.modalStyle.textContent = STYLE_LABELS[image.style] || image.style || 'None';
        elements.modalWatermarks.textContent = formatWatermarks(image.watermarks);
        elements.modalCreated.textContent = formatDate(image.created_at);

        // Update source image if available
        if (image.source_image_url && elements.modalSourceRow) {
            elements.modalSourceRow.classList.remove('hidden');
            elements.modalSourceImage.src = image.source_image_url;
        } else if (elements.modalSourceRow) {
            elements.modalSourceRow.classList.add('hidden');
        }

        // Update share button text
        updateShareButtonText(image.shared);
    }

    function downloadFullscreenImage() {
        if (!state.currentImageData) return;

        const link = document.createElement('a');
        link.href = state.currentImageData.url;

        // Generate filename from prompt or use default
        const prompt = state.currentImageData.prompt || 'nasa-ai-image';
        const cleanPrompt = prompt.slice(0, 50).replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '-').toLowerCase();
        link.download = `${cleanPrompt}-${state.currentImageId}.png`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    function updateShareButtonText(isShared) {
        elements.modalShareText.textContent = isShared
            ? 'Remove from Shared Gallery'
            : 'Share to Shared Gallery';
    }

    function formatWatermarks(watermarks) {
        if (!watermarks || watermarks.length === 0) return 'NASA';

        const labels = {
            nasa: 'NASA',
            internal: 'Internal Use Only',
            no_distribute: 'Do Not Distribute',
            user_footer: 'User & Timestamp'
        };

        return watermarks.map(w => labels[w] || w).join(', ');
    }

    async function toggleShareImage() {
        if (!state.currentImageId) return;

        // Skip for demo images
        if (state.currentImageId.startsWith('demo-') || state.currentImageId.startsWith('my-')) {
            alert('Demo images cannot be modified');
            return;
        }

        try {
            const data = await api(`/api/images/${state.currentImageId}/share`, {
                method: 'POST'
            });

            updateShareButtonText(data.shared);

            // Update local state
            const image = state.myImages.find(img => img.id === state.currentImageId);
            if (image) {
                image.shared = data.shared;
            }

            // Refresh grid if visible
            if (state.currentTab === 'my-images') {
                renderImageGrid(elements.myImagesGrid, state.myImages, false);
            }

        } catch (error) {
            alert('Failed to update sharing: ' + error.message);
        }
    }

    async function deleteImage() {
        if (!state.currentImageId) return;

        // Skip for demo images
        if (state.currentImageId.startsWith('demo-') || state.currentImageId.startsWith('my-')) {
            alert('Demo images cannot be deleted');
            return;
        }

        if (!confirm('Are you sure you want to delete this image? This cannot be undone.')) {
            return;
        }

        try {
            await api(`/api/images/${state.currentImageId}`, {
                method: 'DELETE'
            });

            // Remove from local state
            state.myImages = state.myImages.filter(img => img.id !== state.currentImageId);

            closeModal();

            // Refresh grid
            if (state.myImages.length === 0) {
                elements.myImagesEmpty.classList.remove('hidden');
                elements.myImagesGrid.classList.add('hidden');
            } else {
                renderImageGrid(elements.myImagesGrid, state.myImages, false);
            }

        } catch (error) {
            alert('Failed to delete image: ' + error.message);
        }
    }

    // ==========================================================================
    // Utility Functions
    // ==========================================================================

    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function capitalizeFirst(str) {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    function formatDate(dateStr) {
        if (!dateStr) return '—';
        try {
            const date = new Date(dateStr);
            return date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return dateStr;
        }
    }

    function updateCharCount() {
        const count = elements.prompt.value.length;
        elements.charCount.textContent = count;

        if (count > 1000) {
            elements.charCount.style.color = 'var(--error)';
        } else if (count > 800) {
            elements.charCount.style.color = 'var(--warning)';
        } else {
            elements.charCount.style.color = '';
        }
    }

    // ==========================================================================
    // Event Listeners
    // ==========================================================================

    function initEventListeners() {
        // Login form
        elements.loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            hideError(elements.loginError);
            await login(elements.emailInput.value, elements.passwordInput.value);
        });

        // Logout
        elements.logoutBtn.addEventListener('click', logout);

        // Navigation
        elements.navItems.forEach(item => {
            item.addEventListener('click', () => {
                const tab = item.dataset.tab;
                if (tab) {
                    switchTab(tab);
                }
            });
        });

        // Empty state buttons
        document.querySelectorAll('[data-tab]').forEach(btn => {
            if (!btn.classList.contains('nav-item')) {
                btn.addEventListener('click', () => {
                    switchTab(btn.dataset.tab);
                });
            }
        });

        // Generate form
        elements.prompt.addEventListener('input', updateCharCount);
        elements.generateBtn.addEventListener('click', generateImage);

        // Keyboard shortcut for generate (Ctrl/Cmd + Enter)
        elements.prompt.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                generateImage();
            }
        });

        // Watermark chips
        elements.watermarkChips.forEach(chip => {
            chip.addEventListener('click', () => {
                const checkbox = chip.querySelector('input[type="checkbox"]');
                if (checkbox && !checkbox.disabled) {
                    checkbox.checked = !checkbox.checked;
                    updateWatermarkChip(chip);
                }
            });
        });

        // Result actions (opt-out model - images are shared by default)
        elements.shareResultBtn.addEventListener('click', async () => {
            if (state.currentImageId) {
                try {
                    const data = await api(`/api/images/${state.currentImageId}/share`, {
                        method: 'POST'
                    });
                    // Toggle between shared/not shared
                    elements.shareResultBtn.textContent = data.shared
                        ? 'Remove from Shared Gallery'
                        : 'Share to Shared Gallery';
                } catch (error) {
                    alert('Failed to update sharing: ' + error.message);
                }
            }
        });

        elements.generateAnotherBtn.addEventListener('click', () => {
            elements.resultPreview.classList.add('hidden');
            elements.prompt.value = '';
            updateCharCount();
            elements.prompt.focus();
        });

        // Batch generate another button
        if (elements.batchGenerateAnotherBtn) {
            elements.batchGenerateAnotherBtn.addEventListener('click', () => {
                elements.batchResults.classList.add('hidden');
                elements.prompt.focus();
            });
        }

        // Modal
        elements.modalClose.addEventListener('click', closeModal);
        elements.modalBackdrop.addEventListener('click', closeModal);
        elements.modalShareBtn.addEventListener('click', toggleShareImage);
        elements.modalDeleteBtn.addEventListener('click', deleteImage);
        elements.modalSimilarBtn.addEventListener('click', makeSimilarImage);

        // View Image button - open fullscreen viewer
        if (elements.modalViewBtn) {
            elements.modalViewBtn.addEventListener('click', openFullscreenViewer);
        }

        // Fullscreen viewer controls
        if (elements.fullscreenClose) {
            elements.fullscreenClose.addEventListener('click', closeFullscreenViewer);
        }
        if (elements.fullscreenPrev) {
            elements.fullscreenPrev.addEventListener('click', () => navigateFullscreen('prev'));
        }
        if (elements.fullscreenNext) {
            elements.fullscreenNext.addEventListener('click', () => navigateFullscreen('next'));
        }
        if (elements.fullscreenDownload) {
            elements.fullscreenDownload.addEventListener('click', downloadFullscreenImage);
        }

        // Close fullscreen viewer on backdrop click
        if (elements.fullscreenViewer) {
            elements.fullscreenViewer.addEventListener('click', (e) => {
                // Only close if clicking on the backdrop, not on toolbar or image
                if (e.target === elements.fullscreenViewer || e.target.classList.contains('fullscreen-image-container')) {
                    closeFullscreenViewer();
                }
            });
        }

        // Keyboard navigation for fullscreen viewer and modal
        document.addEventListener('keydown', (e) => {
            // Handle fullscreen viewer first (it's on top)
            if (elements.fullscreenViewer && !elements.fullscreenViewer.classList.contains('hidden')) {
                if (e.key === 'Escape') {
                    closeFullscreenViewer();
                } else if (e.key === 'ArrowLeft') {
                    navigateFullscreen('prev');
                } else if (e.key === 'ArrowRight') {
                    navigateFullscreen('next');
                }
                return;
            }

            // Handle modal
            if (e.key === 'Escape' && !elements.modal.classList.contains('hidden')) {
                closeModal();
            }
        });

        // Mode tabs (Text-to-Image / Image-to-Image)
        elements.modeTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const mode = tab.dataset.mode;
                if (mode) {
                    switchMode(mode);
                }
            });
        });

        // Image upload - click to browse
        elements.uploadArea.addEventListener('click', () => {
            elements.imageUpload.click();
        });

        // Image upload - file input change (supports multiple files)
        elements.imageUpload.addEventListener('change', (e) => {
            if (e.target.files && e.target.files.length > 0) {
                handleMultipleImageUpload(e.target.files);
            }
        });

        // Image upload - drag and drop (supports multiple files)
        elements.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.stopPropagation();
            elements.uploadArea.classList.add('drag-over');
        });

        elements.uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            e.stopPropagation();
            elements.uploadArea.classList.remove('drag-over');
        });

        elements.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            elements.uploadArea.classList.remove('drag-over');
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                handleMultipleImageUpload(e.dataTransfer.files);
            }
        });
    }

    // ==========================================================================
    // Initialization
    // ==========================================================================

    function init() {
        initEventListeners();
        checkAuthStatus();
    }

    // Start the application
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
