// Event management elements

const adminEventsList = document.getElementById("admin-events-list");
const adminEventSearch = document.getElementById("admin-event-search");
const eventDialog = document.getElementById("event-dialog");
const eventForm = document.getElementById("event-form");

const eventTitle = document.getElementById("event-title");
const eventDescription = document.getElementById("event-description");
const eventDate = document.getElementById("event-date");
const eventTime = document.getElementById("event-time");
const eventLocation = document.getElementById("event-location");
const eventImage = document.getElementById("event-image");
const eventIcon = document.getElementById("event-icon");
const eventPublished = document.getElementById("event-published");

const eventMessage = document.getElementById("event-message");
const eventFormMessage = document.getElementById("event-form-message");
const saveEventButton = document.getElementById("save-event");

let adminEvents = [];
let editingEventId = null;
let savingEvent = false;


// Display feedback messages

function showEventMessage(element, message, type) {

    element.textContent = message;

    element.className = `message-${type}`;

}


// READ: Load all events

async function loadAdminEvents() {

    try {

        const { data, error } = await supabaseClient
            .from("events")
            .select("*")
            .order("event_date", { ascending: true });

        if (error) {
            throw error;
        }

        adminEvents = data || [];

        renderAdminEvents();

    } catch (error) {

        console.error("Failed to load events:", error);

        adminEventsList.textContent =
            "Unable to load events. Please refresh.";

    }

}


// Display events

function renderAdminEvents() {

    const search = adminEventSearch.value
        .trim()
        .toLowerCase();

    const filteredEvents = adminEvents.filter(event =>
        event.title.toLowerCase().includes(search)
    );

    adminEventsList.replaceChildren();

    if (filteredEvents.length === 0) {

        adminEventsList.textContent = "No events found.";

        return;

    }

    filteredEvents.forEach(event => {

        const card = document.createElement("article");

        card.className = "management-card";

        card.innerHTML = `
            <div class="management-info">

                <div class="management-icon"></div>

                <div class="management-details">
                    <h3></h3>
                    <p></p>
                    <span class="publish-status"></span>
                </div>

            </div>

            <div class="management-actions">

                <button class="management-secondary-btn edit-event">
                    Edit
                </button>

                <button class="management-secondary-btn toggle-event">
                </button>

                <button class="management-delete-btn delete-event">
                    Delete
                </button>

            </div>
        `;

        card.querySelector(".management-icon").textContent =
            event.icon || "📅";

        card.querySelector("h3").textContent =
            event.title;

        const formattedDate = new Date(
            event.event_date + "T00:00:00"
        ).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
        });

        card.querySelector("p").textContent =
            `${formattedDate}${event.event_time ? " · " + event.event_time.slice(0, 5) : ""} · ${event.location}`;

        const status = card.querySelector(".publish-status");

        status.textContent =
            event.is_published ? "Published" : "Draft";

        status.classList.add(
            event.is_published ? "published" : "draft"
        );

        const editButton = card.querySelector(".edit-event");
        const toggleButton = card.querySelector(".toggle-event");
        const deleteButton = card.querySelector(".delete-event");

        toggleButton.textContent =
            event.is_published ? "Unpublish" : "Publish";

        editButton.addEventListener("click", () => {
            openEventForm(event);
        });

        toggleButton.addEventListener("click", () => {
            toggleEventPublication(event, toggleButton);
        });

        deleteButton.addEventListener("click", () => {
            deleteAdminEvent(event, deleteButton);
        });

        adminEventsList.appendChild(card);

    });

}


// Open create or edit form

function openEventForm(event = null) {

    eventForm.reset();

    eventFormMessage.textContent = "";

    editingEventId = event ? event.id : null;

    document.getElementById("event-form-title").textContent =
        event ? "Edit Event" : "Create Event";

    if (event) {

        eventTitle.value = event.title;
        eventDescription.value = event.description;
        eventDate.value = event.event_date;
        eventTime.value = event.event_time
            ? event.event_time.slice(0, 5)
            : "";

        eventLocation.value = event.location;
        eventImage.value = event.image_url || "";
        eventIcon.value = event.icon || "📅";
        eventPublished.checked = event.is_published;

    } else {

        eventDate.value = getAdminToday();

        eventIcon.value = "📅";

        eventPublished.checked = false;

    }

    eventDialog.showModal();

}


// Close form

function closeEventForm() {

    if (!savingEvent) {
        eventDialog.close();
    }

}

document.getElementById("new-event-button")
    .addEventListener("click", () => openEventForm());

document.getElementById("close-event-dialog")
    .addEventListener("click", closeEventForm);

document.getElementById("cancel-event")
    .addEventListener("click", closeEventForm);

eventDialog.addEventListener("cancel", event => {

    if (savingEvent) {
        event.preventDefault();
    }

});


// CREATE and UPDATE: Save event

eventForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (savingEvent) {
        return;
    }

    const eventData = {

        title: eventTitle.value.trim(),

        description: eventDescription.value.trim(),

        event_date: eventDate.value,

        event_time: eventTime.value || null,

        location: eventLocation.value.trim(),

        image_url: eventImage.value.trim() || null,

        icon: eventIcon.value.trim() || "📅",

        is_published: eventPublished.checked

    };

    if (
        !eventData.title ||
        !eventData.description ||
        !eventData.location
    ) {

        showEventMessage(
            eventFormMessage,
            "Please complete all required fields.",
            "error"
        );

        return;

    }

    if (eventData.image_url) {

        try {

            const imageUrl = new URL(eventData.image_url);

            if (!["https:", "http:"].includes(imageUrl.protocol)) {
                throw new Error("Invalid image URL");
            }

        } catch {

            showEventMessage(
                eventFormMessage,
                "Please enter a valid HTTP or HTTPS image URL.",
                "error"
            );

            return;

        }

    }

    savingEvent = true;

    saveEventButton.disabled = true;

    saveEventButton.textContent = "Saving...";

    try {

        let result;

        if (editingEventId) {

            result = await supabaseClient
                .from("events")
                .update(eventData)
                .eq("id", editingEventId)
                .select("id")
                .single();

        } else {

            result = await supabaseClient
                .from("events")
                .insert(eventData)
                .select("id")
                .single();

        }

        if (result.error) {
            throw result.error;
        }

        showEventMessage(
            eventMessage,
            editingEventId
                ? "Event updated successfully."
                : "Event created successfully.",
            "success"
        );

        eventDialog.close();

        await loadAdminEvents();

    } catch (error) {

        console.error("Failed to save event:", error);

        showEventMessage(
            eventFormMessage,
            "Unable to save event. Please try again.",
            "error"
        );

    } finally {

        savingEvent = false;

        saveEventButton.disabled = false;

        saveEventButton.textContent = "Save Event";

    }

});


// UPDATE: Publish or unpublish event

async function toggleEventPublication(event, button) {

    button.disabled = true;

    try {

        const { error } = await supabaseClient
            .from("events")
            .update({
                is_published: !event.is_published
            })
            .eq("id", event.id)
            .select("id")
            .single();

        if (error) {
            throw error;
        }

        showEventMessage(
            eventMessage,
            event.is_published
                ? "Event unpublished successfully."
                : "Event published successfully.",
            "success"
        );

        await loadAdminEvents();

    } catch (error) {

        console.error("Publication update failed:", error);

        showEventMessage(
            eventMessage,
            "Unable to update publication status.",
            "error"
        );

    } finally {

        button.disabled = false;

    }

}


// DELETE: Remove event

async function deleteAdminEvent(event, button) {

    const confirmed = confirm(
        `Are you sure you want to delete "${event.title}"? This cannot be undone.`
    );

    if (!confirmed) {
        return;
    }

    button.disabled = true;

    try {

        const { error } = await supabaseClient
            .from("events")
            .delete()
            .eq("id", event.id)
            .select("id")
            .single();

        if (error) {
            throw error;
        }

        showEventMessage(
            eventMessage,
            "Event deleted successfully.",
            "success"
        );

        await loadAdminEvents();

    } catch (error) {

        console.error("Failed to delete event:", error);

        showEventMessage(
            eventMessage,
            "Unable to delete event.",
            "error"
        );

    } finally {

        button.disabled = false;

    }

}


// Search functionality

adminEventSearch.addEventListener("input", renderAdminEvents);


// Load events after administrator verification

document.addEventListener("admin-ready", loadAdminEvents);