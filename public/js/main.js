const hookTrainsCatalog = async () => {
    const listEl = document.getElementById('trains-list');
    const templateEl = document.getElementById('train-card-template');
    const loadingEl = document.getElementById('trains-loading');
    const errorEl = document.getElementById('trains-error');
    const emptyEl = document.getElementById('trains-empty');
    const summaryEl = document.getElementById('trains-summary');
    const paginationEl = document.getElementById('trains-pagination');
    const prevButton = document.getElementById('trains-prev');
    const nextButton = document.getElementById('trains-next');
    const statusEl = document.getElementById('trains-page-status');
    const filtersEl = document.getElementById('trains-filters');
    const searchInput = document.getElementById('trains-search');
    const powerSelect = document.getElementById('trains-power');
    const sortSelect = document.getElementById('trains-sort');
    const resetButton = document.getElementById('trains-reset');

    if (!listEl || !templateEl) {
        return;
    }

    // The address bar holds the page, search, filter and sort, so a view can be reloaded or shared.
    const params = new URLSearchParams(window.location.search);
    const apiParams = ['page', 'limit', 'q', 'powerSource', 'sort', 'order'];
    let currentPage = 1;

    // Show the values from the address bar in the controls.
    searchInput.value = params.get('q') || '';
    powerSelect.value = params.get('powerSource') || '';
    sortSelect.value = `${params.get('sort') || 'name'}-${params.get('order') || 'asc'}`;

    const setParam = (name, value) => {
        if (value) {
            params.set(name, value);
        } else {
            params.delete(name);
        }
    };

    const syncAddressBar = () => {
        const url = new URL(window.location.href);

        url.search = params.toString();
        window.history.replaceState({}, '', url);
    };

    const showError = (text) => {
        errorEl.hidden = false;
        errorEl.textContent = text;
    };

    const renderTrains = (trains) => {
        const fragment = document.createDocumentFragment();

        trains.forEach((train) => {
            const card = templateEl.content.cloneNode(true);
            const imageEl = card.querySelector('[data-field="image"]');

            imageEl.src = train.imageUrl;
            imageEl.alt = train.imageAlt || `${train.name} train`;

            card.querySelector('[data-field="name"]').textContent = train.name;
            card.querySelector('[data-field="operator"]').textContent = train.operator;
            card.querySelector('[data-field="type"]').textContent = train.type;
            card.querySelector('[data-field="speed"]').textContent = `${train.maxSpeedKmh} km/h`;
            card.querySelector('[data-field="seats"]').textContent = `${train.capacity} seats`;
            card.querySelector('[data-field="power"]').textContent = train.powerSource;
            card.querySelector('[data-field="description"]').textContent = train.description;
            card.querySelector('[data-field="best-for"]').textContent = train.bestFor;

            fragment.appendChild(card);
        });

        listEl.replaceChildren(fragment);
    };

    const updatePagination = (pagination) => {
        currentPage = pagination.page;
        paginationEl.hidden = pagination.totalPages <= 1;
        prevButton.disabled = !pagination.hasPreviousPage;
        nextButton.disabled = !pagination.hasNextPage;
        statusEl.textContent = `Page ${pagination.page} of ${pagination.totalPages} (${pagination.totalItems} trains)`;
        summaryEl.textContent = `${pagination.totalItems} ${pagination.totalItems === 1 ? 'train' : 'trains'} found`;
        emptyEl.hidden = pagination.totalItems > 0;

        setParam('page', pagination.page > 1 ? String(pagination.page) : '');
        syncAddressBar();
    };

    const loadTrains = async () => {
        const query = new URLSearchParams();

        apiParams.forEach((name) => {
            if (params.has(name)) {
                query.set(name, params.get(name));
            }
        });

        loadingEl.hidden = false;
        errorEl.hidden = true;
        emptyEl.hidden = true;

        try {
            const response = await fetch(`/api/trains?${query}`);
            const payload = await response.json();

            if (response.status === 400) {
                listEl.replaceChildren();
                paginationEl.hidden = true;
                summaryEl.textContent = '';
                showError(payload.errors.map((item) => item.message).join(' '));
            } else if (!response.ok) {
                throw new Error(`Failed to load trains (${response.status})`);
            } else {
                renderTrains(payload.data);
                updatePagination(payload.pagination);
            }
        } catch (error) {
            showError('Unable to load trains right now. Please try again in a moment.');
        }

        loadingEl.hidden = true;
    };

    filtersEl.addEventListener('submit', (event) => {
        event.preventDefault();

        const [sort, order] = sortSelect.value.split('-');
        const isDefaultSort = sortSelect.value === 'name-asc';

        setParam('q', searchInput.value.trim());
        setParam('powerSource', powerSelect.value);
        setParam('sort', isDefaultSort ? '' : sort);
        setParam('order', isDefaultSort ? '' : order);
        params.delete('page');
        loadTrains();
    });

    // Changing a dropdown searches straight away.
    powerSelect.addEventListener('change', () => filtersEl.requestSubmit());
    sortSelect.addEventListener('change', () => filtersEl.requestSubmit());

    resetButton.addEventListener('click', () => {
        ['q', 'powerSource', 'sort', 'order', 'page'].forEach((name) => params.delete(name));
        searchInput.value = '';
        powerSelect.value = '';
        sortSelect.value = 'name-asc';
        loadTrains();
    });

    prevButton.addEventListener('click', () => {
        params.set('page', currentPage - 1);
        loadTrains();
    });

    nextButton.addEventListener('click', () => {
        params.set('page', currentPage + 1);
        loadTrains();
    });

    loadTrains();
};

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const fillFilter = (selectEl, values, selected) => {
    values.forEach((value) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = capitalize(value);
        option.selected = value === selected;
        selectEl.append(option);
    });
};

const syncParam = (url, key, value) => {
    if (value === 'all') {
        url.searchParams.delete(key);
    } else {
        url.searchParams.set(key, value);
    }
};

const hookTripsList = async () => {
    const listEl = document.getElementById('trips-list');
    const templateEl = document.getElementById('trip-card-template');
    const loadingEl = document.getElementById('trips-loading');
    const errorEl = document.getElementById('trips-error');
    const regionSelect = document.getElementById('region-filter');
    const seasonSelect = document.getElementById('season-filter');

    if (!listEl || !templateEl) {
        return;
    }

    const renderTrips = (trips) => {
        const fragment = document.createDocumentFragment();

        trips.forEach((trip) => {
            const card = templateEl.content.cloneNode(true);
            const seasonEl = card.querySelector('[data-field="season"]');
            const highlightsEl = card.querySelector('[data-field="highlights"]');

            card.querySelector('.route-card').classList.add(trip.region);
            card.querySelector('[data-field="name"]').textContent = trip.name;
            card.querySelector('[data-field="region"]').textContent = trip.region;
            card.querySelector('[data-field="start"]').textContent = trip.startStation;
            card.querySelector('[data-field="end"]').textContent = trip.endStation;
            card.querySelector('[data-field="duration"]').textContent = trip.duration;
            card.querySelector('[data-field="distance"]').textContent = `${trip.distance}km`;
            card.querySelector('[data-field="description"]').textContent = trip.description;
            card.querySelector('[data-field="link"]').href = `/trips/${trip.id}`;

            seasonEl.classList.add(`season-${trip.bestSeason}`);
            seasonEl.textContent = `Best in ${trip.bestSeason}`;

            trip.highlights.forEach((highlight) => {
                const tag = document.createElement('span');
                tag.className = 'highlight-tag';
                tag.textContent = highlight;
                highlightsEl.append(tag);
            });

            fragment.append(card);
        });

        listEl.replaceChildren(fragment);
    };

    try {
        const response = await fetch('/api/trips');
        if (!response.ok) {
            throw new Error(`Failed to load trips (${response.status})`);
        }

        const trips = await response.json();
        const params = new URLSearchParams(window.location.search);

        fillFilter(regionSelect, [...new Set(trips.map((trip) => trip.region))], params.get('region'));
        fillFilter(seasonSelect, [...new Set(trips.map((trip) => trip.bestSeason))], params.get('season'));

        const applyFilters = () => {
            const region = regionSelect.value;
            const season = seasonSelect.value;

            renderTrips(trips.filter((trip) => {
                return (region === 'all' || trip.region === region)
                    && (season === 'all' || trip.bestSeason === season);
            }));

            const url = new URL(window.location.href);
            syncParam(url, 'region', region);
            syncParam(url, 'season', season);
            window.history.replaceState({}, '', url);
        };

        regionSelect.addEventListener('change', applyFilters);
        seasonSelect.addEventListener('change', applyFilters);
        applyFilters();
        loadingEl.hidden = true;
    } catch (error) {
        loadingEl.hidden = true;
        errorEl.hidden = false;
        errorEl.textContent = 'Unable to load trips right now. Please try again in a moment.';
    }
};

const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

const hookTripSchedules = () => {
    const sectionEl = document.querySelector('[data-trip-id]');
    const listEl = document.getElementById('schedules-list');
    const templateEl = document.getElementById('schedule-card-template');
    const monthSelect = document.getElementById('month-filter');
    const loadingEl = document.getElementById('schedules-loading');
    const errorEl = document.getElementById('schedules-error');
    const emptyEl = document.getElementById('schedules-empty');

    if (!sectionEl || !listEl || !templateEl) {
        return;
    }

    const tripId = sectionEl.dataset.tripId;
    let latestRequest = 0;

    monthNames.forEach((name, index) => {
        const option = document.createElement('option');
        option.value = index + 1;
        option.textContent = name;
        monthSelect.append(option);
    });

    const renderSchedules = (schedules) => {
        const fragment = document.createDocumentFragment();

        schedules.forEach((schedule) => {
            const card = templateEl.content.cloneNode(true);
            const daysEl = card.querySelector('[data-field="days"]');

            card.querySelector('[data-field="departure"]').textContent = schedule.departureTime;
            card.querySelector('[data-field="arrival"]').textContent = schedule.arrivalTime;
            card.querySelector('[data-field="book"]').href = `/trips/booking/${schedule.id}`;

            schedule.daysOfWeek.forEach((day) => {
                const badge = document.createElement('span');
                badge.className = 'day-badge';
                badge.textContent = day.substring(0, 3);
                daysEl.append(badge);
            });

            fragment.append(card);
        });

        listEl.replaceChildren(fragment);
    };

    const loadSchedules = async (month) => {
        const requestNumber = ++latestRequest;
        const query = month ? `?month=${month}` : '';

        loadingEl.hidden = false;
        errorEl.hidden = true;
        emptyEl.hidden = true;

        try {
            const response = await fetch(`/api/trips/${encodeURIComponent(tripId)}/schedules${query}`);
            if (!response.ok) {
                throw new Error(`Failed to load schedules (${response.status})`);
            }

            const schedules = await response.json();

            // Ignore this response if the user has already picked another month.
            if (requestNumber !== latestRequest) {
                return;
            }

            renderSchedules(schedules);
            emptyEl.hidden = schedules.length > 0;
        } catch (error) {
            if (requestNumber !== latestRequest) {
                return;
            }

            listEl.replaceChildren();
            errorEl.hidden = false;
            errorEl.textContent = 'Unable to load schedules right now. Please try again in a moment.';
        }

        loadingEl.hidden = true;
    };

    monthSelect.addEventListener('change', () => {
        loadSchedules(monthSelect.value);
    });

    loadSchedules('');
};

const hookStationInfo = () => {
    const dialogEl = document.getElementById('station-dialog');
    const buttons = document.querySelectorAll('.station-info-btn');

    if (!dialogEl || buttons.length === 0) {
        return;
    }

    const loadingEl = document.getElementById('station-loading');
    const errorEl = document.getElementById('station-error');
    const contentEl = document.getElementById('station-content');
    let latestRequest = 0;

    const showStation = (station) => {
        const facilitiesEl = contentEl.querySelector('[data-field="facilities"]');
        const items = station.facilities.map((facility) => {
            const item = document.createElement('li');
            item.textContent = capitalize(facility.replaceAll('_', ' '));
            return item;
        });

        contentEl.querySelector('[data-field="name"]').textContent = station.name;
        contentEl.querySelector('[data-field="location"]').textContent = `${station.prefecture} · ${capitalize(station.region)}`;
        contentEl.querySelector('[data-field="description"]').textContent = station.description || '';
        facilitiesEl.replaceChildren(...items);
    };

    const openStation = async (stationId) => {
        const requestNumber = ++latestRequest;

        loadingEl.hidden = false;
        errorEl.hidden = true;
        contentEl.hidden = true;
        dialogEl.showModal();

        try {
            const response = await fetch(`/api/stations/${encodeURIComponent(stationId)}`);
            if (!response.ok) {
                throw new Error(`Failed to load station (${response.status})`);
            }

            const station = await response.json();

            // Ignore this response if another station was requested since.
            if (requestNumber !== latestRequest) {
                return;
            }

            showStation(station);
            contentEl.hidden = false;
        } catch (error) {
            if (requestNumber !== latestRequest) {
                return;
            }

            errorEl.hidden = false;
            errorEl.textContent = 'Unable to load station information right now. Please try again in a moment.';
        }

        loadingEl.hidden = true;
    };

    buttons.forEach((button) => {
        button.addEventListener('click', () => {
            openStation(button.dataset.stationId);
        });
    });
};

const weekdayNames = [
    'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'
];

const hookBookingsAdmin = async () => {
    const listEl = document.getElementById('bookings-list');
    const rowTemplate = document.getElementById('booking-row-template');
    const editTemplate = document.getElementById('booking-edit-template');
    const passengerTemplate = document.getElementById('booking-passenger-edit-template');
    const messageEl = document.getElementById('bookings-message');
    const loadingEl = document.getElementById('bookings-loading');
    const emptyEl = document.getElementById('bookings-empty');

    if (!listEl || !rowTemplate || !editTemplate || !passengerTemplate) {
        return;
    }

    let bookingsById = new Map();
    let ticketClasses = [];

    const showMessage = (text) => {
        messageEl.textContent = text;
        messageEl.hidden = false;
    };

    const renderBookings = () => {
        const fragment = document.createDocumentFragment();

        bookingsById.forEach((booking) => {
            const row = rowTemplate.content.cloneNode(true);
            const referenceEl = row.querySelector('[data-field="reference"]');
            const lead = booking.passengers[0];

            row.querySelector('tr').dataset.bookingId = booking.id;
            referenceEl.textContent = booking.id;
            referenceEl.href = `/trips/confirmation/${encodeURIComponent(booking.id)}`;
            row.querySelector('[data-field="trip"]').textContent = booking.tripId;
            row.querySelector('[data-field="ticket"]').textContent = capitalize(booking.ticketClass);
            row.querySelector('[data-field="day"]').textContent = capitalize(booking.selectedDay);
            row.querySelector('[data-field="passengers"]').textContent = booking.passengers.length;
            row.querySelector('[data-field="lead"]').textContent = lead ? `${lead.firstName} ${lead.lastName}` : '';
            row.querySelector('[data-field="booked"]').textContent = new Date(booking.createdAt)
                .toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

            fragment.append(row);
        });

        listEl.replaceChildren(fragment);
        emptyEl.hidden = bookingsById.size > 0;
    };

    const addOption = (selectEl, value, label, selectedValue) => {
        const option = document.createElement('option');

        option.value = value;
        option.textContent = label;
        option.selected = value === selectedValue;
        selectEl.append(option);
    };

    const showEditor = (row, booking) => {
        const editor = editTemplate.content.cloneNode(true);
        const form = editor.querySelector('form');
        const passengersEl = editor.querySelector('[data-field="passengers"]');

        form.dataset.bookingId = booking.id;

        // Keep the current ticket class selectable even if it is not in the list.
        const classOptions = ticketClasses.some((option) => option.class === booking.ticketClass)
            ? ticketClasses
            : [...ticketClasses, { class: booking.ticketClass, name: booking.ticketClass }];

        classOptions.forEach((option) => {
            addOption(form.elements.ticketClass, option.class, option.name, booking.ticketClass);
        });
        weekdayNames.forEach((day) => {
            addOption(form.elements.selectedDay, day, capitalize(day), booking.selectedDay);
        });

        booking.passengers.forEach((passenger, index) => {
            const fieldset = passengerTemplate.content.cloneNode(true);

            fieldset.querySelector('[data-field="legend"]').textContent = `Passenger ${index + 1}`;
            fieldset.querySelector('[name="firstName"]').value = passenger.firstName;
            fieldset.querySelector('[name="lastName"]').value = passenger.lastName;
            fieldset.querySelector('[name="email"]').value = passenger.email;
            fieldset.querySelector('[name="phone"]').value = passenger.phone;
            passengersEl.append(fieldset);
        });

        row.replaceWith(editor);
        form.elements.ticketClass.focus();
    };

    const saveBooking = async (form) => {
        const body = {
            ticketClass: form.elements.ticketClass.value,
            selectedDay: form.elements.selectedDay.value,
            passengers: Array.from(form.querySelectorAll('[data-passenger]')).map((fieldset) => ({
                firstName: fieldset.querySelector('[name="firstName"]').value,
                lastName: fieldset.querySelector('[name="lastName"]').value,
                email: fieldset.querySelector('[name="email"]').value,
                phone: fieldset.querySelector('[name="phone"]').value
            }))
        };

        try {
            const response = await fetch(`/api/bookings/${encodeURIComponent(form.dataset.bookingId)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const payload = await response.json();

            // Keep the form open so the user can fix the problem.
            if (!response.ok) {
                showMessage(payload.message || 'The booking could not be updated.');
                return;
            }

            bookingsById.set(payload.id, payload);
            renderBookings();
            showMessage(`Booking ${payload.id} was updated.`);
        } catch (error) {
            showMessage('The booking could not be updated.');
        }
    };

    const removeBooking = async (booking) => {
        if (!window.confirm(`Delete booking ${booking.id}?`)) {
            return;
        }

        try {
            const response = await fetch(`/api/bookings/${encodeURIComponent(booking.id)}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                const payload = await response.json();
                showMessage(payload.message || 'The booking could not be deleted.');
                return;
            }

            bookingsById.delete(booking.id);
            renderBookings();
            showMessage(`Booking ${booking.id} was deleted.`);
        } catch (error) {
            showMessage('The booking could not be deleted.');
        }
    };

    // Rows and forms are replaced often, so listen on the stable container.
    listEl.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-action]');

        if (!button) {
            return;
        }

        const action = button.dataset.action;

        if (action === 'cancel') {
            renderBookings();
            return;
        }

        const row = button.closest('[data-booking-id]');
        const booking = bookingsById.get(row.dataset.bookingId);

        if (action === 'edit') {
            showEditor(row, booking);
        }

        if (action === 'delete') {
            removeBooking(booking);
        }
    });

    listEl.addEventListener('submit', (event) => {
        event.preventDefault();
        saveBooking(event.target);
    });

    try {
        const [bookingsResponse, classesResponse] = await Promise.all([
            fetch('/api/bookings'),
            fetch('/api/ticket-classes')
        ]);

        if (!bookingsResponse.ok || !classesResponse.ok) {
            throw new Error('Unable to load bookings.');
        }

        const bookings = await bookingsResponse.json();

        ticketClasses = await classesResponse.json();
        bookingsById = new Map(bookings.map((booking) => [booking.id, booking]));
        renderBookings();
    } catch (error) {
        showMessage('Unable to load bookings right now. Please try again in a moment.');
    }

    loadingEl.hidden = true;
};

const hookMyBookings = async () => {
    const listEl = document.getElementById('my-bookings-list');
    const templateEl = document.getElementById('my-booking-row-template');
    const loadingEl = document.getElementById('my-bookings-loading');
    const errorEl = document.getElementById('my-bookings-error');
    const emptyEl = document.getElementById('my-bookings-empty');

    if (!listEl || !templateEl) {
        return;
    }

    try {
        const response = await fetch('/api/bookings/me');
        if (!response.ok) {
            throw new Error(`Failed to load bookings (${response.status})`);
        }

        const bookings = await response.json();
        const fragment = document.createDocumentFragment();

        bookings.forEach((booking) => {
            const row = templateEl.content.cloneNode(true);
            const referenceEl = row.querySelector('[data-field="reference"]');

            referenceEl.textContent = booking.id;
            referenceEl.href = `/trips/confirmation/${encodeURIComponent(booking.id)}`;
            row.querySelector('[data-field="trip"]').textContent = booking.tripId;
            row.querySelector('[data-field="ticket"]').textContent = capitalize(booking.ticketClass);
            row.querySelector('[data-field="day"]').textContent = capitalize(booking.selectedDay);
            row.querySelector('[data-field="passengers"]').textContent = booking.passengers.length;
            row.querySelector('[data-field="booked"]').textContent = new Date(booking.createdAt)
                .toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

            fragment.append(row);
        });

        listEl.replaceChildren(fragment);
        emptyEl.hidden = bookings.length > 0;
    } catch (error) {
        errorEl.hidden = false;
        errorEl.textContent = 'Unable to load your bookings right now. Please try again in a moment.';
    }

    loadingEl.hidden = true;
};

const hookUsersAdmin = async () => {
    const sectionEl = document.getElementById('users-admin');
    const listEl = document.getElementById('users-list');
    const cardTemplate = document.getElementById('user-card-template');
    const editTemplate = document.getElementById('user-edit-template');
    const messageEl = document.getElementById('users-message');
    const loadingEl = document.getElementById('users-loading');

    if (!sectionEl || !listEl || !cardTemplate || !editTemplate) {
        return;
    }

    const currentUserId = sectionEl.dataset.currentUserId;
    let usersById = new Map();

    const showMessage = (text) => {
        messageEl.textContent = text;
        messageEl.hidden = false;
    };

    const renderUsers = () => {
        const fragment = document.createDocumentFragment();

        usersById.forEach((user) => {
            const card = cardTemplate.content.cloneNode(true);

            card.querySelector('[data-user-id]').dataset.userId = user.id;
            card.querySelector('[data-field="name"]').textContent = user.displayName;
            card.querySelector('[data-field="username"]').textContent = user.username;
            card.querySelector('[data-field="email"]').textContent = user.email;
            card.querySelector('[data-field="role"]').textContent = capitalize(user.role);

            fragment.append(card);
        });

        listEl.replaceChildren(fragment);
    };

    const showEditor = (card, user) => {
        const editor = editTemplate.content.cloneNode(true);
        const form = editor.querySelector('form');

        form.dataset.userId = user.id;
        form.elements.displayName.value = user.displayName;
        form.elements.username.value = user.username;
        form.elements.email.value = user.email;

        card.replaceWith(editor);
        form.elements.displayName.focus();
    };

    const saveUser = async (form) => {
        const body = Object.fromEntries(new FormData(form));

        try {
            const response = await fetch(`/api/users/${encodeURIComponent(form.dataset.userId)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const payload = await response.json();

            // Keep the form open so the user can fix the problem.
            if (!response.ok) {
                showMessage(payload.message || 'The user could not be updated.');
                return;
            }

            usersById.set(payload.id, payload);
            renderUsers();
            showMessage(`${payload.displayName} was updated.`);
        } catch (error) {
            showMessage('The user could not be updated.');
        }
    };

    const removeUser = async (user) => {
        if (!window.confirm(`Delete ${user.displayName}?`)) {
            return;
        }

        try {
            const response = await fetch(`/api/users/${encodeURIComponent(user.id)}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                const payload = await response.json();
                showMessage(payload.message || 'The user could not be deleted.');
                return;
            }

            if (user.id === currentUserId) {
                // The server ended this session when the account was deleted.
                usersById = new Map();
                renderUsers();
                showMessage('Your account was deleted and you have been signed out.');
                return;
            }

            usersById.delete(user.id);
            renderUsers();
            showMessage(`${user.displayName} was deleted.`);
        } catch (error) {
            showMessage('The user could not be deleted.');
        }
    };

    // Cards and forms are replaced often, so listen on the stable container.
    listEl.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-action]');

        if (!button) {
            return;
        }

        const action = button.dataset.action;

        if (action === 'cancel') {
            renderUsers();
            return;
        }

        const card = button.closest('[data-user-id]');
        const user = usersById.get(card.dataset.userId);

        if (action === 'edit') {
            showEditor(card, user);
        }

        if (action === 'delete') {
            removeUser(user);
        }
    });

    listEl.addEventListener('submit', (event) => {
        event.preventDefault();
        saveUser(event.target);
    });

    try {
        const response = await fetch('/api/users');
        const payload = await response.json();

        if (!response.ok) {
            throw new Error(payload.message || 'Unable to load users.');
        }

        usersById = new Map(payload.map((user) => [user.id, user]));
        renderUsers();
    } catch (error) {
        showMessage('Unable to load users right now. Please try again in a moment.');
    }

    loadingEl.hidden = true;
};

const addSelectOption = (selectEl, value, label, selectedValue) => {
    const option = document.createElement('option');

    option.value = value;
    option.textContent = label;
    option.selected = value === selectedValue;
    selectEl.append(option);
};

const hookTripsAdmin = async () => {
    const listEl = document.getElementById('trips-admin-list');
    const cardTemplate = document.getElementById('trip-admin-card-template');
    const editTemplate = document.getElementById('trip-admin-edit-template');
    const messageEl = document.getElementById('trips-admin-message');
    const loadingEl = document.getElementById('trips-admin-loading');

    if (!listEl || !cardTemplate || !editTemplate) {
        return;
    }

    let tripsById = new Map();
    let stations = [];
    let schedules = [];

    const showMessage = (text) => {
        messageEl.textContent = text;
        messageEl.hidden = false;
    };

    const fieldOf = (form, name) => form.querySelector(`[name="${name}"]`);
    const stationName = (id) => stations.find((station) => station.id === id)?.name || id;
    const tripName = (id) => tripsById.get(id)?.name || id;
    const scheduleLabel = (schedule) => `${schedule.departureTime} → ${schedule.arrivalTime}`;
    const schedulesOf = (tripId) => schedules.filter((schedule) => schedule.tripId === tripId);

    const renderTrips = () => {
        const fragment = document.createDocumentFragment();

        tripsById.forEach((trip) => {
            const card = cardTemplate.content.cloneNode(true);
            const tripSchedules = schedulesOf(trip.id);

            card.querySelector('[data-trip-id]').dataset.tripId = trip.id;
            card.querySelector('[data-field="name"]').textContent = trip.name;
            card.querySelector('[data-field="region"]').textContent = capitalize(trip.region);
            card.querySelector('[data-field="route"]').textContent = `${stationName(trip.startStation)} → ${stationName(trip.endStation)}`;
            card.querySelector('[data-field="duration"]').textContent = trip.duration;
            card.querySelector('[data-field="distance"]').textContent = `${trip.distance} km`;
            card.querySelector('[data-field="season"]').textContent = capitalize(trip.bestSeason);
            card.querySelector('[data-field="months"]').textContent = trip.operatingMonths
                .map((month) => monthNames[month - 1].slice(0, 3))
                .join(', ');
            card.querySelector('[data-field="schedules"]').textContent = tripSchedules.length
                ? tripSchedules.map(scheduleLabel).join(', ')
                : 'None';

            fragment.append(card);
        });

        listEl.replaceChildren(fragment);
    };

    const addCheckbox = (container, name, value, checked, labelText) => {
        const row = document.createElement('div');
        const label = document.createElement('label');
        const checkbox = document.createElement('input');

        checkbox.type = 'checkbox';
        checkbox.name = name;
        checkbox.value = value;
        checkbox.checked = checked;
        label.append(checkbox, ` ${labelText}`);
        row.append(label);
        container.append(row);
    };

    const showEditor = (card, trip) => {
        const editor = editTemplate.content.cloneNode(true);
        const form = editor.querySelector('form');
        const currentSchedules = schedulesOf(trip.id);

        form.dataset.tripId = trip.id;
        fieldOf(form, 'name').value = trip.name;
        fieldOf(form, 'description').value = trip.description;
        fieldOf(form, 'region').value = trip.region;
        fieldOf(form, 'duration').value = trip.duration;
        fieldOf(form, 'distance').value = trip.distance;
        fieldOf(form, 'bestSeason').value = trip.bestSeason;
        fieldOf(form, 'highlights').value = trip.highlights.join('\n');
        fieldOf(form, 'imageUrl').value = trip.imageUrl || '';

        // Stations can only be chosen from the ones that already exist.
        stations.forEach((station) => {
            addSelectOption(fieldOf(form, 'startStation'), station.id, station.name, trip.startStation);
            addSelectOption(fieldOf(form, 'endStation'), station.id, station.name, trip.endStation);
        });

        monthNames.forEach((name, index) => {
            addCheckbox(
                form.querySelector('[data-field="months"]'),
                'operatingMonths',
                index + 1,
                trip.operatingMonths.includes(index + 1),
                name
            );
        });

        form.querySelector('[data-field="current-schedules"]').textContent = currentSchedules.length
            ? currentSchedules.map(scheduleLabel).join(', ')
            : 'None';

        // Schedules that belong to other trips can be added to this one.
        schedules
            .filter((schedule) => schedule.tripId !== trip.id)
            .forEach((schedule) => {
                addCheckbox(
                    form.querySelector('[data-field="schedule-options"]'),
                    'addScheduleIds',
                    schedule.id,
                    false,
                    `${scheduleLabel(schedule)} (now on ${tripName(schedule.tripId)})`
                );
            });

        card.replaceWith(editor);
        fieldOf(form, 'name').focus();
    };

    const checkedNumbers = (form, name) => {
        return Array.from(form.querySelectorAll(`[name="${name}"]:checked`))
            .map((checkbox) => Number(checkbox.value));
    };

    const readTripForm = (form) => ({
        name: fieldOf(form, 'name').value,
        description: fieldOf(form, 'description').value,
        region: fieldOf(form, 'region').value,
        startStation: fieldOf(form, 'startStation').value,
        endStation: fieldOf(form, 'endStation').value,
        duration: fieldOf(form, 'duration').value,
        distance: Number(fieldOf(form, 'distance').value),
        bestSeason: fieldOf(form, 'bestSeason').value,
        operatingMonths: checkedNumbers(form, 'operatingMonths'),
        highlights: fieldOf(form, 'highlights').value
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
        imageUrl: fieldOf(form, 'imageUrl').value,
        addScheduleIds: checkedNumbers(form, 'addScheduleIds')
    });

    // Schedules may have moved between trips, so load them again after a save.
    const refreshSchedules = async () => {
        try {
            const response = await fetch('/api/schedules');

            if (response.ok) {
                schedules = await response.json();
            }
        } catch (error) {
            // Keep the schedules that are already loaded.
        }
    };

    const saveTrip = async (form) => {
        try {
            const response = await fetch(`/api/trips/${encodeURIComponent(form.dataset.tripId)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(readTripForm(form))
            });
            const payload = await response.json();

            // Keep the form open so the admin can fix the problem.
            if (!response.ok) {
                showMessage(payload.message || 'The trip could not be updated.');
                return;
            }

            tripsById.set(payload.id, payload);
            await refreshSchedules();
            renderTrips();
            showMessage(`${payload.name} was updated.`);
        } catch (error) {
            showMessage('The trip could not be updated.');
        }
    };

    const removeTrip = async (trip) => {
        const count = schedulesOf(trip.id).length;
        const warning = `Delete ${trip.name}? Its ${count} schedule(s) will be deleted too. Existing bookings are kept.`;

        if (!window.confirm(warning)) {
            return;
        }

        try {
            const response = await fetch(`/api/trips/${encodeURIComponent(trip.id)}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                const payload = await response.json();
                showMessage(payload.message || 'The trip could not be deleted.');
                return;
            }

            tripsById.delete(trip.id);
            schedules = schedules.filter((schedule) => schedule.tripId !== trip.id);
            renderTrips();
            showMessage(`${trip.name} was deleted.`);
        } catch (error) {
            showMessage('The trip could not be deleted.');
        }
    };

    // Cards and forms are replaced often, so listen on the stable container.
    listEl.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-action]');

        if (!button) {
            return;
        }

        const action = button.dataset.action;

        if (action === 'cancel') {
            renderTrips();
            return;
        }

        const card = button.closest('[data-trip-id]');
        const trip = tripsById.get(card.dataset.tripId);

        if (action === 'edit') {
            showEditor(card, trip);
        }

        if (action === 'delete') {
            removeTrip(trip);
        }
    });

    listEl.addEventListener('submit', (event) => {
        event.preventDefault();
        saveTrip(event.target);
    });

    try {
        const [tripsResponse, stationsResponse, schedulesResponse] = await Promise.all([
            fetch('/api/trips'),
            fetch('/api/stations'),
            fetch('/api/schedules')
        ]);

        if (!tripsResponse.ok || !stationsResponse.ok || !schedulesResponse.ok) {
            throw new Error('Unable to load trips.');
        }

        const trips = await tripsResponse.json();

        stations = await stationsResponse.json();
        schedules = await schedulesResponse.json();
        tripsById = new Map(trips.map((trip) => [trip.id, trip]));
        renderTrips();
    } catch (error) {
        showMessage('Unable to load trips right now. Please try again in a moment.');
    }

    loadingEl.hidden = true;
};

document.addEventListener('DOMContentLoaded', () => {
    hookTripsList();
    hookTripSchedules();
    hookStationInfo();
    hookBookingsAdmin();
    hookMyBookings();
    hookUsersAdmin();
    hookTripsAdmin();
    hookTrainsCatalog();
});