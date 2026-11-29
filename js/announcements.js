let announcements = [];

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

    return new Date(date).toLocaleDateString("en-US", {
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


    // Clear previous results

    announcementsList.replaceChildren();

    emptyState.hidden =
        filteredAnnouncements.length !== 0;

    emptyState.querySelector("h3").textContent =
        "No announcements found";

    emptyState.querySelector("p").textContent =
        "Try a different search or category.";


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
            formatDate(announcement.created_at);

        timeElement.dateTime =
            announcement.created_at;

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


// Retrieve announcements from Supabase

async function loadAnnouncements() {

    searchInput.disabled = true;

    filterButtons.forEach(button => {
        button.disabled = true;
    });

    try {

        const { data, error } = await supabaseClient
            .from("announcements")
            .select("*")
            .eq("is_published", true)
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        announcements = data || [];

        renderAnnouncements();

        searchInput.disabled = false;

        filterButtons.forEach(button => {
            button.disabled = false;
        });

    } catch (error) {

        console.error(
            "Failed to load announcements:",
            error
        );

        announcementsList.replaceChildren();

        emptyState.hidden = false;

        emptyState.querySelector("h3").textContent =
            "Unable to load announcements";

        emptyState.querySelector("p").textContent =
            "Please refresh the page and try again.";

    }
}


// Load announcements when page opens

loadAnnouncements();