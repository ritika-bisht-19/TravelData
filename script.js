// NATPAC TravelData - Mobile App JavaScript
class TravelDataApp {
    constructor() {
        this.trips = this.loadTrips();
        this.currentView = 'dashboard';
        this.currentTrip = null;
        this.isConsentGiven = this.loadConsent();
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkConsent();
        this.renderDashboard();
        this.updateStats();
        this.startLocationTracking();
        this.updateTime();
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

        // Quick actions
        const startTripBtn = document.getElementById('startTripBtn');
        const autoDetectBtn = document.getElementById('autoDetectBtn');
        if (startTripBtn) startTripBtn.addEventListener('click', () => this.startTrip());
        if (autoDetectBtn) autoDetectBtn.addEventListener('click', () => this.autoDetectTrip());

        // Forms
        document.getElementById('tripForm').addEventListener('submit', (e) => this.handleTripSubmit(e));
        document.getElementById('editTripForm').addEventListener('submit', (e) => this.handleEditTripSubmit(e));
        document.getElementById('cancelTrip').addEventListener('click', () => this.showDashboard());

        // Trip actions
        document.getElementById('editTripBtn').addEventListener('click', () => this.showEditTripView());

        // Photo modal
        document.getElementById('closePhotoModal').addEventListener('click', () => this.closePhotoModal());
        document.getElementById('capturePhoto').addEventListener('click', () => this.capturePhoto());
        document.getElementById('selectPhoto').addEventListener('click', () => this.selectPhoto());
        document.getElementById('photoInput').addEventListener('change', (e) => this.handlePhotoSelect(e));

        // Date validation
        document.getElementById('startDate').addEventListener('change', () => this.validateDates());
        document.getElementById('endDate').addEventListener('change', () => this.validateDates());
    }

    // View Management
    showView(viewId) {
        document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
        document.getElementById(viewId).classList.add('active');
        this.currentView = viewId;
    }

    showDashboard() {
        this.showView('dashboardView');
        this.renderDashboard();
        this.updateStats();
    }

    showAddTripView() {
        this.showView('addTripView');
        this.resetTripForm();
    }

    showTripDetails(tripId) {
        this.showView('tripDetailsView');
        this.renderTripDetails(tripId);
    }

    showEditTripView() {
        this.showView('editTripView');
        this.populateEditForm(this.editingTripId);
    }

    // Trip Management
    handleTripSubmit(e) {
        e.preventDefault();
        this.showLoading();

        const formData = new FormData(e.target);
        const trip = {
            id: Date.now().toString(),
            name: formData.get('tripName'),
            destination: formData.get('destination'),
            type: formData.get('tripType'),
            startDate: formData.get('startDate'),
            endDate: formData.get('endDate'),
            budget: formData.get('budget') || 0,
            travelers: formData.get('travelers') || 1,
            accommodation: formData.get('accommodation') || '',
            notes: formData.get('notes') || '',
            photos: [],
            createdAt: new Date().toISOString()
        };

        this.trips.push(trip);
        this.saveTrips();
        this.hideLoading();
        this.showDashboard();
        this.showNotification('Trip created successfully!', 'success');
    }

    handleEditTripSubmit(e) {
        e.preventDefault();
        this.showLoading();

        const formData = new FormData(e.target);
        const tripIndex = this.trips.findIndex(trip => trip.id === this.editingTripId);
        
        if (tripIndex !== -1) {
            this.trips[tripIndex] = {
                ...this.trips[tripIndex],
                name: formData.get('tripName'),
                destination: formData.get('destination'),
                type: formData.get('tripType'),
                startDate: formData.get('startDate'),
                endDate: formData.get('endDate'),
                budget: formData.get('budget') || 0,
                travelers: formData.get('travelers') || 1,
                accommodation: formData.get('accommodation') || '',
                notes: formData.get('notes') || '',
                updatedAt: new Date().toISOString()
            };

            this.saveTrips();
            this.hideLoading();
            this.showTripDetails(this.editingTripId);
            this.showNotification('Trip updated successfully!', 'success');
        }
    }

    deleteTrip(tripId) {
        if (confirm('Are you sure you want to delete this trip?')) {
            this.trips = this.trips.filter(trip => trip.id !== tripId);
            this.saveTrips();
            this.showDashboard();
            this.showNotification('Trip deleted successfully!', 'success');
        }
    }

    // Rendering
    renderDashboard() {
        const tripsList = document.getElementById('tripsList');
        
        if (this.trips.length === 0) {
            tripsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-map-marked-alt"></i>
                    <h3>No trips yet</h3>
                    <p>Start your travel journey by creating your first trip!</p>
                    <button class="btn btn-primary" onclick="app.showAddTripView()">
                        <i class="fas fa-plus"></i>
                        Create Your First Trip
                    </button>
                </div>
            `;
            return;
        }

        const sortedTrips = this.trips.sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
        
        tripsList.innerHTML = sortedTrips.map(trip => this.createTripCard(trip)).join('');
    }

    createTripCard(trip) {
        const startDate = new Date(trip.startDate);
        const endDate = new Date(trip.endDate);
        const duration = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
        const isUpcoming = startDate > new Date();
        const isCurrent = startDate <= new Date() && endDate >= new Date();

        return `
            <div class="trip-card" onclick="app.showTripDetails('${trip.id}')">
                <div class="trip-header">
                    <div>
                        <h3 class="trip-title">${trip.name}</h3>
                        <div class="trip-destination">
                            <i class="fas fa-map-pin"></i>
                            ${trip.destination}
                        </div>
                    </div>
                    <div class="trip-type">${trip.type}</div>
                </div>
                
                <div class="trip-dates">
                    <i class="fas fa-calendar"></i>
                    ${this.formatDate(startDate)} - ${this.formatDate(endDate)}
                    <span style="margin-left: 1rem; color: #667eea; font-weight: 500;">
                        ${duration} day${duration > 1 ? 's' : ''}
                    </span>
                </div>

                <div class="trip-info">
                    <div class="trip-info-item">
                        <span class="trip-info-label">Budget</span>
                        <span class="trip-info-value">$${parseInt(trip.budget).toLocaleString()}</span>
                    </div>
                    <div class="trip-info-item">
                        <span class="trip-info-label">Travelers</span>
                        <span class="trip-info-value">${trip.travelers}</span>
                    </div>
                    <div class="trip-info-item">
                        <span class="trip-info-label">Status</span>
                        <span class="trip-info-value" style="color: ${isUpcoming ? '#28a745' : isCurrent ? '#ffc107' : '#6c757d'}">
                            ${isUpcoming ? 'Upcoming' : isCurrent ? 'Current' : 'Completed'}
                        </span>
                    </div>
                </div>

                ${trip.notes ? `<div class="trip-notes">${trip.notes}</div>` : ''}
                
                ${trip.photos && trip.photos.length > 0 ? `
                    <div style="margin-top: 1rem; display: flex; gap: 0.5rem;">
                        <i class="fas fa-camera" style="color: #667eea;"></i>
                        <span style="color: #666; font-size: 0.9rem;">${trip.photos.length} photo${trip.photos.length > 1 ? 's' : ''}</span>
                    </div>
                ` : ''}
            </div>
        `;
    }

    renderTripDetails(tripId) {
        const trip = this.trips.find(t => t.id === tripId);
        if (!trip) return;

        this.editingTripId = tripId;
        document.getElementById('tripDetailsTitle').textContent = trip.name;

        const startDate = new Date(trip.startDate);
        const endDate = new Date(trip.endDate);
        const duration = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
        const isUpcoming = startDate > new Date();
        const isCurrent = startDate <= new Date() && endDate >= new Date();

        const detailsContent = document.getElementById('tripDetailsContent');
        detailsContent.innerHTML = `
            <div class="details-header">
                <div>
                    <h2 class="details-title">${trip.name}</h2>
                    <div class="details-destination">
                        <i class="fas fa-map-pin"></i>
                        ${trip.destination}
                    </div>
                </div>
                <div class="details-type">${trip.type}</div>
            </div>

            <div class="details-grid">
                <div class="details-item">
                    <div class="details-item-label">Start Date</div>
                    <div class="details-item-value">${this.formatDate(startDate)}</div>
                </div>
                <div class="details-item">
                    <div class="details-item-label">End Date</div>
                    <div class="details-item-value">${this.formatDate(endDate)}</div>
                </div>
                <div class="details-item">
                    <div class="details-item-label">Duration</div>
                    <div class="details-item-value">${duration} day${duration > 1 ? 's' : ''}</div>
                </div>
                <div class="details-item">
                    <div class="details-item-label">Budget</div>
                    <div class="details-item-value">$${parseInt(trip.budget).toLocaleString()}</div>
                </div>
                <div class="details-item">
                    <div class="details-item-label">Travelers</div>
                    <div class="details-item-value">${trip.travelers}</div>
                </div>
                <div class="details-item">
                    <div class="details-item-label">Status</div>
                    <div class="details-item-value" style="color: ${isUpcoming ? '#28a745' : isCurrent ? '#ffc107' : '#6c757d'}">
                        ${isUpcoming ? 'Upcoming' : isCurrent ? 'Current' : 'Completed'}
                    </div>
                </div>
            </div>

            ${trip.accommodation ? `
                <div class="details-item" style="margin-bottom: 1.5rem;">
                    <div class="details-item-label">Accommodation</div>
                    <div class="details-item-value">${trip.accommodation}</div>
                </div>
            ` : ''}

            ${trip.notes ? `
                <div class="details-notes">
                    <h3>Notes & Plans</h3>
                    <p>${trip.notes}</p>
                </div>
            ` : ''}

            ${trip.photos && trip.photos.length > 0 ? `
                <div class="details-notes" style="margin-top: 1.5rem;">
                    <h3>Photos (${trip.photos.length})</h3>
                    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 1rem; margin-top: 1rem;">
                        ${trip.photos.map(photo => `
                            <img src="${photo}" alt="Trip photo" style="width: 100%; height: 100px; object-fit: cover; border-radius: 8px; cursor: pointer;" onclick="app.showPhotoModal('${photo}')">
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            <div style="margin-top: 2rem; display: flex; gap: 1rem; justify-content: center;">
                <button class="btn btn-secondary" onclick="app.deleteTrip('${trip.id}')" style="background: #dc3545; color: white; border-color: #dc3545;">
                    <i class="fas fa-trash"></i>
                    Delete Trip
                </button>
            </div>
        `;
    }

    populateEditForm(tripId) {
        const trip = this.trips.find(t => t.id === tripId);
        if (!trip) return;

        const form = document.getElementById('editTripForm');
        form.innerHTML = `
            <div class="form-group">
                <label for="editTripName">Trip Name</label>
                <input type="text" id="editTripName" name="tripName" value="${trip.name}" required>
            </div>

            <div class="form-row">
                <div class="form-group">
                    <label for="editDestination">Destination</label>
                    <input type="text" id="editDestination" name="destination" value="${trip.destination}" required>
                </div>
                <div class="form-group">
                    <label for="editTripType">Trip Type</label>
                    <select id="editTripType" name="tripType" required>
                        <option value="leisure" ${trip.type === 'leisure' ? 'selected' : ''}>Leisure</option>
                        <option value="business" ${trip.type === 'business' ? 'selected' : ''}>Business</option>
                        <option value="adventure" ${trip.type === 'adventure' ? 'selected' : ''}>Adventure</option>
                        <option value="cultural" ${trip.type === 'cultural' ? 'selected' : ''}>Cultural</option>
                        <option value="family" ${trip.type === 'family' ? 'selected' : ''}>Family</option>
                    </select>
                </div>
            </div>

            <div class="form-row">
                <div class="form-group">
                    <label for="editStartDate">Start Date</label>
                    <input type="date" id="editStartDate" name="startDate" value="${trip.startDate}" required>
                </div>
                <div class="form-group">
                    <label for="editEndDate">End Date</label>
                    <input type="date" id="editEndDate" name="endDate" value="${trip.endDate}" required>
                </div>
            </div>

            <div class="form-row">
                <div class="form-group">
                    <label for="editBudget">Budget (USD)</label>
                    <input type="number" id="editBudget" name="budget" value="${trip.budget}" min="0">
                </div>
                <div class="form-group">
                    <label for="editTravelers">Number of Travelers</label>
                    <input type="number" id="editTravelers" name="travelers" value="${trip.travelers}" min="1">
                </div>
            </div>

            <div class="form-group">
                <label for="editAccommodation">Accommodation</label>
                <input type="text" id="editAccommodation" name="accommodation" value="${trip.accommodation}">
            </div>

            <div class="form-group">
                <label for="editNotes">Notes & Plans</label>
                <textarea id="editNotes" name="notes" rows="4">${trip.notes}</textarea>
            </div>

            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="app.showTripDetails('${tripId}')">Cancel</button>
                <button type="submit" class="btn btn-primary">Update Trip</button>
            </div>
        `;

        // Re-bind date validation
        document.getElementById('editStartDate').addEventListener('change', () => this.validateEditDates());
        document.getElementById('editEndDate').addEventListener('change', () => this.validateEditDates());
    }

    // Photo Management
    capturePhoto() {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            navigator.mediaDevices.getUserMedia({ video: true })
                .then(stream => {
                    // Create a video element to capture the photo
                    const video = document.createElement('video');
                    video.srcObject = stream;
                    video.play();
                    
                    // Create a canvas to capture the photo
                    const canvas = document.createElement('canvas');
                    const context = canvas.getContext('2d');
                    
                    video.addEventListener('loadedmetadata', () => {
                        canvas.width = video.videoWidth;
                        canvas.height = video.videoHeight;
                        
                        // Draw the video frame to canvas
                        context.drawImage(video, 0, 0);
                        
                        // Convert to data URL
                        const photoDataUrl = canvas.toDataURL('image/jpeg', 0.8);
                        
                        // Add photo to current trip
                        this.addPhotoToTrip(photoDataUrl);
                        
                        // Stop the video stream
                        stream.getTracks().forEach(track => track.stop());
                    });
                })
                .catch(error => {
                    console.error('Error accessing camera:', error);
                    this.showNotification('Unable to access camera. Please try selecting from gallery.', 'error');
                });
        } else {
            this.showNotification('Camera not supported on this device.', 'error');
        }
        
        this.closePhotoModal();
    }

    selectPhoto() {
        document.getElementById('photoInput').click();
    }

    handlePhotoSelect(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                this.addPhotoToTrip(event.target.result);
            };
            reader.readAsDataURL(file);
        }
        this.closePhotoModal();
    }

    addPhotoToTrip(photoDataUrl) {
        if (this.editingTripId) {
            const trip = this.trips.find(t => t.id === this.editingTripId);
            if (trip) {
                if (!trip.photos) trip.photos = [];
                trip.photos.push(photoDataUrl);
                this.saveTrips();
                this.showNotification('Photo added successfully!', 'success');
                this.renderTripDetails(this.editingTripId);
            }
        }
    }

    showPhotoModal(photoUrl) {
        // Create a simple photo viewer modal
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 90%; max-height: 90%;">
                <div class="modal-header">
                    <h3>Photo</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body" style="text-align: center;">
                    <img src="${photoUrl}" alt="Trip photo" style="max-width: 100%; max-height: 70vh; object-fit: contain; border-radius: 8px;">
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    closePhotoModal() {
        document.getElementById('photoModal').classList.remove('active');
    }

    // Utility Functions
    formatDate(date) {
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    validateDates() {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        
        if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
            document.getElementById('endDate').setCustomValidity('End date must be after start date');
        } else {
            document.getElementById('endDate').setCustomValidity('');
        }
    }

    validateEditDates() {
        const startDate = document.getElementById('editStartDate').value;
        const endDate = document.getElementById('editEndDate').value;
        
        if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
            document.getElementById('editEndDate').setCustomValidity('End date must be after start date');
        } else {
            document.getElementById('editEndDate').setCustomValidity('');
        }
    }

    resetTripForm() {
        document.getElementById('tripForm').reset();
        document.getElementById('startDate').value = '';
        document.getElementById('endDate').value = '';
    }

    updateStats() {
        const totalTrips = this.trips.length;
        const countries = new Set(this.trips.map(trip => trip.destination.split(',')[1]?.trim() || trip.destination)).size;
        const upcomingTrips = this.trips.filter(trip => new Date(trip.startDate) > new Date()).length;

        document.getElementById('totalTrips').textContent = totalTrips;
        document.getElementById('totalCountries').textContent = countries;
        document.getElementById('upcomingTrips').textContent = upcomingTrips;
    }

    showLoading() {
        document.getElementById('loadingOverlay').classList.add('active');
    }

    hideLoading() {
        document.getElementById('loadingOverlay').classList.remove('active');
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#667eea'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
            z-index: 4000;
            animation: slideInRight 0.3s ease-in-out;
        `;
        notification.textContent = message;

        document.body.appendChild(notification);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-in-out';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Data Persistence
    saveTrips() {
        localStorage.setItem('travelTrackerTrips', JSON.stringify(this.trips));
    }

    loadTrips() {
        const saved = localStorage.getItem('travelTrackerTrips');
        return saved ? JSON.parse(saved) : [];
    }
}

// Add CSS animations for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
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
            origin: 'Thiruvananthapuram',
            destination: 'Kochi',
            transportMode: 'car',
            purpose: 'work',
            startTime: '09:30',
            travelerCount: 2,
            timestamp: new Date().toISOString()
        },
        {
            id: '2', 
            origin: 'Kochi',
            destination: 'Kozhikode',
            transportMode: 'bus',
            purpose: 'recreation',
            startTime: '14:15',
            travelerCount: 1,
            timestamp: new Date().toISOString()
        }
    ];
    
    app.trips = sampleTrips;
    app.saveTrips();
    app.renderDashboard();
    app.updateStats();
}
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
                recentTripsEl.innerHTML = this.trips.slice(0, 3).map(trip => this.createTripCard(trip)).join('');
            }
        }
    }

    createTripCard(trip) {
        return `
            <div class="trip-card" style="background: rgba(255,255,255,0.95); border-radius: 12px; padding: 1rem; margin-bottom: 1rem;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem;">
                    <div>
                        <h4 style="margin: 0; color: #2d3748;">${trip.origin} → ${trip.destination}</h4>
                        <p style="margin: 0; color: #718096; font-size: 0.9rem;">${trip.transportMode || 'Unknown mode'}</p>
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

    updateStats() {
        const totalTripsEl = document.getElementById('totalTrips');
        const totalDistanceEl = document.getElementById('totalDistance');
        const transportModesEl = document.getElementById('transportModes');

        if (totalTripsEl) totalTripsEl.textContent = this.trips.length;
        if (totalDistanceEl) totalDistanceEl.textContent = Math.floor(Math.random() * 500); // Simulated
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
`;
document.head.appendChild(style);

// Initialize the app
const app = new TravelDataApp();

// Add some sample data for demonstration (remove in production)
if (app.trips.length === 0) {
    const sampleTrips = [
        {
            id: '1',
            name: 'Summer Europe Adventure',
            destination: 'Paris, France',
            type: 'leisure',
            startDate: '2024-06-15',
            endDate: '2024-06-25',
            budget: 3000,
            travelers: 2,
            accommodation: 'Hotel in Montmartre',
            notes: 'Visit Eiffel Tower, Louvre Museum, and enjoy French cuisine. Take a day trip to Versailles.',
            photos: [],
            createdAt: new Date().toISOString()
        },
        {
            id: '2',
            name: 'Business Conference',
            destination: 'Tokyo, Japan',
            type: 'business',
            startDate: '2024-08-10',
            endDate: '2024-08-15',
            budget: 2500,
            travelers: 1,
            accommodation: 'Business Hotel in Shibuya',
            notes: 'Attend tech conference and explore local culture during free time.',
            photos: [],
            createdAt: new Date().toISOString()
        }
    ];
    
    app.trips = sampleTrips;
    app.saveTrips();
    app.renderDashboard();
    app.updateStats();
}
