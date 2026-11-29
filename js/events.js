// Temporary event data

const events = [
    {
        id: 1,
        title: "Welcome Meetup",
        date: "2026-12-05",
        location: "CIU Campus",
        description: "Meet the community and make new friends.",
        icon: "👥"
    },
    {
        id: 2,
        title: "Game Night",
        date: "2026-12-12",
        location: "CIU Campus",
        description: "An evening of fun and friendly competition.",
        icon: "🎮"
    },
    {
        id: 3,
        title: "Movie Night",
        date: "2026-12-19",
        location: "CIU Campus",
        description: "Relax and enjoy a movie together.",
        icon: "🎬"
    },
    {
        id: 4,
        title: "Community Meetup",
        date: "2026-11-20",
        location: "CIU Campus",
        description: "An afternoon with the CoolKids community.",
        icon: "☕"
    }
];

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


// Create event cards

function renderEvents() {

    const searchTerm = searchInput.value.toLowerCase().trim();

    const filteredEvents = events.filter(event => {

        const matchesSearch = event.title
            .toLowerCase()
            .includes(searchTerm);

        const matchesFilter =
            currentFilter === "all" ||
            getEventStatus(event.date) === currentFilter;

        return matchesSearch && matchesFilter;
    });

    eventsList.replaceChildren();

    emptyState.hidden = filteredEvents.length !== 0;

    filteredEvents.forEach(event => {

        const status = getEventStatus(event.date);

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

        card.querySelector(".event-image span").textContent =
            event.icon;

        const statusElement = card.querySelector(".event-status");

        statusElement.classList.add(status);

        statusElement.textContent =
            status === "upcoming" ? "Upcoming" : "Past Event";

        card.querySelector(".event-date").textContent =
            formatDate(event.date);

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


// Display events when the page loads

renderEvents();