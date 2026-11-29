let events = [];

const eventsList = document.getElementById("events-list");
const searchInput = document.getElementById("event-search");
const filterButtons = document.querySelectorAll(".filter-btn");
const emptyState = document.getElementById("empty-state");

let currentFilter = "all";


// Determine whether an event is upcoming or past

function getEventStatus(date) {

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const eventDate = new Date(date + "T00:00:00");

    return eventDate >= today ? "upcoming" : "past";
}


// Format the event date

function formatDate(date) {

    return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}


// Format the event time

function formatTime(time) {

    return time ? time.slice(0, 5) : "";
}


// Create event cards

function renderEvents() {

    const searchTerm = searchInput.value.toLowerCase().trim();

    const filteredEvents = events.filter(event => {

        const matchesSearch = event.title
            .toLowerCase()
            .includes(searchTerm);

        const matchesFilter =
            currentFilter === "all" ||
            getEventStatus(event.event_date) === currentFilter;

        return matchesSearch && matchesFilter;
    });

    eventsList.replaceChildren();

    emptyState.hidden = filteredEvents.length !== 0;

    filteredEvents.forEach(event => {

        const status = getEventStatus(event.event_date);

        const card = document.createElement("article");

        card.className = "event-card";

        card.innerHTML = `
            <div class="event-image">
                <span></span>
            </div>

            <div class="event-content">

                <span class="event-status"></span>

                <span class="event-date"></span>

                <h3></h3>

                <span class="event-location"></span>

                <p></p>

            </div>
        `;


        // Display event image or emoji

        const imageContainer = card.querySelector(".event-image");

        if (event.image_url) {

            const image = document.createElement("img");

            image.src = event.image_url;
            image.alt = event.title;
            image.loading = "lazy";

            imageContainer.replaceChildren(image);

        } else {

            imageContainer.querySelector("span").textContent =
                event.icon || "📅";

        }


        // Display event status

        const statusElement = card.querySelector(".event-status");

        statusElement.classList.add(status);

        statusElement.textContent =
            status === "upcoming" ? "Upcoming" : "Past Event";


        // Display event date and time

        const formattedDate = formatDate(event.event_date);

        const formattedTime = formatTime(event.event_time);

        card.querySelector(".event-date").textContent =
            formattedDate +
            (formattedTime ? " · " + formattedTime : "");


        // Display remaining event information

        card.querySelector("h3").textContent =
            event.title;

        card.querySelector(".event-location").textContent =
            "📍 " + event.location;

        card.querySelector("p").textContent =
            event.description;

        eventsList.appendChild(card);

    });

}


// Search functionality

searchInput.addEventListener("input", renderEvents);


// Filter functionality

filterButtons.forEach(button => {

    button.addEventListener("click", () => {

        filterButtons.forEach(btn => {

            btn.classList.remove("active");

            btn.setAttribute("aria-pressed", "false");

        });

        button.classList.add("active");

        button.setAttribute("aria-pressed", "true");

        currentFilter = button.dataset.filter;

        renderEvents();

    });

});


// Retrieve events from Supabase

async function loadEvents() {

    try {

        const { data, error } = await supabaseClient
            .from("events")
            .select("*")
            .eq("is_published", true)
            .order("event_date", { ascending: true });

        if (error) {
            throw error;
        }

        events = data || [];

        renderEvents();

    } catch (error) {

        console.error("Failed to load events:", error);

        eventsList.replaceChildren();

        emptyState.hidden = false;

        emptyState.querySelector("h3").textContent =
            "Unable to load events";

        emptyState.querySelector("p").textContent =
            "Please refresh the page and try again.";

    }

}


// Load events when the page opens

loadEvents();