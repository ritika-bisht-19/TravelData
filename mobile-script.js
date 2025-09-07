// NATPAC TravelData - Mobile App JavaScript
class TravelDataApp {
    constructor() {
        this.trips = this.loadTrips();
        this.currentView = 'dashboard';
        this.currentTrip = null;
        this.isConsentGiven = this.loadConsent();
        this.theme = this.loadTheme();
        this.init();
    }

    init() {
        this.applyTheme();
        this.bindEvents();
        this.checkConsent();
        this.renderDashboard();
        this.updateStats();
        this.startLocationTracking();
        this.updateTime();
        this.initAdvancedFeatures();
    }

    // Event Binding
    bindEvents() {
        // Consent handling
        const acceptBtn = document.getElementById('acceptConsent');
        const declineBtn = document.getElementById('declineConsent');
        if (acceptBtn) acceptBtn.addEventListener('click', () => this.handleConsent(true));
        if (declineBtn) declineBtn.addEventListener('click', () => this.handleConsent(false));

        // Bottom navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const view = e.currentTarget.dataset.view;
                if (view) this.showView(view);
            });
        });

        // Theme toggle
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) themeToggle.addEventListener('click', () => this.toggleTheme());

        // Quick actions
        const startTripBtn = document.getElementById('startTripBtn');
        const autoDetectBtn = document.getElementById('autoDetectBtn');
        if (startTripBtn) startTripBtn.addEventListener('click', () => this.startTrip());
        if (autoDetectBtn) autoDetectBtn.addEventListener('click', () => this.autoDetectTrip());

        // Trip form handling
        const tripForm = document.getElementById('tripDataForm');
        if (tripForm) {
            tripForm.addEventListener('submit', (e) => this.handleTripSubmit(e));
        }

        // Transport mode selection
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                document.getElementById('selectedMode').value = e.currentTarget.dataset.mode;
            });
        });

        // Counter buttons
        const decreaseBtn = document.getElementById('decreaseTravelers');
        const increaseBtn = document.getElementById('increaseTravelers');
        if (decreaseBtn) decreaseBtn.addEventListener('click', () => this.adjustTravelerCount(-1));
        if (increaseBtn) increaseBtn.addEventListener('click', () => this.adjustTravelerCount(1));

        // Location detection buttons
        const detectOriginBtn = document.getElementById('detectOrigin');
        const detectDestinationBtn = document.getElementById('detectDestination');
        if (detectOriginBtn) detectOriginBtn.addEventListener('click', () => this.detectLocation('origin'));
        if (detectDestinationBtn) detectDestinationBtn.addEventListener('click', () => this.detectLocation('destination'));

        // Save trip data
        const saveTripBtn = document.getElementById('saveTripData');
        if (saveTripBtn) saveTripBtn.addEventListener('click', () => this.saveTripData());

        // Back buttons
        const backFromLogging = document.getElementById('backFromLogging');
        const backFromHistory = document.getElementById('backFromHistory');
        const backFromSettings = document.getElementById('backFromSettings');
        if (backFromLogging) backFromLogging.addEventListener('click', () => this.showView('dashboard'));
        if (backFromHistory) backFromHistory.addEventListener('click', () => this.showView('dashboard'));
        if (backFromSettings) backFromSettings.addEventListener('click', () => this.showView('dashboard'));
    }

    // Consent Management
    checkConsent() {
        if (!this.isConsentGiven) {
            document.getElementById('consentBanner').style.display = 'flex';
        }
    }

    handleConsent(accepted) {
        this.isConsentGiven = accepted;
        localStorage.setItem('natpac_consent', JSON.stringify(accepted));
        document.getElementById('consentBanner').style.display = 'none';
        
        if (accepted) {
            this.showNotification('Thank you! Data collection enabled for transportation planning.', 'success');
        } else {
            this.showNotification('Data collection disabled. Limited functionality available.', 'info');
        }
    }

    loadConsent() {
        const saved = localStorage.getItem('natpac_consent');
        return saved ? JSON.parse(saved) : false;
    }

    // Location and Time Functions
    startLocationTracking() {
        if (this.isConsentGiven && navigator.geolocation) {
            navigator.geolocation.watchPosition(
                (position) => {
                    this.currentLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        timestamp: new Date()
                    };
                    this.updateLocationDisplay();
                },
                (error) => console.log('Location error:', error),
                { enableHighAccuracy: true, maximumAge: 30000, timeout: 27000 }
            );
        }
    }

    updateLocationDisplay() {
        const locationEl = document.getElementById('currentLocation');
        if (locationEl && this.currentLocation) {
            locationEl.textContent = `${this.currentLocation.lat.toFixed(4)}, ${this.currentLocation.lng.toFixed(4)}`;
        }
    }

    updateTime() {
        const timeEl = document.getElementById('currentTime');
        if (timeEl) {
            const now = new Date();
            timeEl.textContent = now.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
        }
        setTimeout(() => this.updateTime(), 1000);
    }

    // Trip Management
    startTrip() {
        this.showView('tripLogging');
        this.generateTripNumber();
        this.setCurrentTime();
    }

    autoDetectTrip() {
        this.showNotification('Auto-detecting trip details...', 'info');
        this.startTrip();
        
        // Simulate auto-detection
        setTimeout(() => {
            const modeEl = document.getElementById('detectedMode');
            if (modeEl) modeEl.textContent = 'Walking';
            this.showNotification('Transport mode detected: Walking', 'success');
        }, 2000);
    }

    generateTripNumber() {
        const tripNumber = Date.now();
        const tripNumberEl = document.getElementById('tripNumber');
        if (tripNumberEl) tripNumberEl.value = tripNumber;
    }

    setCurrentTime() {
        const now = new Date();
        const timeString = now.toTimeString().slice(0, 5);
        const startTimeEl = document.getElementById('startTime');
        if (startTimeEl) startTimeEl.value = timeString;
    }

    handleTripSubmit(e) {
        e.preventDefault();
        this.saveTripData();
    }

    saveTripData() {
        const formData = new FormData(document.getElementById('tripDataForm'));
        const tripData = {
            id: Date.now().toString(),
            tripNumber: formData.get('tripNumber'),
            origin: formData.get('origin'),
            destination: formData.get('destination'),
            startTime: formData.get('startTime'),
            endTime: formData.get('endTime'),
            transportMode: formData.get('transportMode'),
            travelerCount: formData.get('travelerCount'),
            travelerDetails: formData.get('travelerDetails'),
            purpose: formData.get('tripPurpose'),
            notes: formData.get('notes'),
            timestamp: new Date().toISOString()
        };

        // Validate required fields
        if (!tripData.origin || !tripData.destination || !tripData.transportMode || !tripData.purpose) {
            this.showNotification('Please fill in all required fields', 'error');
            return;
        }

        this.trips.push(tripData);
        this.saveTrips();
        this.showNotification('Trip data saved successfully!', 'success');
        this.showView('dashboard');
        this.renderDashboard();
        this.updateStats();
    }

    adjustTravelerCount(delta) {
        const input = document.getElementById('travelerCount');
        if (input) {
            const current = parseInt(input.value) || 1;
            const newValue = Math.max(1, Math.min(20, current + delta));
            input.value = newValue;
        }
    }

    detectLocation(type) {
        if (navigator.geolocation) {
            this.showNotification('Detecting location...', 'info');
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const lat = position.coords.latitude.toFixed(4);
                    const lng = position.coords.longitude.toFixed(4);
                    const locationText = `${lat}, ${lng}`;
                    
                    const input = document.getElementById(type);
                    if (input) input.value = locationText;
                    
                    this.showNotification('Location detected!', 'success');
                },
                (error) => {
                    this.showNotification('Could not detect location', 'error');
                }
            );
        } else {
            this.showNotification('Geolocation not supported', 'error');
        }
    }

    // View Management
    showView(viewName) {
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            if (item.dataset.view === viewName) {
                item.classList.add('active');
            }
        });

        // Show view
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });
        
        const targetView = document.getElementById(viewName + 'View');
        if (targetView) {
            targetView.classList.add('active');
        }

        // Special handling for different views
        if (viewName === 'tripHistory') {
            this.renderTripHistory();
        }
    }

    renderDashboard() {
        const recentTripsEl = document.getElementById('recentTripsList');
        if (recentTripsEl) {
            if (this.trips.length === 0) {
                recentTripsEl.innerHTML = `
                    <div style="text-align: center; padding: 2rem; color: rgba(255,255,255,0.8);">
                        <i class="fas fa-route" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                        <h3>No trips recorded yet</h3>
                        <p>Start tracking your travels with NATPAC TravelData</p>
                    </div>
                `;
            } else {
                recentTripsEl.innerHTML = this.trips.slice(-3).reverse().map(trip => this.createTripCard(trip)).join('');
            }
        }
    }

    renderTripHistory() {
        const historyList = document.getElementById('tripHistoryList');
        if (historyList) {
            if (this.trips.length === 0) {
                historyList.innerHTML = `
                    <div style="text-align: center; padding: 2rem; color: #718096;">
                        <i class="fas fa-history" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                        <h3>No trip history</h3>
                        <p>Your recorded trips will appear here</p>
                    </div>
                `;
            } else {
                historyList.innerHTML = this.trips.slice().reverse().map(trip => this.createHistoryCard(trip)).join('');
            }
        }
    }

    createTripCard(trip) {
        return `
            <div class="trip-card" style="background: rgba(255,255,255,0.95); border-radius: 12px; padding: 1rem; margin-bottom: 1rem; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem;">
                    <div>
                        <h4 style="margin: 0; color: #2d3748; font-size: 1rem;">${trip.origin} → ${trip.destination}</h4>
                        <p style="margin: 0; color: #718096; font-size: 0.9rem;">${this.getTransportModeIcon(trip.transportMode)} ${trip.transportMode || 'Unknown mode'}</p>
                    </div>
                    <span style="background: #667eea; color: white; padding: 0.25rem 0.5rem; border-radius: 12px; font-size: 0.8rem;">
                        ${trip.purpose || 'General'}
                    </span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; color: #718096;">
                    <span><i class="fas fa-clock"></i> ${trip.startTime || 'N/A'}</span>
                    <span><i class="fas fa-users"></i> ${trip.travelerCount || 1} traveler(s)</span>
                </div>
            </div>
        `;
    }

    createHistoryCard(trip) {
        const date = new Date(trip.timestamp).toLocaleDateString();
        return `
            <div style="background: white; border-radius: 12px; padding: 1rem; margin-bottom: 1rem; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.75rem;">
                    <div>
                        <h4 style="margin: 0; color: #2d3748;">${trip.origin} → ${trip.destination}</h4>
                        <p style="margin: 0.25rem 0 0 0; color: #718096; font-size: 0.9rem;">${this.getTransportModeIcon(trip.transportMode)} ${trip.transportMode}</p>
                    </div>
                    <div style="text-align: right;">
                        <div style="background: #667eea; color: white; padding: 0.25rem 0.5rem; border-radius: 12px; font-size: 0.8rem; margin-bottom: 0.25rem;">
                            ${trip.purpose}
                        </div>
                        <div style="font-size: 0.8rem; color: #718096;">${date}</div>
                    </div>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1rem; font-size: 0.8rem; color: #718096;">
                    <div><i class="fas fa-clock"></i> ${trip.startTime}</div>
                    <div><i class="fas fa-users"></i> ${trip.travelerCount} traveler(s)</div>
                    <div><i class="fas fa-hashtag"></i> #${trip.tripNumber}</div>
                </div>
            </div>
        `;
    }

    getTransportModeIcon(mode) {
        const icons = {
            walking: '<i class="fas fa-walking"></i>',
            car: '<i class="fas fa-car"></i>',
            bus: '<i class="fas fa-bus"></i>',
            train: '<i class="fas fa-train"></i>',
            bike: '<i class="fas fa-bicycle"></i>',
            other: '<i class="fas fa-ellipsis-h"></i>'
        };
        return icons[mode] || '<i class="fas fa-question"></i>';
    }

    updateStats() {
        const totalTripsEl = document.getElementById('totalTrips');
        const totalDistanceEl = document.getElementById('totalDistance');
        const transportModesEl = document.getElementById('transportModes');

        if (totalTripsEl) totalTripsEl.textContent = this.trips.length;
        if (totalDistanceEl) totalDistanceEl.textContent = Math.floor(Math.random() * 500 + this.trips.length * 25); // Simulated
        if (transportModesEl) {
            const modes = new Set(this.trips.map(trip => trip.transportMode).filter(Boolean));
            transportModesEl.textContent = modes.size;
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 100px;
            left: 50%;
            transform: translateX(-50%);
            background: ${type === 'success' ? '#51cf66' : type === 'error' ? '#ff6b6b' : '#667eea'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 12px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
            z-index: 4000;
            animation: slideDown 0.3s ease-in-out;
            max-width: 90%;
            text-align: center;
            font-weight: 500;
        `;
        notification.textContent = message;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideUp 0.3s ease-in-out';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Data Persistence
    saveTrips() {
        localStorage.setItem('natpac_trips', JSON.stringify(this.trips));
    }

    loadTrips() {
        const saved = localStorage.getItem('natpac_trips');
        return saved ? JSON.parse(saved) : [];
    }

    // Theme Management
    loadTheme() {
        const saved = localStorage.getItem('natpac_theme');
        return saved || 'light';
    }

    saveTheme() {
        localStorage.setItem('natpac_theme', this.theme);
    }

    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.theme);
        this.updateThemeIcon();
    }

    toggleTheme() {
        this.theme = this.theme === 'light' ? 'dark' : 'light';
        this.saveTheme();
        this.applyTheme();
        this.showNotification(`Switched to ${this.theme} mode`, 'success');
    }

    updateThemeIcon() {
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            const icon = themeToggle.querySelector('i');
            if (icon) {
                icon.className = this.theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
            }
        }
    }

    // Advanced Features
    initAdvancedFeatures() {
        this.initParallaxEffect();
        this.initSwipeGestures();
        this.initVoiceCommands();
        this.initPWAFeatures();
    }

    initParallaxEffect() {
        // Removed parallax effect to keep header fixed
        return;
    }

    initSwipeGestures() {
        let startX, startY, endX, endY;
        
        document.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
        });

        document.addEventListener('touchend', (e) => {
            endX = e.changedTouches[0].clientX;
            endY = e.changedTouches[0].clientY;
            this.handleSwipe(startX, startY, endX, endY);
        });
    }

    handleSwipe(startX, startY, endX, endY) {
        const deltaX = endX - startX;
        const deltaY = endY - startY;
        const minSwipeDistance = 100;

        if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > minSwipeDistance) {
            if (deltaX > 0) {
                // Swipe right - go back
                if (this.currentView !== 'dashboard') {
                    this.showView('dashboard');
                }
            } else {
                // Swipe left - next view
                this.showNextView();
            }
        }
    }

    showNextView() {
        const views = ['dashboard', 'tripHistory', 'tripLogging', 'analytics', 'settings'];
        const currentIndex = views.indexOf(this.currentView);
        const nextIndex = (currentIndex + 1) % views.length;
        this.showView(views[nextIndex]);
    }

    initVoiceCommands() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = 'en-US';

            this.recognition.onresult = (event) => {
                const command = event.results[0][0].transcript.toLowerCase();
                this.handleVoiceCommand(command);
            };

            // Add voice command button
            this.addVoiceCommandButton();
        }
    }

    handleVoiceCommand(command) {
        if (command.includes('start trip')) {
            this.startTrip();
            this.showNotification('Voice command: Starting new trip', 'success');
        } else if (command.includes('show history')) {
            this.showView('tripHistory');
            this.showNotification('Voice command: Showing trip history', 'success');
        } else if (command.includes('dark mode') || command.includes('light mode')) {
            this.toggleTheme();
        } else {
            this.showNotification('Voice command not recognized', 'info');
        }
    }

    addVoiceCommandButton() {
        const headerActions = document.querySelector('.header-actions');
        if (headerActions) {
            const voiceBtn = document.createElement('button');
            voiceBtn.className = 'voice-btn';
            voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
            voiceBtn.addEventListener('click', () => {
                this.recognition.start();
                this.showNotification('Listening for voice command...', 'info');
            });
            headerActions.insertBefore(voiceBtn, headerActions.firstChild);
        }
    }

    initPWAFeatures() {
        // Service Worker registration
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js').catch(() => {
                console.log('Service Worker registration failed');
            });
        }

        // Install prompt
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.showInstallPrompt();
        });
    }

    showInstallPrompt() {
        const installBanner = document.createElement('div');
        installBanner.className = 'install-banner';
        installBanner.innerHTML = `
            <div class="install-content">
                <i class="fas fa-download"></i>
                <span>Install TravelData app for better experience</span>
                <button class="install-btn" id="installApp">Install</button>
                <button class="dismiss-btn" id="dismissInstall">×</button>
            </div>
        `;
        document.body.appendChild(installBanner);

        document.getElementById('installApp').addEventListener('click', () => {
            if (this.deferredPrompt) {
                this.deferredPrompt.prompt();
                this.deferredPrompt.userChoice.then(() => {
                    this.deferredPrompt = null;
                    installBanner.remove();
                });
            }
        });

        document.getElementById('dismissInstall').addEventListener('click', () => {
            installBanner.remove();
        });
    }
}

// Add CSS animations for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from { transform: translate(-50%, -100%); opacity: 0; }
        to { transform: translate(-50%, 0); opacity: 1; }
    }
    
    @keyframes slideUp {
        from { transform: translate(-50%, 0); opacity: 1; }
        to { transform: translate(-50%, -100%); opacity: 0; }
    }

    .mode-btn.active {
        background: #667eea !important;
        color: white !important;
    }

    .mode-btn {
        background: #f7fafc;
        border: 2px solid #e2e8f0;
        border-radius: 12px;
        padding: 1rem;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.5rem;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 0.9rem;
        font-weight: 500;
        color: #2d3748;
    }

    .mode-btn:hover {
        border-color: #667eea;
        background: #edf2f7;
    }

    .transport-modes {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 0.75rem;
        margin-top: 0.5rem;
    }

    .input-group {
        margin-bottom: 1.5rem;
        position: relative;
    }

    .input-group label {
        display: block;
        margin-bottom: 0.5rem;
        font-weight: 600;
        color: #2d3748;
        font-size: 0.9rem;
    }

    .input-group input,
    .input-group select,
    .input-group textarea {
        width: 100%;
        padding: 0.75rem;
        border: 2px solid #e2e8f0;
        border-radius: 8px;
        font-size: 1rem;
        transition: border-color 0.3s ease;
        background: white;
    }

    .input-group input:focus,
    .input-group select:focus,
    .input-group textarea:focus {
        outline: none;
        border-color: #667eea;
        box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }

    .location-btn {
        position: absolute;
        right: 8px;
        top: 32px;
        width: 36px;
        height: 36px;
        border: none;
        background: #667eea;
        color: white;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.3s ease;
    }

    .location-btn:hover {
        background: #5a67d8;
        transform: scale(1.05);
    }

    .counter-input {
        display: flex;
        align-items: center;
        gap: 1rem;
    }

    .counter-btn {
        width: 40px;
        height: 40px;
        border: 2px solid #e2e8f0;
        background: white;
        border-radius: 8px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #667eea;
        font-weight: bold;
        transition: all 0.3s ease;
    }

    .counter-btn:hover {
        border-color: #667eea;
        background: #f7fafc;
    }

    .counter-input input {
        text-align: center;
        font-weight: 600;
        flex: 1;
    }

    .form-section {
        background: white;
        border-radius: 12px;
        padding: 1.5rem;
        margin-bottom: 1rem;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .form-section h3 {
        margin: 0 0 1rem 0;
        color: #2d3748;
        font-size: 1.1rem;
        font-weight: 600;
        border-bottom: 2px solid #f7fafc;
        padding-bottom: 0.5rem;
    }

    .input-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1rem;
    }

    .trip-form-container {
        padding: 1rem;
    }

    .auto-detected-section {
        background: linear-gradient(135deg, #667eea, #764ba2);
        border-radius: 12px;
        padding: 1.5rem;
        margin-bottom: 1rem;
        color: white;
    }

    .section-title {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-weight: 600;
        margin-bottom: 1rem;
        font-size: 1rem;
    }

    .detected-info {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
    }

    .info-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: rgba(255, 255, 255, 0.1);
        padding: 0.75rem;
        border-radius: 8px;
        font-size: 0.9rem;
    }

    .info-item .label {
        font-weight: 500;
    }

    .info-item .value {
        font-weight: 600;
    }

    .view-header {
        display: flex;
        align-items: center;
        gap: 1rem;
        padding: 1rem;
        background: rgba(255, 255, 255, 0.95);
        backdrop-filter: blur(10px);
        margin: -1rem -1rem 1rem -1rem;
        border-radius: 0 0 12px 12px;
    }

    .back-btn, .save-btn {
        width: 40px;
        height: 40px;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
    }

    .back-btn {
        background: #f7fafc;
        color: #718096;
    }

    .save-btn {
        background: #51cf66;
        color: white;
    }

    .back-btn:hover {
        background: #e2e8f0;
        color: #2d3748;
    }

    .save-btn:hover {
        background: #40c057;
        transform: scale(1.05);
    }

    .view-header h2 {
        flex: 1;
        margin: 0;
        color: #2d3748;
        font-size: 1.25rem;
        font-weight: 600;
    }

    @media (max-width: 480px) {
        .transport-modes {
            grid-template-columns: repeat(2, 1fr);
        }
        
        .input-row {
            grid-template-columns: 1fr;
        }
    }
`;
document.head.appendChild(style);

// Initialize the app
const app = new TravelDataApp();

// Add sample data for demonstration
if (app.trips.length === 0) {
    const sampleTrips = [
        {
            id: '1',
            tripNumber: '1725711323000',
            origin: 'Thiruvananthapuram Central',
            destination: 'Kochi Marine Drive',
            transportMode: 'car',
            purpose: 'work',
            startTime: '09:30',
            endTime: '12:45',
            travelerCount: 2,
            travelerDetails: 'Adults: 2',
            notes: 'Business meeting at InfoPark',
            timestamp: new Date(Date.now() - 86400000).toISOString() // Yesterday
        },
        {
            id: '2', 
            tripNumber: '1725724923000',
            origin: 'Kochi Metro Station',
            destination: 'Kozhikode Beach',
            transportMode: 'bus',
            purpose: 'recreation',
            startTime: '14:15',
            endTime: '18:30',
            travelerCount: 1,
            travelerDetails: 'Adult: 1',
            notes: 'Weekend leisure trip',
            timestamp: new Date(Date.now() - 43200000).toISOString() // 12 hours ago
        },
        {
            id: '3',
            tripNumber: '1725731523000',
            origin: 'Home',
            destination: 'Local Market',
            transportMode: 'walking',
            purpose: 'shopping',
            startTime: '10:00',
            endTime: '11:30',
            travelerCount: 3,
            travelerDetails: 'Adults: 2, Children: 1',
            notes: 'Weekly grocery shopping',
            timestamp: new Date().toISOString() // Today
        }
    ];
    
    app.trips = sampleTrips;
    app.saveTrips();
    app.renderDashboard();
    app.updateStats();
}
