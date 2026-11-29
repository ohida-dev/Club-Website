// Temporary announcement data

const announcements = [
    {
        id: 1,
        title: "Welcome to CoolKidz!",
        date: "2026-11-28",
        category: "general",
        description: "We're excited to welcome everyone to our community."
    },
    {
        id: 2,
        title: "New events coming soon",
        date: "2026-11-27",
        category: "events",
        description: "Keep an eye on our events page for upcoming activities."
    },
    {
        id: 3,
        title: "Join our community",
        date: "2026-11-25",
        category: "community",
        description: "Stay connected and get involved with CoolKidz."
    },
    {
        id: 4,
        title: "Important club update",
        date: "2026-11-22",
        category: "important",
        description: "Please check our latest club updates and information."
    }
];


// Select HTML elements

const announcementsList =
    document.getElementById("announcements-list");

const searchInput =
    document.getElementById("announcement-search");

const filterButtons =
    document.querySelectorAll(".filter-btn");

const emptyState =
    document.getElementById("empty-state");

let currentFilter = "all";


// Category icons

const categoryIcons = {
    general: "📢",
    events: "📅",
    community: "👥",
    important: "⚠️"
};


// Format date

function formatDate(date) {

    return new Date(date + "T00:00:00")
        .toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
        });
}


// Capitalize category name

function capitalize(text) {

    return text.charAt(0).toUpperCase()
        + text.slice(1);
}

// Render announcements

function renderAnnouncements() {

    const searchTerm =
        searchInput.value.toLowerCase().trim();

    const filteredAnnouncements =
        announcements.filter(announcement => {

            const matchesSearch =
                announcement.title
                    .toLowerCase()
                    .includes(searchTerm) ||

                announcement.description
                    .toLowerCase()
                    .includes(searchTerm);

            const matchesFilter =
                currentFilter === "all" ||
                announcement.category === currentFilter;

            return matchesSearch && matchesFilter;
        });

    // Display newest announcements first

    filteredAnnouncements.sort((a, b) =>
        b.date.localeCompare(a.date)
    );

    // Clear previous results

    announcementsList.replaceChildren();

    emptyState.hidden =
        filteredAnnouncements.length !== 0;

    // Generate announcement cards

    filteredAnnouncements.forEach(announcement => {

        const card = document.createElement("article");

        card.className = "announcement-card";

        card.innerHTML = `
            <div class="announcement-icon"></div>

            <div class="announcement-content">

                <div class="announcement-meta">

                    <span class="announcement-category">
                    </span>

                    <time></time>

                </div>

                <h3></h3>

                <p></p>

            </div>
        `;

        card.querySelector(".announcement-icon")
            .textContent =
                categoryIcons[announcement.category] || "📢";

        card.querySelector(".announcement-category")
            .textContent =
                capitalize(announcement.category);

        const timeElement = card.querySelector("time");

        timeElement.textContent =
            formatDate(announcement.date);

        timeElement.dateTime = announcement.date;

        card.querySelector("h3").textContent =
            announcement.title;

        card.querySelector("p").textContent =
            announcement.description;

        announcementsList.appendChild(card);

    });
}

// Search functionality

searchInput.addEventListener(
    "input",
    renderAnnouncements
);


// Category filtering

filterButtons.forEach(button => {

    button.addEventListener("click", () => {

        filterButtons.forEach(btn => {

            btn.classList.remove("active");

            btn.setAttribute("aria-pressed", "false");

        });

        button.classList.add("active");

        button.setAttribute("aria-pressed", "true");

        currentFilter = button.dataset.filter;

        renderAnnouncements();

    });
});


// Initial rendering

renderAnnouncements();